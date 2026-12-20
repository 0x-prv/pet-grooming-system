// Gumagawa ng hiwalay na database para sa end-to-end tests (prisma/e2e.db).
// Hindi ginagalaw ang dev.db mo. Tinatawag ito ng Playwright bago magsimula ang server.
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const env = { ...process.env, DATABASE_URL: "file:./e2e.db" };
for (const f of ["prisma/e2e.db", "prisma/e2e.db-journal"]) rmSync(f, { force: true });

const run = (cmd) => execSync(cmd, { stdio: "inherit", env });
run("npx prisma migrate deploy");
run("npx prisma db seed");

// Bukas araw-araw at mahaba ang oras, para may bakante kahit anong oras patakbuhin ang tests
const db = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
await db.shopSettings.update({
  where: { id: 1 },
  data: { openDays: "0,1,2,3,4,5,6", openTime: "06:00", closeTime: "22:00" },
});
await db.$disconnect();
console.log("✔ Handa na ang e2e.db");
