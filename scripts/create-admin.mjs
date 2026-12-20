// Gumawa ng unang admin account sa BAGONG database (para sa totoong shop, walang sample data).
// Gamit: npm run create-admin -- "Pangalan" email@shop.com "password-na-8-pataas"
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const [name, rawEmail, password] = process.argv.slice(2);
if (!name || !rawEmail || !password || password.length < 8) {
  console.error('Gamit: npm run create-admin -- "Pangalan" email@shop.com "password-na-8-pataas"');
  process.exit(1);
}
const email = rawEmail.trim().toLowerCase();
const db = new PrismaClient();

await db.shopSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: "Pet Grooming Shop" } });
const exists = await db.user.findUnique({ where: { email } });
if (exists) {
  console.error(`✖ May account na ang ${email}.`);
  process.exit(1);
}
await db.user.create({ data: { name, email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) } });
await db.$disconnect();
console.log(`✔ Gumawa ng admin: ${email}. Mag-login at punan ang Settings.`);
