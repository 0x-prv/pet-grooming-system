import type { Role } from "./constants";

export type NavItem = { href: string; label: string; icon: string; roles: Role[] };

const ALL: Role[] = ["ADMIN", "RECEPTIONIST", "GROOMER"];
const FRONT: Role[] = ["ADMIN", "RECEPTIONIST"];
const ADMIN: Role[] = ["ADMIN"];

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "🏠", roles: ALL },
  { href: "/appointments", label: "Appointments", icon: "📅", roles: ALL },
  { href: "/queue", label: "Status Board", icon: "📋", roles: ALL },
  { href: "/customers", label: "Customers & Pets", icon: "🐶", roles: FRONT },
  { href: "/payments", label: "Payments", icon: "💵", roles: FRONT },
  { href: "/services", label: "Services & Pricing", icon: "✂️", roles: ADMIN },
  { href: "/reports", label: "Reports", icon: "📊", roles: ADMIN },
  { href: "/staff", label: "Staff", icon: "👥", roles: ADMIN },
  { href: "/settings", label: "Settings", icon: "⚙️", roles: ADMIN },
];

export function rolesFor(href: string): Role[] {
  return NAV_ITEMS.find((i) => i.href === href)?.roles ?? ALL;
}
