// Lahat ng format ng pera, oras at petsa ay dito lang, naka-Asia/Manila.
export const SHOP_TIMEZONE = "Asia/Manila";
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000; // UTC+8, walang daylight saving

export function peso(amount: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: SHOP_TIMEZONE });
}

export function formatLongDate(date: Date) {
  return date.toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: SHOP_TIMEZONE,
  });
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** Simula at dulo ng isang araw sa Manila, bilang UTC Date (para sa database query). */
export function manilaDayRange(date = new Date()) {
  const manila = new Date(date.getTime() + MANILA_OFFSET_MS);
  const start = new Date(
    Date.UTC(manila.getUTCFullYear(), manila.getUTCMonth(), manila.getUTCDate()) - MANILA_OFFSET_MS,
  );
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

/** Gumawa ng Date mula sa "HH:mm" sa araw na iyon (Manila). */
export function manilaTimeOn(dayStart: Date, hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(dayStart.getTime() + (h * 60 + m) * 60 * 1000);
}

/** Minuto mula hatinggabi (Manila) ng isang Date. */
export function manilaMinutes(date: Date) {
  const manila = new Date(date.getTime() + MANILA_OFFSET_MS);
  return manila.getUTCHours() * 60 + manila.getUTCMinutes();
}

const DAY_NAMES = ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"];

/** "1,2,3,4,5,6" -> "Lunes–Sabado" */
export function formatOpenDays(openDays: string) {
  const days = openDays.split(",").map(Number).filter((d) => d >= 0 && d <= 6).sort();
  if (!days.length) return "Sarado";
  const consecutive = days.every((d, i) => i === 0 || d === days[i - 1] + 1);
  if (consecutive && days.length > 2) return `${DAY_NAMES[days[0]]}–${DAY_NAMES[days[days.length - 1]]}`;
  return days.map((d) => DAY_NAMES[d]).join(", ");
}

/** "09:00" -> "9:00 AM" */
export function formatClock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: SHOP_TIMEZONE });
}

/** Para sa <input type="date">: "YYYY-MM-DD" sa Manila */
export function toDateInput(date: Date | null | undefined) {
  if (!date) return "";
  const m = new Date(date.getTime() + MANILA_OFFSET_MS);
  return m.toISOString().slice(0, 10);
}

/** Edad mula sa birthdate: "2 taon", "5 buwan" */
export function petAge(birthDate: Date | null | undefined, now = new Date()) {
  if (!birthDate) return null;
  let months = (now.getFullYear() - birthDate.getFullYear()) * 12 + (now.getMonth() - birthDate.getMonth());
  if (now.getDate() < birthDate.getDate()) months -= 1;
  if (months < 1) return "wala pang 1 buwan";
  if (months < 12) return `${months} buwan`;
  const years = Math.floor(months / 12);
  return `${years} taon`;
}
