import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv(file) {
  try {
    const text = readFileSync(resolve(process.cwd(), file), "utf8");
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
    }
    return out;
  } catch {
    return {};
  }
}

const env = { ...loadEnv(".env"), ...loadEnv(".env.local"), ...process.env };

const checks = [
  { key: "DATABASE_URL", required: true, hint: "PostgreSQL URL (e.g. Neon)" },
  { key: "AUTH_SECRET", required: true, hint: "Generate with: npx auth secret" },
  { key: "APP_URL", required: true, hint: "Public HTTPS URL of your deployment" },
  { key: "SMTP_URL", required: false, hint: "Email verification & password reset (Resend/Brevo)" },
  { key: "UPSTASH_REDIS_REST_URL", required: false, hint: "Distributed rate limiting" },
  { key: "UPSTASH_REDIS_REST_TOKEN", required: false, hint: "Distributed rate limiting" },
  { key: "S3_ENDPOINT", required: false, hint: "Object storage (Cloudflare R2 / S3)" },
  { key: "S3_BUCKET", required: false, hint: "Object storage bucket" },
  { key: "CLOUDFLARE_ACCOUNT_ID", required: false, hint: "Pathfinder AI (Workers AI)" },
  { key: "CLOUDFLARE_API_TOKEN", required: false, hint: "Pathfinder AI (Workers AI)" },
];

let missingRequired = false;
console.log("Pathfinder Environment Preflight Check:\n");
for (const c of checks) {
  const ok = Boolean(env[c.key]);
  const tag = ok ? "OK     " : c.required ? "MISSING" : "WARN   ";
  console.log(`[${tag}] ${c.key}${ok ? "" : ` — ${c.hint}`}`);
  if (!ok && c.required) missingRequired = true;
}

if (env.DATABASE_URL?.startsWith("file:")) {
  console.log("\n[WARN   ] DATABASE_URL points to local SQLite; use PostgreSQL for production.");
}

if (missingRequired) process.exitCode = 1;
