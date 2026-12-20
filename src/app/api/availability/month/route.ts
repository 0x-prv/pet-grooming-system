import { NextResponse, type NextRequest } from "next/server";
import { staffSession } from "@/lib/api-auth";
import { getMonthStates } from "@/lib/availability";

/** GET /api/availability/month?month=YYYY-MM&duration=90[&scope=staff] */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const month = p.get("month") ?? "";
  const duration = Number(p.get("duration"));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isInteger(duration) || duration < 5 || duration > 600) {
    return NextResponse.json({ error: "Invalid month or duration" }, { status: 400 });
  }
  const staff = p.get("scope") === "staff" ? await staffSession() : null;
  if (p.get("scope") === "staff" && !staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const states = await getMonthStates({ month, duration, online: !staff });
  return NextResponse.json({ states });
}
