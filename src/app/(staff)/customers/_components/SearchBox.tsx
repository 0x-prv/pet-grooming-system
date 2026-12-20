"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/** Live search na nag-a-update ng ?q= sa URL. Gumagana rin nang walang JavaScript (GET form). */
export function SearchBox({ initial }: { initial: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const q = value.trim();
      startTransition(() => router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname));
    }, 250);
    return () => clearTimeout(t);
  }, [value, pathname, router]);

  return (
    <form role="search" action={pathname} className="relative w-full sm:max-w-sm">
      <label htmlFor="q" className="sr-only">Hanapin ang customer</label>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-500" />
      <input
        id="q"
        name="q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        placeholder="Pangalan, phone, o pangalan ng pet"
        autoComplete="off"
        className={`input pr-11 pl-11 [&::-webkit-search-cancel-button]:hidden ${pending ? "opacity-80" : ""}`}
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Burahin ang search"
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-500 hover:bg-surface-2"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </form>
  );
}
