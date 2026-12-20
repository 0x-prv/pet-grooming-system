"use client";

import { BarChart3, CalendarDays, House, KanbanSquare, KeyRound, LogOut, Menu, Scissors, Settings, UserCog, Users, Wallet, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { NavIcon, NavItem } from "@/lib/nav";
import { BrandMark } from "./BrandMark";

const ICONS: Record<NavIcon, LucideIcon> = {
  home: House,
  calendar: CalendarDays,
  board: KanbanSquare,
  users: Users,
  wallet: Wallet,
  scissors: Scissors,
  chart: BarChart3,
  staff: UserCog,
  settings: Settings,
};

export function Sidebar({
  items,
  shopName,
  user,
  logoutAction,
}: {
  items: NavItem[];
  shopName: string;
  user: { name: string; roleLabel: string };
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Isara ang mobile menu kapag lumipat ng page o pinindot ang Escape
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const nav = (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-semibold transition-colors duration-150 ${
              active ? "bg-white text-ink-900" : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon aria-hidden className={`size-5 ${active ? "text-primary-600" : ""}`} strokeWidth={2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  const footer = (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-3 px-2 py-2">
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-white/10 text-sm font-bold text-white">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{user.name}</p>
          <p className="text-xs text-white/65">{user.roleLabel}</p>
        </div>
      </div>
      <Link
        href="/account"
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
      >
        <KeyRound aria-hidden className="size-5" />
        Palitan ang password
      </Link>
      <form action={logoutAction}>
        <button
          type="submit"
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut aria-hidden className="size-5" />
          Log out
        </button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink-900 px-4 py-3 lg:hidden print:hidden">
        <BrandMark name={shopName} tone="dark" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Isara ang menu" : "Buksan ang menu"}
          className="grid size-11 place-items-center rounded-xl text-white hover:bg-white/10"
        >
          {open ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
        </button>
      </header>
      {open && (
        <div id="mobile-nav" className="fixed inset-x-0 top-[65px] bottom-0 z-20 flex flex-col bg-ink-900 lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-ink-900 lg:flex print:hidden">
        <div className="px-5 pt-5 pb-2">
          <BrandMark name={shopName} tone="dark" />
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
