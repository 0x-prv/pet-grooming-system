import type { Role } from "./constants";

/** Mga status na makikita sa Status Board, ayon sa pagkakasunod */
export const BOARD_FLOW = ["CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "DONE", "PICKED_UP"] as const;
export type BoardStatus = (typeof BOARD_FLOW)[number];

/** Field na may oras kapag narating ang status */
export const STAMP: Partial<Record<BoardStatus, "checkedInAt" | "startedAt" | "doneAt" | "pickedUpAt">> = {
  CHECKED_IN: "checkedInAt",
  IN_PROGRESS: "startedAt",
  DONE: "doneAt",
  PICKED_UP: "pickedUpAt",
};

type Move = { label: string; groomer: boolean };

/** Pasulong: susunod na status at kung puwede ang groomer */
export const NEXT: Partial<Record<BoardStatus, Move & { to: BoardStatus }>> = {
  CONFIRMED: { to: "CHECKED_IN", label: "Check in", groomer: false },
  CHECKED_IN: { to: "IN_PROGRESS", label: "Simulan", groomer: true },
  IN_PROGRESS: { to: "DONE", label: "Tapos na", groomer: true },
  DONE: { to: "PICKED_UP", label: "Na-pickup", groomer: false },
};

/** Pabalik (kapag nagkamali ng pindot) */
export const BACK: Partial<Record<BoardStatus, Move & { to: BoardStatus }>> = {
  CHECKED_IN: { to: "CONFIRMED", label: "Hindi pa dumating", groomer: false },
  IN_PROGRESS: { to: "CHECKED_IN", label: "Hindi pa sinimulan", groomer: true },
  DONE: { to: "IN_PROGRESS", label: "Hindi pa tapos", groomer: true },
  PICKED_UP: { to: "DONE", label: "Hindi pa na-pickup", groomer: false },
};

export function isBoardStatus(s: string): s is BoardStatus {
  return (BOARD_FLOW as readonly string[]).includes(s);
}

/** Puwede bang gawin ng user ang galaw na ito? */
export function canMove(
  user: { id: string; role: Role },
  appt: { status: string; groomerId: string | null },
  to: string,
): boolean {
  if (!isBoardStatus(appt.status)) return false;
  const move = NEXT[appt.status]?.to === to ? NEXT[appt.status] : BACK[appt.status]?.to === to ? BACK[appt.status] : null;
  if (!move) return false;
  if (user.role !== "GROOMER") return true;
  return move.groomer && appt.groomerId === user.id;
}
