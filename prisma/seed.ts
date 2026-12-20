// Sample data para masubukan agad ang system.
// Patakbuhin: npx prisma db seed  (o npm run setup)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { manilaDayRange, manilaTimeOn } from "../src/lib/format";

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
      tagline: "Malinis, mabango, at may ribbon pag-uwi.",
      about: "Grooming para sa aso at pusa sa Quezon City. Piliin ang size ng pet mo para makita agad ang presyo, tapos mag-book ng oras online.",
      email: "hello@happypaws.ph",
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
    await db.customer.create({
      data: {
        name: "Carla Reyes",
        phone: "09195556666",
        pets: {
          create: [
            { name: "Choco", species: "DOG", breed: "Poodle", size: "M", weightKg: 12 },
            { name: "Luna", species: "DOG", breed: "Pomeranian", size: "S", weightKg: 3, notes: "Nangangagat kapag ginugupitan ang kuko" },
          ],
        },
      },
    });
  }

  // Sample appointments ngayong araw (para may laman ang dashboard)
  if ((await db.appointment.count()) === 0) {
    const [joy, mark, reception] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { email: "joy@shop.com" } }),
      db.user.findUniqueOrThrow({ where: { email: "mark@shop.com" } }),
      db.user.findUniqueOrThrow({ where: { email: "reception@shop.com" } }),
    ]);
    const pets = await db.pet.findMany();
    const pet = (name: string) => pets.find((p) => p.name === name)!;
    const services = await db.service.findMany({ include: { prices: true } });
    const svc = (name: string) => services.find((x) => x.name === name)!;

    const { start: today } = manilaDayRange();
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    let receiptNo = 0;
    const book = async (opts: {
      pet: string;
      day: Date;
      time: string;
      services: string[];
      groomerId?: string;
      status: string;
      source?: string;
      paid?: { method: string; discount?: number; note?: string };
      /** Ilang minuto bago (−) o lampas (+) sa tantiya natapos */
      doneDelta?: number;
    }) => {
      const p = pet(opts.pet);
      const items = opts.services.map((n) => {
        const s = svc(n);
        return { serviceId: s.id, price: s.prices.find((x) => x.size === p.size)!.price, durationMin: s.durationMin };
      });
      const total = items.reduce((a, b) => a + b.price, 0);
      const minutes = items.reduce((a, b) => a + b.durationMin, 0);
      const startAt = manilaTimeOn(opts.day, opts.time);
      const endAt = new Date(startAt.getTime() + minutes * 60 * 1000);
      // Oras ng bawat hakbang, ayon sa status (para may laman ang Status Board)
      const reached = (s: string) => {
        const order = ["CHECKED_IN", "IN_PROGRESS", "DONE", "PICKED_UP"];
        return order.indexOf(opts.status) >= order.indexOf(s);
      };
      const at = (min: number) => new Date(startAt.getTime() + min * 60 * 1000);
      await db.appointment.create({
        data: {
          petId: p.id,
          groomerId: opts.groomerId,
          startAt,
          endAt,
          status: opts.status,
          checkedInAt: reached("CHECKED_IN") ? at(-5) : null,
          startedAt: reached("IN_PROGRESS") ? at(5) : null,
          doneAt: reached("DONE") ? new Date(endAt.getTime() + (opts.doneDelta ?? -5) * 60 * 1000) : null,
          pickedUpAt: reached("PICKED_UP") ? new Date(endAt.getTime() + 15 * 60 * 1000) : null,
          source: opts.source ?? "STAFF",
          totalPrice: total,
          services: { create: items },
          payment: opts.paid
            ? {
                create: {
                  subtotal: total,
                  discount: opts.paid.discount ?? 0,
                  discountNote: opts.paid.note ?? null,
                  amount: total - (opts.paid.discount ?? 0),
                  method: opts.paid.method,
                  reference: opts.paid.method === "CASH" ? null : "1009 234 5678",
                  receiptNo: ++receiptNo,
                  paidAt: new Date(endAt.getTime() + 10 * 60 * 1000),
                  receivedById: reception.id,
                },
              }
            : undefined,
        },
      });
    };

    // 30 araw na history (para may laman ang Reports). Deterministic: pareho bawat reset.
    let rnd = 7;
    const rand = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
    const combos = [["Full Groom"], ["Basic Bath"], ["Full Groom", "Nail Trim"], ["Basic Bath", "Ear Cleaning"], ["Face, Feet & Sanitary Trim"], ["Basic Bath", "De-shedding Treatment"], ["Full Groom", "Teeth Brushing"]];
    const times = ["09:00", "10:30", "13:00", "14:30", "16:00"];
    const methods = ["CASH", "CASH", "CASH", "GCASH", "GCASH", "MAYA", "CARD"];
    for (let d = 30; d >= 1; d--) {
      const day = new Date(today.getTime() - d * 24 * 60 * 60 * 1000);
      if (new Date(day.getTime() + 8 * 3600 * 1000).getUTCDay() === 0) continue; // sarado tuwing Linggo
      const n = 2 + Math.floor(rand() * 4);
      for (const [i, time] of times.slice(0, n).entries()) {
        const roll = rand();
        const status = roll < 0.06 ? "NO_SHOW" : roll < 0.11 ? "CANCELLED" : "PICKED_UP";
        const services = pick(combos);
        const disc = status === "PICKED_UP" && rand() < 0.15;
        await book({
          pet: pick(pets).name,
          day,
          time,
          services,
          groomerId: i % 2 === 0 ? joy.id : mark.id,
          status,
          source: rand() < 0.35 ? "ONLINE" : rand() < 0.2 ? "WALK_IN" : "STAFF",
          doneDelta: Math.round(rand() * 30 - 15) + (i % 2 === 0 ? 0 : 10),
          paid: status === "PICKED_UP" ? { method: pick(methods), discount: disc ? 50 : 0, note: disc ? "Suki" : undefined } : undefined,
        });
      }
    }

    await book({ pet: "Bantay", day: today, time: "09:00", services: ["Full Groom", "Nail Trim"], groomerId: joy.id, status: "PICKED_UP", paid: { method: "GCASH" } });
    await book({ pet: "Choco", day: today, time: "10:00", services: ["Basic Bath"], groomerId: mark.id, status: "DONE" });
    await book({ pet: "Brownie", day: today, time: "11:30", services: ["Basic Bath", "De-shedding Treatment"], groomerId: mark.id, status: "IN_PROGRESS" });
    await book({ pet: "Mingming", day: today, time: "13:00", services: ["Basic Bath", "Ear Cleaning"], groomerId: joy.id, status: "CONFIRMED" });
    await book({ pet: "Luna", day: today, time: "15:00", services: ["Face, Feet & Sanitary Trim"], groomerId: joy.id, status: "CONFIRMED" });
    await book({ pet: "Choco", day: tomorrow, time: "10:00", services: ["Full Groom"], status: "PENDING", source: "ONLINE" });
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
