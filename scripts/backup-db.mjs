// Backup ng buong database bilang JSON file sa backups/ (itinatago ang huling 14).
// Gamit: npm run db:backup   — ligtas gawin kahit tumatakbo ang app.
// May sariling restore din ang Neon (dashboard > Restore) para sa mga nakaraang oras.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const KEEP = 14;
const db = new PrismaClient();
const data = {
  exportedAt: new Date().toISOString(),
  shopSettings: await db.shopSettings.findMany(),
  users: await db.user.findMany(),
  customers: await db.customer.findMany(),
  pets: await db.pet.findMany(),
  services: await db.service.findMany(),
  servicePrices: await db.servicePrice.findMany(),
  appointments: await db.appointment.findMany(),
  appointmentServices: await db.appointmentService.findMany(),
  payments: await db.payment.findMany(),
};
await db.$disconnect();

const dir = path.resolve("backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 19).replace(/[:T]/g, "-");
const file = path.join(dir, `grooming-${stamp}.json`);
writeFileSync(file, JSON.stringify(data, null, 1));
console.log(`✔ Na-backup: ${file} (${data.appointments.length} bookings, ${data.payments.length} bayad)`);

const old = readdirSync(dir).filter((f) => /^grooming-.*\.json$/.test(f)).sort().reverse().slice(KEEP);
for (const f of old) rmSync(path.join(dir, f));
