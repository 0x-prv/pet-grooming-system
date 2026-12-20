import "server-only";
import { getCurrentUser } from "./auth";

/**
 * Naka-login na staff para sa API routes (o null).
 * Dumadaan sa database para tanggihan ang na-disable o na-logout na account.
 */
export async function staffSession() {
  return getCurrentUser();
}
