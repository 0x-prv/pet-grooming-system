import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-16 text-center">
      <div>
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-2 text-ink-500">
          <SearchX aria-hidden className="size-7" />
        </span>
        <h1 className="mt-6 font-display text-3xl font-semibold">Hindi makita ang page</h1>
        <p className="mt-2 text-ink-500">Baka nabura na ito, o mali ang link.</p>
        <Link href="/" className="btn-secondary mt-8">
          <ArrowLeft aria-hidden className="size-4" />
          Bumalik sa homepage
        </Link>
      </div>
    </main>
  );
}
