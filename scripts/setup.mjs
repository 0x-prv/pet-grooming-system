// One-time setup: gagawa ng .env, ng database, at maglalagay ng sample data.
// Gamit: npm run setup
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { execSync } from "node:child_process";

if (!existsSync(".env")) {
  const secret = randomBytes(32).toString("hex");
  const env = readFileSync(".env.example", "utf8").replace(
    /SESSION_SECRET=".*"/,
    `SESSION_SECRET="${secret}"`,
  );
  writeFileSync(".env", env);
  console.log("✔ Gumawa ng .env");
} else {
  console.log("• May .env na, hindi ginalaw");
}

const url = readFileSync(".env", "utf8").match(/^DATABASE_URL="(.*)"/m)?.[1] ?? "";
if (!url.startsWith("postgres") || url.includes("USER:PASSWORD")) {
  console.error("\n✖ Ilagay muna sa .env ang DATABASE_URL at DIRECT_URL galing sa Neon, tapos patakbuhin ulit: npm run setup");
  process.exit(1);
}

const run = (cmd) => execSync(cmd, { stdio: "inherit" });
run("npx prisma migrate deploy");
run("npx prisma generate");
run("npx prisma db seed");

console.log("\n✔ Tapos na ang setup! Patakbuhin: npm run dev");
console.log("  Buksan: http://localhost:3000");
