import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import type { Role } from "./constants";
import { SESSION_COOKIE, verifySession } from "./session";

// Kunin ang naka-login na user (o null). Chine-check din kung active pa siya.
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true },
  });
  // Na-disable, o pinalitan ang password pagkatapos ng login na ito
  if (!user || !user.active || (session.v ?? 0) !== user.sessionVersion) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role as Role, active: user.active };
});

export async function requireUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    // May cookie pero hindi na tanggap (na-disable o pinalitan ang password): burahin sa /login
    const hasCookie = (await cookies()).has(SESSION_COOKIE);
    redirect(hasCookie ? "/login?expired=1" : "/login");
  }
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
