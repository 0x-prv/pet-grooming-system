// Sample data para masubukan agad ang system.
// Patakbuhin: npx prisma db seed  (o npm run setup)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const DEFAULT_PASSWORD = "password123";

async function main() {
  // Shop settings
  await db.shopSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Happy Paws Grooming",
      address: "123 Sample St., Quezon City",
      phone: "0917 123 4567",
      openTime: "09:00",
      closeTime: "18:00",
      openDays: "1,2,3,4,5,6",
      slotMinutes: 30,
    },
  });

  // Staff accounts
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
  const staff = [
    { name: "Owner Admin", email: "admin@shop.com", role: "ADMIN" },
    { name: "Rina Reception", email: "reception@shop.com", role: "RECEPTIONIST" },
    { name: "Joy Groomer", email: "joy@shop.com", role: "GROOMER" },
    { name: "Mark Groomer", email: "mark@shop.com", role: "GROOMER" },
  ];
  for (const s of staff) {
    await db.user.upsert({
      where: { email: s.email },
      update: {},
      create: { ...s, passwordHash },
    });
  }

  // Services at presyo bawat size (S, M, L, XL)
  if ((await db.service.count()) === 0) {
    const services = [
      { name: "Basic Bath", description: "Ligo, blow dry, cologne", durationMin: 60, prices: [350, 450, 550, 700] },
      { name: "Full Groom", description: "Ligo, gupit, nail trim, ear cleaning", durationMin: 120, prices: [600, 800, 1000, 1300] },
      { name: "Face, Feet & Sanitary Trim", description: "Trim sa mukha, paa, at sanitary area", durationMin: 45, prices: [250, 300, 350, 450] },
      { name: "Nail Trim", description: "Gupit at file ng kuko", durationMin: 15, prices: [100, 120, 150, 180], isAddon: true },
      { name: "Ear Cleaning", description: "Linis ng tenga", durationMin: 15, prices: [100, 120, 150, 180], isAddon: true },
      { name: "Teeth Brushing", description: "Toothbrush at pet toothpaste", durationMin: 15, prices: [120, 150, 180, 200], isAddon: true },
      { name: "De-shedding Treatment", description: "Para sa nalalagas na balahibo", durationMin: 30, prices: [300, 400, 500, 650], isAddon: true },
    ];
    const sizes = ["S", "M", "L", "XL"];
    for (const [i, s] of services.entries()) {
      await db.service.create({
        data: {
          name: s.name,
          description: s.description,
          durationMin: s.durationMin,
          isAddon: s.isAddon ?? false,
          sortOrder: i,
          prices: { create: sizes.map((size, j) => ({ size, price: s.prices[j] })) },
        },
      });
    }
  }

  // Sample customers at pets
  if ((await db.customer.count()) === 0) {
    await db.customer.create({
      data: {
        name: "Maria Santos",
        phone: "09171112222",
        email: "maria@example.com",
        pets: {
          create: [
            { name: "Bantay", species: "DOG", breed: "Shih Tzu", size: "S", weightKg: 6, color: "White/Brown" },
            { name: "Mingming", species: "CAT", breed: "Persian", size: "S", weightKg: 4, notes: "Takot sa blower" },
          ],
        },
      },
    });
    await db.customer.create({
      data: {
        name: "Juan Dela Cruz",
        phone: "09183334444",
        pets: {
          create: [
            { name: "Brownie", species: "DOG", breed: "Golden Retriever", size: "L", weightKg: 30, notes: "Allergic sa oatmeal shampoo" },
          ],
        },
      },
    });
  }

  console.log("✔ Seed done.");
  console.log(`  Login accounts (password: ${DEFAULT_PASSWORD}):`);
  for (const s of staff) console.log(`   - ${s.email} (${s.role})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
