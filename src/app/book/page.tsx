import Link from "next/link";

export const metadata = { title: "Mag-book" };

export default function BookPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-50 px-4">
      <div className="card max-w-md p-6 text-center">
        <p className="text-3xl">📅</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">Booking calendar</h1>
        <p className="mt-2 text-sm text-slate-600">
          Dito pipili ang customer ng service, size ng pet, petsa sa calendar, at available na oras. Gagawin ito sa Step 4.
        </p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">← Bumalik</Link>
      </div>
    </main>
  );
}
