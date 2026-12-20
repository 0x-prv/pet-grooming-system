import Link from "next/link";
import { db } from "@/lib/db";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Staff Login" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const shop = await db.shopSettings.findUnique({ where: { id: 1 } });

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl text-white">🐾</div>
          <h1 className="text-xl font-semibold text-slate-900">{shop?.name ?? "Pet Grooming"}</h1>
          <p className="text-sm text-slate-500">Staff login</p>
        </div>
        <div className="card p-6">
          <LoginForm next={next} />
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">
          Customer ka ba? <Link href="/book" className="font-medium text-brand-700 hover:underline">Mag-book dito</Link>
        </p>
      </div>
    </main>
  );
}
