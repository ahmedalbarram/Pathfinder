import type { Skill } from "../types";

const r = (
  title: string,
  url: string,
  kind: "video" | "course" | "lab" | "docs" | "book",
  cost: "free" | "freemium" | "paid",
) => ({ title, url, kind, cost, lastVerified: null });

export const WEB_SKILLS: Omit<Skill, "domain">[] = [
  { id: "web-html-css", title: "HTML and CSS essentials", summary: "Structure pages with semantic HTML and style responsive layouts with Flexbox and Grid.", hours: 20, phase: "foundations", track: "core", foundational: true, prerequisites: [], resources: [r("MDN: Learn web development", "https://developer.mozilla.org/en-US/docs/Learn_web_development", "docs", "free"), r("web.dev Learn", "https://web.dev/learn", "course", "free")] },
  { id: "web-javascript", title: "JavaScript fundamentals", summary: "Variables, functions, the DOM, async code and the core of the language.", hours: 25, phase: "foundations", track: "core", foundational: true, prerequisites: ["web-html-css"], resources: [r("The Modern JavaScript Tutorial", "https://javascript.info", "course", "free")] },
  { id: "web-git", title: "Git and GitHub", summary: "Track changes, work in branches and collaborate through pull requests.", hours: 6, phase: "foundations", track: "core", foundational: true, prerequisites: [], resources: [r("Pro Git (online book)", "https://git-scm.com/book", "book", "free")] },
  { id: "web-react", title: "React and component thinking", summary: "Build interactive interfaces from reusable components, state and effects.", hours: 25, phase: "practice", track: "core", prerequisites: ["web-javascript"], resources: [r("React: Learn", "https://react.dev/learn", "docs", "free")] },
  { id: "web-typescript", title: "TypeScript essentials", summary: "Add static types to JavaScript to catch bugs before they ship.", hours: 10, phase: "practice", track: "core", prerequisites: ["web-javascript"], resources: [r("TypeScript documentation", "https://www.typescriptlang.org/docs/", "docs", "free")] },
  { id: "web-backend", title: "Backend APIs with Node.js", summary: "Design HTTP APIs, handle auth and validate input on the server.", hours: 25, phase: "specialization", track: "core", prerequisites: ["web-javascript", "web-git"], resources: [r("Node.js: Learn", "https://nodejs.org/en/learn", "docs", "free")] },
  { id: "web-databases", title: "Databases and SQL", summary: "Model data, write queries and understand indexes and transactions.", hours: 15, phase: "specialization", track: "core", prerequisites: ["web-backend"], resources: [r("SQLBolt", "https://sqlbolt.com", "course", "free"), r("PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html", "docs", "free")] },
  { id: "web-fullstack-project", title: "Portfolio: ship a full-stack app", summary: "Build, deploy and document one complete app with a real database and authentication.", hours: 30, phase: "portfolio", track: "core", prerequisites: ["web-react", "web-typescript", "web-databases"], resources: [r("Next.js Learn", "https://nextjs.org/learn", "course", "free"), r("The Odin Project", "https://www.theodinproject.com", "course", "free")] },
];
