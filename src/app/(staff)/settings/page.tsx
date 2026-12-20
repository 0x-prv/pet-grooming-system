import { PageHeader, SavedNotice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rolesFor } from "@/lib/nav";
import { saveSettings } from "./actions";
import { SettingsForm } from "./_components/SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireUser(rolesFor("/settings"));
  const { saved } = await searchParams;
  const shop = await db.shopSettings.findUnique({ where: { id: 1 } });
  const initial = shop ?? {
    name: "Pet Grooming",
    tagline: null,
    about: null,
    address: null,
    phone: null,
    email: null,
    openTime: "09:00",
    closeTime: "18:00",
    openDays: "1,2,3,4,5,6",
    slotMinutes: 30,
    onlineBooking: true,
  };
  return (
    <>
      <PageHeader title="Settings" description="Impormasyon ng shop, oras, at online booking" />
      <SavedNotice message={saved ? "Na-save ang settings." : null} />
      <SettingsForm action={saveSettings} initial={initial} />
    </>
  );
}
