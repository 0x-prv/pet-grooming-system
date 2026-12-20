import { NextResponse, type NextRequest } from "next/server";
import { staffSession } from "@/lib/api-auth";
import { getDaySlots, isYmd } from "@/lib/availability";

/**
 * GET /api/availability?date=YYYY-MM-DD&duration=90[&groomer=id&exclude=id]
 * Public (online booking). Ang groomer/exclude at walang lead time ay para sa staff lang.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const date = p.get("date");
  const duration = Number(p.get("duration"));
  if (!isYmd(date) || !Number.isInteger(duration) || duration < 5 || duration > 600) {
    return NextResponse.json({ error: "Invalid date or duration" }, { status: 400 });
  }

  const staff = p.get("scope") === "staff" ? await staffSession() : null;
  if (p.get("scope") === "staff" && !staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const slots = await getDaySlots({
    ymd: date,
    duration,
    online: !staff,
    groomerId: staff ? p.get("groomer") || undefined : undefined,
    excludeId: staff ? p.get("exclude") || undefined : undefined,
  });

  // Hindi ipinapakita sa publiko kung sinong groomer ang libre
  return NextResponse.json({
    slots: staff ? slots : slots.map(({ time, startAt }) => ({ time, startAt, groomerIds: [] })),
  });
}
