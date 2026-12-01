import { auth } from "@/auth";
import { json } from "@/lib/api";
import { DOMAIN_IDS, PHASES, type DomainId } from "@/lib/types";
import { DOMAINS } from "@/lib/config";
import { getCatalogSkill } from "@/lib/content/catalog";
import { getAIProvider, providerErrorMessage, requestAIChat } from "@/lib/ai-provider";
import { getUserEntitlements } from "@/lib/pricing";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});
const requestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(12),
  mode: z.enum(["chat", "voice-chat", "project-review"]).optional().default("chat"),
  domain: z.enum(DOMAIN_IDS).optional(),
  skillId: z.string().max(100).optional(),
  phase: z.string().max(40).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to use Pathfinder AI." }, 401);

  const ip = clientIp(request);
  if (!(await rateLimit(`assistant:${session.user.id}:${ip}`, 18, 60_000))) {
    return json({ message: "You have sent several questions. Please wait a minute and try again." }, 429);
  }

  let raw: unknown;
  try { raw = await request.json(); } catch { return json({ message: "The request body is invalid." }, 400); }

  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return json({ message: "Send a question before asking Pathfinder AI." }, 400);
  const { messages, domain, skillId, phase, mode } = parsed.data;
  const entitlements = await getUserEntitlements(session.user.id);
  if (mode === "voice-chat" && !entitlements.canUseVoiceAI) {
    return json({ message: "Voice AI coaching is available on Pro and Career Plus plans. Visit /pricing to upgrade." }, 403);
  }
  const dayKey = new Date().toISOString().slice(0, 10);
  if (!(await rateLimit(`ai-daily:${session.user.id}:${dayKey}`, entitlements.aiDailyLimit, 24 * 60 * 60_000))) {
    return json({ message: `You reached your daily AI limit (${entitlements.aiDailyLimit} messages on your current plan). Upgrade on /pricing for higher limits.` }, 429);
  }
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  if (!lastUserMessage) return json({ message: "Send a question before asking Pathfinder AI." }, 400);

  const selectedSkill = skillId ? await getCatalogSkill(skillId) : undefined;
  const safeDomain = (domain ?? selectedSkill?.domain) as DomainId | undefined;
  const domainInfo = safeDomain ? DOMAINS[safeDomain] : undefined;
  const safeSkill = selectedSkill && (!safeDomain || selectedSkill.domain === safeDomain) ? selectedSkill : undefined;
  const skillContext = safeSkill ? [
    `Current skill: ${safeSkill.title}`,
    `Summary: ${safeSkill.summary}`,
    `Expected outcome: ${safeSkill.outcome ?? "not specified"}`,
    `Topics: ${(safeSkill.topics ?? []).join("; ")}`,
    ...(mode === "voice-chat" ? [] : [`Relevant learning resources: ${safeSkill.resources.slice(0, 8).map((resource) => `${resource.title} (${resource.url})`).join("; ")}`]),
    ...(mode !== "voice-chat" && safeSkill.project ? [`Project assignment: ${safeSkill.project.title}. ${safeSkill.project.summary}`, `Project acceptance criteria: ${safeSkill.project.checklist.join("; ")}`] : []),
  ].join("\n") : "No specific skill page is open. Ask which learning path or concept the learner means if needed.";
  const phaseInfo = phase && PHASES.some((entry) => entry.id === phase) ? `Current phase: ${phase}.` : "";
  const instructions = [
    "You are Pathfinder's embedded learning coach. Help the learner understand their current course step using the supplied curriculum context.",
    "Always match the learner's language. For Arabic, write in Arabic script; when the learner uses Egyptian Arabic, answer naturally in Egyptian colloquial Arabic rather than formal Arabic. Keep standard English technical terms where useful and explain them briefly in Arabic. Do not mix languages without a reason.",
    ...(mode === "voice-chat"
      ? ["This is a spoken voice conversation. Reply immediately with one direct, natural sentence, ideally under 20 words. Avoid markdown, lists, greetings, and long explanations. If the question is unclear, ask one short clarifying question."]
      : ["Answer in 1-3 short sentences. Use one simple example only if needed. Do not add greetings or long introductions. If unclear, ask one focused question."]),
    "Stay honest: distinguish curriculum facts from your own general explanation. Never claim you read a resource if its contents are not included here; suggest the relevant provided link instead.",
    "For quiz questions, explain the underlying idea and offer a hint; do not reveal the correct option or answer key. If asked for a practice question, create one and wait for the learner's answer before explaining.",
    "Use the current skill topics and project criteria when giving examples. If the learner asks for a course/resource, recommend only links present in the supplied curriculum context; never invent a URL.",
    "For cybersecurity or system administration, keep advice authorized, defensive, and within legal lab environments.",
    ...(mode === "project-review" ? ["The learner asks for a project review. Give exactly three concise bullets: strengths, gaps against the supplied checklist, and one prioritized next improvement. Use only evidence in the learner's description and checked criteria. Never claim to have opened or verified a submitted URL. Be encouraging but candid; if evidence is missing, say what is needed rather than guessing."] : []),
    `Track: ${domainInfo ? `${domainInfo.title}. ${domainInfo.blurb}` : "Any Pathfinder learning path."}`,
    phaseInfo,
    skillContext,
  ].filter(Boolean).join("\n\n");

  const input = messages.slice(mode === "voice-chat" ? -6 : -10).map((message) => ({ role: message.role, content: mode === "voice-chat" ? message.content.slice(-1200) : message.content }));
  const provider = getAIProvider();
  let result: Awaited<ReturnType<typeof requestAIChat>>;
  try { result = await requestAIChat({ maxTokens: mode === "project-review" ? 300 : mode === "voice-chat" ? 64 : 160, contextTokens: 1536, temperature: mode === "voice-chat" ? 0.25 : 0.3, messages: [{ role: "system", content: instructions }, ...input] }, 120_000); } catch (error) {
    const missingCloudConfig = provider === "cloudflare" && error instanceof Error && error.message.includes("CLOUDFLARE_ACCOUNT_ID");
    return json({ message: missingCloudConfig ? "Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to the server environment, then restart Pathfinder." : providerErrorMessage(provider) }, 503);
  }
  if (!result.ok) return json({ message: provider === "cloudflare" && result.error ? `Cloudflare AI: ${result.error.slice(0, 240)}` : providerErrorMessage(provider, result.status) }, 502);
  const answer = result.content;
  if (!answer) return json({ message: provider === "cloudflare" ? "Cloudflare replied, but Pathfinder couldn't read its answer. Check the Pathfinder server terminal for the safe '[Pathfinder AI] Cloudflare returned no readable text' diagnostic." : "Pathfinder AI could not prepare an answer. Try asking another way." }, 502);
  return json({ answer });
}
