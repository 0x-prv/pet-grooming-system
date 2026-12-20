import { PrismaClient } from "@prisma/client";

// Isang PrismaClient lang habang naka-hot reload sa dev
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
