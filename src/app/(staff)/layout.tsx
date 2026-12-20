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
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar
        items={items}
        shopName={shop?.name ?? "Pet Grooming"}
        user={{ name: user.name, roleLabel: ROLE_LABELS[user.role] }}
        logoutAction={logout}
      />
      <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
    </div>
  );
}
