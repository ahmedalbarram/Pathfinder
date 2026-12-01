import { HomePage } from "@/components/HomePage";
import { SKILLS } from "@/lib/content";
import { DOMAIN_IDS } from "@/lib/types";

/** Keep the full track catalog on the server; only send the tiny display totals to the browser. */
export default function Home() {
  const skillCounts = Object.fromEntries(DOMAIN_IDS.map((domain) => [domain, SKILLS.filter((skill) => skill.domain === domain).length]));
  const resourceCount = SKILLS.reduce((count, skill) => count + skill.resources.length, 0);
  return <HomePage skillCounts={skillCounts} resourceCount={resourceCount} />;
}
