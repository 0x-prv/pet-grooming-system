import { Sidebar } from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { db } from "@/lib/db";
import { NAV_ITEMS } from "@/lib/nav";
import { logout } from "../login/actions";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const shop = await db.shopSettings.findUnique({ where: { id: 1 } });
  const items = NAV_ITEMS.filter((i) => i.roles.includes(user.role));

  return (
    <div className="min-h-dvh lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:font-bold"
      >
        Lumaktaw sa content
      </a>
      <Sidebar
        items={items}
        shopName={shop?.name ?? "Pet Grooming"}
        user={{ name: user.name, roleLabel: ROLE_LABELS[user.role] }}
        logoutAction={logout}
      />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8 print:p-0">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
