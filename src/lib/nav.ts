import type { Role } from "./constants";

// Pangalan ng icon (Lucide). Ang mapping sa component ay nasa components/Sidebar.tsx
export type NavIcon = "home" | "calendar" | "board" | "users" | "wallet" | "scissors" | "chart" | "staff" | "settings";

export type NavItem = { href: string; label: string; icon: NavIcon; roles: Role[] };

const ALL: Role[] = ["ADMIN", "RECEPTIONIST", "GROOMER"];
const FRONT: Role[] = ["ADMIN", "RECEPTIONIST"];
const ADMIN: Role[] = ["ADMIN"];

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", roles: ALL },
  { href: "/appointments", label: "Appointments", icon: "calendar", roles: ALL },
  { href: "/queue", label: "Status Board", icon: "board", roles: ALL },
  { href: "/customers", label: "Customers & Pets", icon: "users", roles: FRONT },
  { href: "/payments", label: "Payments", icon: "wallet", roles: FRONT },
  { href: "/services", label: "Services & Pricing", icon: "scissors", roles: ADMIN },
  { href: "/reports", label: "Reports", icon: "chart", roles: ADMIN },
  { href: "/staff", label: "Staff", icon: "staff", roles: ADMIN },
  { href: "/settings", label: "Settings", icon: "settings", roles: ADMIN },
];

export function rolesFor(href: string): Role[] {
  return NAV_ITEMS.find((i) => i.href === href)?.roles ?? ALL;
}
