"use client";

import { useRouter } from "next/navigation";

/** Tumalon sa ibang petsa */
export function DateJump({ value, basePath = "/appointments" }: { value: string; basePath?: string }) {
  const router = useRouter();
  return (
    <>
      <label htmlFor="jump-date" className="sr-only">
        Pumunta sa petsa
      </label>
      <input
        id="jump-date"
        type="date"
        value={value}
        onChange={(e) => {
          const v = e.currentTarget.value;
          if (v) router.push(`${basePath}?date=${v}`);
        }}
        className="input w-auto"
      />
    </>
  );
}
