import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "./session";

/** Session ng staff para sa API routes (o null) */
export async function staffSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}
