import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { db } from "@/lib/db";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Staff Login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const shop = await db.shopSettings.findUnique({ where: { id: 1 } });

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <BrandMark name={shop?.name ?? "Pet Grooming"} />
        </div>
        <div className="panel p-6 sm:p-7">
          <h1 className="text-xl font-extrabold">Staff login</h1>
          <p className="mt-1 mb-6 text-sm text-ink-500">Para sa owner, receptionist, at groomers.</p>
          <LoginForm next={next} />
        </div>
        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Bumalik sa booking page
        </Link>
      </div>
    </main>
  );
}
