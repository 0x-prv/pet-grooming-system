import { PawPrint } from "lucide-react";

export function BrandMark({ name, tone = "light" }: { name: string; tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ribbon-500 text-white">
        <PawPrint aria-hidden className="size-5" strokeWidth={2.25} />
      </span>
      <span className={`font-display text-lg leading-tight font-semibold ${tone === "dark" ? "text-white" : "text-ink-900"}`}>
        {name}
      </span>
    </span>
  );
}
