import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const schemaPath = resolve(process.cwd(), "prisma", "schema.prisma");
const content = readFileSync(schemaPath, "utf8");
const target = process.argv.includes("--sqlite") ? "sqlite" : "postgresql";
const next = content.replace(/provider\s*=\s*"(sqlite|postgresql)"/, `provider = "${target}"`);

if (next === content) {
  console.log(`prisma/schema.prisma already uses provider = "${target}".`);
} else {
  writeFileSync(schemaPath, next, "utf8");
  console.log(`Updated prisma/schema.prisma datasource provider to "${target}".`);
}
