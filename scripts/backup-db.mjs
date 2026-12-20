// Backup ng database papunta sa backups/ (itinatago ang huling 14).
// Gamit: npm run db:backup   — ligtas gawin kahit tumatakbo ang app.
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const KEEP = 14;
const dir = path.resolve("backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 19).replace(/[:T]/g, "-");
const file = path.join(dir, `grooming-${stamp}.db`);

const db = new PrismaClient();
await db.$executeRawUnsafe(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
await db.$disconnect();
console.log(`✔ Na-backup: ${file}`);

const old = readdirSync(dir).filter((f) => /^grooming-.*\.db$/.test(f)).sort().reverse().slice(KEEP);
for (const f of old) rmSync(path.join(dir, f));
if (old.length) console.log(`• Binura ang ${old.length} lumang backup`);
