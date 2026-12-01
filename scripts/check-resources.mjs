import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const contentDir = resolve(process.cwd(), "lib", "content");
const files = readdirSync(contentDir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
const urlMap = new Map();

for (const file of files) {
  const text = readFileSync(resolve(contentDir, file), "utf8");
  const matches = text.match(/https:\/\/[^\s"'`)]+/g) ?? [];
  for (const url of matches) {
    const clean = url.replace(/[.,;]+$/, "");
    if (!urlMap.has(clean)) urlMap.set(clean, new Set());
    urlMap.get(clean).add(file);
  }
}

const urls = [...urlMap.keys()];
console.log(`Checking ${urls.length} unique HTTPS resource URLs across ${files.length} content files...`);

const broken = [];
let index = 0;

async function checkOne(url) {
  try {
    let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (res.status === 405 || res.status === 403 || res.status >= 500) {
      res = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(8000) });
    }
    if (res.status === 404 || res.status === 410 || res.status >= 500) {
      broken.push({ url, status: res.status, files: [...urlMap.get(url)] });
    }
  } catch (err) {
    broken.push({ url, status: err?.name === "TimeoutError" ? "TIMEOUT" : "NETWORK_ERROR", files: [...urlMap.get(url)] });
  }
}

async function worker() {
  while (index < urls.length) {
    const current = urls[index++];
    await checkOne(current);
  }
}

await Promise.all(Array.from({ length: 10 }, () => worker()));

if (broken.length === 0) {
  console.log("All checked URLs responded without 404/410/5xx/network errors.");
} else {
  console.log(`\nFound ${broken.length} potentially broken or unreachable URLs:`);
  for (const item of broken) {
    console.log(`- [${item.status}] ${item.url} (${item.files.join(", ")})`);
  }
  process.exitCode = 1;
}
