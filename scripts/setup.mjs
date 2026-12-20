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

// Suriin ang database links sa .env (hindi ipinapakita ang password)
const envText = readFileSync(".env", "utf8").replace(/^\uFEFF/, "");
function readVar(name) {
  const m = envText.match(new RegExp(`^\\s*${name}\\s*=\\s*(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "").trim() : null;
}
function problem(name) {
  const v = readVar(name);
  if (v === null) return `walang linyang ${name}= sa .env`;
  if (!v) return `walang laman ang ${name}`;
  if (v.startsWith("file:")) return `${name} ay ang lumang SQLite link pa (file:./dev.db). Palitan ng link galing Neon`;
  if (v.includes("USER:PASSWORD")) return `${name} ay ang halimbawa pa lang. Palitan ng totoong link galing Neon`;
  if (/^psql\b/.test(v)) return `${name}: ang kinopya mo ay "psql" command. Sa Neon Connect, piliin ang "Connection string" at kopyahin ang nagsisimula sa postgresql://`;
  if (!/^postgres(ql)?:\/\//.test(v)) return `${name} ay dapat nagsisimula sa postgresql:// (ang nakalagay ay nagsisimula sa "${v.slice(0, 12)}...")`;
  return null;
}
const problems = ["DATABASE_URL", "DIRECT_URL"].map(problem).filter(Boolean);
if (problems.length) {
  console.error("\n✖ May kailangang ayusin sa .env:");
  for (const p of problems) console.error("  - " + p);
  console.error("\nI-save ang .env (Ctrl+S), tapos patakbuhin ulit: npm run setup");
  process.exit(1);
}

const run = (cmd) => execSync(cmd, { stdio: "inherit" });
run("npx prisma migrate deploy");
run("npx prisma generate");
run("npx prisma db seed");

console.log("\n✔ Tapos na ang setup! Patakbuhin: npm run dev");
console.log("  Buksan: http://localhost:3000");
