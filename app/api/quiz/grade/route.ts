import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getAIProvider, providerErrorMessage, requestAIChat } from "@/lib/ai-provider";
import { signEssayGrades } from "@/lib/assessment-token";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 180;

const schema = z.object({
  answers: z.array(z.object({
    index: z.number().int().min(0).max(14),
    prompt: z.string().trim().min(5).max(1500),
    answer: z.string().trim().min(10).max(4000),
    reference: z.string().trim().min(5).max(2000),
    explanation: z.string().trim().max(1500),
  })).min(1).max(15),
  language: z.enum(["en", "ar"]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to submit this assessment." }, 401);
  if (!(await rateLimit(`quiz-grade:${session.user.id}:${clientIp(request)}`, 25, 60_000))) return json({ message: "Too many grading requests. Wait a minute, then try again." }, 429);
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Write a fuller answer before submitting." }, 400);

  const { answers, language } = parsed.data;
  const rubric = language === "ar"
    ? "صحح كل إجابة مقارنة بالإجابة المرجعية فقط، واقبل اختلاف الصياغة. score يساوي 1 إذا كانت الفكرة الأساسية صحيحة وإلا 0. اجعل الملاحظة من جملة قصيرة جدًا."
    : "Grade each answer only against its reference and accept equivalent wording. Score 1 if its core idea is correct, otherwise 0. Keep feedback to one very short sentence.";
  const indexValues = answers.map(({ index }) => index);
  const outputFormat = {
    type: "object",
    properties: {
      grades: {
        type: "array",
        minItems: answers.length,
        maxItems: answers.length,
        items: {
          type: "object",
          properties: {
            index: { type: "integer", enum: indexValues },
            score: { type: "integer", enum: [0, 1] },
            feedback: { type: "string" },
          },
          required: ["index", "score", "feedback"],
          additionalProperties: false,
        },
      },
    },
    required: ["grades"],
    additionalProperties: false,
  };
  const provider = getAIProvider();
  let result: Awaited<ReturnType<typeof requestAIChat>>;
  try {
    result = await requestAIChat({
        maxTokens: 600,
        contextTokens: 4096,
        temperature: 0.1,
        jsonSchema: provider === "ollama" ? outputFormat : undefined,
        messages: [
          { role: "system", content: `You are a careful course examiner. ${rubric} Return exactly one grade for every supplied item, preserve every index, and output only valid JSON with this shape: {"grades":[{"index":0,"score":1,"feedback":"short feedback"}]}. Do not wrap the JSON in markdown or add text before or after it.` },
          { role: "user", content: JSON.stringify(answers.map(({ index, prompt, answer, reference }) => ({ index, prompt, answer, reference }))) },
        ],
      }, 150_000);
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") return json({ message: "Essay grading is taking longer than expected. Your answers are still here; submit again in a moment." }, 504);
    const missingCloudConfig = provider === "cloudflare" && error instanceof Error && error.message.includes("CLOUDFLARE_ACCOUNT_ID");
    return json({ message: missingCloudConfig ? "Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to the server environment, then restart Pathfinder." : providerErrorMessage(provider) }, 503);
  }
  if (!result.ok) return json({ message: provider === "cloudflare" && result.error ? `Cloudflare AI: ${result.error.slice(0, 240)}` : providerErrorMessage(provider, result.status) }, 502);
  if (!result.content) return json({ message: provider === "cloudflare" ? "Cloudflare replied, but Pathfinder couldn't read the grading result. Check the Pathfinder server terminal for the safe '[Pathfinder AI] Cloudflare returned no readable text' diagnostic." : "The AI grader returned an empty response. Please retry." }, 502);
  try {
    const raw = result.content;
    const withoutFence = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const objectStart = withoutFence.indexOf("{");
    const objectEnd = withoutFence.lastIndexOf("}");
    const normalized = objectStart >= 0 && objectEnd > objectStart ? withoutFence.slice(objectStart, objectEnd + 1) : withoutFence;
    const parsedResult = JSON.parse(normalized) as { grades?: { index: number; score: number; feedback?: string }[] };
    const grades = parsedResult.grades;
    const receivedIndexes = new Set((grades ?? []).map((grade) => grade.index));
    if (!grades || grades.length !== answers.length || receivedIndexes.size !== answers.length || answers.some(({ index }) => !receivedIndexes.has(index)) || grades.some((grade) => !Number.isInteger(grade.index) || (grade.score !== 0 && grade.score !== 1))) throw new Error("Invalid grades");
    const cleanGrades = grades.map((grade) => ({ index: grade.index, score: grade.score, feedback: String(grade.feedback ?? "").slice(0, 400) }));
    return json({ grades: cleanGrades, token: signEssayGrades(session.user.id, cleanGrades) });
  } catch {
    return json({ message: "The AI grader couldn't evaluate this answer clearly. Please submit again." }, 502);
  }
}
