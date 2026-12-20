import { NextResponse, type NextRequest } from "next/server";
import { staffSession } from "@/lib/api-auth";
import { db } from "@/lib/db";

/** GET /api/customers/search?q=... (staff lang) */
export async function GET(req: NextRequest) {
  const session = await staffSession();
  if (!session || session.role === "GROOMER") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ customers: [] });
  const digits = q.replace(/\D/g, "");

  const customers = await db.customer.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits.replace(/^63/, "0") } }] : []),
        { pets: { some: { name: { contains: q, mode: "insensitive" as const } } } },
      ],
    },
    orderBy: { name: "asc" },
    take: 8,
    select: {
      id: true,
      name: true,
      phone: true,
      pets: { orderBy: { name: "asc" }, select: { id: true, name: true, species: true, size: true, notes: true } },
    },
  });
  return NextResponse.json({ customers });
}
