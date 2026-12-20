import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { addDays, dayStart } from "@/lib/availability";
import { db } from "@/lib/db";
import { parsePeriod } from "@/lib/reports";

const MANILA = { timeZone: "Asia/Manila" } as const;

/** CSV value: lagyan ng quotes kapag may comma, quote, o bagong linya; iwasan ang formula injection sa Excel */
function cell(v: string | number | null | undefined) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "Admin lang" }, { status: 403 });

  const sp = req.nextUrl.searchParams;
  const period = parsePeriod({ from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined, p: sp.get("p") ?? undefined });
  const payments = await db.payment.findMany({
    where: { paidAt: { gte: dayStart(period.from), lt: dayStart(addDays(period.to, 1)) } },
    orderBy: { paidAt: "asc" },
    include: {
      receivedBy: { select: { name: true } },
      appointment: {
        select: {
          groomer: { select: { name: true } },
          pet: { select: { name: true, customer: { select: { name: true, phone: true } } } },
          services: { select: { service: { select: { name: true } } } },
        },
      },
    },
  });

  const header = ["Resibo", "Petsa", "Oras", "Customer", "Phone", "Pet", "Services", "Groomer", "Subtotal", "Discount", "Dahilan ng discount", "Total", "Paraan", "Reference", "Tinanggap ni"];
  const rows = payments.map((p) => [
    p.receiptNo ? String(p.receiptNo).padStart(6, "0") : "",
    p.paidAt.toLocaleDateString("en-CA", MANILA),
    p.paidAt.toLocaleTimeString("en-PH", { ...MANILA, hour: "2-digit", minute: "2-digit" }),
    p.appointment.pet.customer.name,
    p.appointment.pet.customer.phone,
    p.appointment.pet.name,
    p.appointment.services.map((s) => s.service.name).join("; "),
    p.appointment.groomer?.name ?? "",
    p.subtotal,
    p.discount,
    p.discountNote ?? "",
    p.amount,
    p.method,
    p.reference ?? "",
    p.receivedBy?.name ?? "",
  ]);
  const total = payments.reduce((s, p) => s + p.amount, 0);
  rows.push(["", "", "", "", "", "", "", "", "", "", "TOTAL", total, "", "", ""]);

  // BOM para mabasa ng Excel ang ₱ at ñ nang tama
  const body = "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="payments_${period.from}_${period.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
