// Inihahanda ang hiwalay na database para sa end-to-end tests.
// BINUBURA nito ang laman ng E2E_DATABASE_URL, kaya dapat may "test" o "e2e" sa pangalan ng database.
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const url = process.env.E2E_DATABASE_URL;
if (!url || !/e2e|test/i.test(new URL(url).pathname)) {
  console.error('✖ Ilagay ang E2E_DATABASE_URL (database na may "e2e" o "test" sa pangalan). Hindi ito puwedeng ang totoong database.');
  process.exit(1);
}
const env = { ...process.env, DATABASE_URL: url, DIRECT_URL: url };
const run = (cmd) => execSync(cmd, { stdio: "inherit", env });
run("npx prisma migrate deploy");

// Burahin ang laman ng lahat ng table (test database lang), tapos lagyan ng sample data
const db = new PrismaClient({ datasources: { db: { url } } });
const tables = await db.$queryRaw`
  SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
run("npx prisma db seed");

// Bukas araw-araw at mahaba ang oras, para may bakante kahit anong oras patakbuhin ang tests
await db.shopSettings.update({
  where: { id: 1 },
  data: { openDays: "0,1,2,3,4,5,6", openTime: "06:00", closeTime: "22:00" },
});
await db.$disconnect();
console.log("✔ Handa na ang e2e database");
