"use client";

import { AlertCircle, CheckCircle2, Home, LoaderCircle, LogIn, Scissors, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveStatus } from "@/app/(staff)/queue/actions";

const ICONS: Record<string, typeof LogIn> = {
  CHECKED_IN: LogIn,
  IN_PROGRESS: Scissors,
  DONE: CheckCircle2,
  PICKED_UP: Home,
};

type Move = { to: string; label: string };

export function StatusActions({
  id,
  status,
  next,
  back,
  petName,
  compact,
}: {
  id: string;
  status: string;
  next?: Move | null;
  back?: Move | null;
  petName: string;
  /** Makitid na lugar (board card): icon lang ang "Ibalik" */
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (to: string) => {
    setError(null);
    setBusy(to);
    start(async () => {
      const res = await moveStatus(id, status, to);
      setBusy(null);
      if (res.message) {
        setError(res.message);
        // Ipakita muna ang mensahe bago i-refresh (lilipat ng column ang card at mawawala ito)
        setTimeout(() => router.refresh(), 2500);
      }
    });
  };

  if (!next && !back) return null;
  const Icon = next ? (ICONS[next.to] ?? CheckCircle2) : CheckCircle2;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {next && (
          <button
            type="button"
            onClick={() => run(next.to)}
            disabled={pending}
            aria-label={`${next.label}: ${petName}`}
            className={`btn flex-1 whitespace-nowrap ${next.to === "IN_PROGRESS" || next.to === "DONE" ? "btn-primary" : "btn-secondary"}`}
          >
            {busy === next.to ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Icon aria-hidden className="size-4" />}
            {next.label}
          </button>
        )}
        {back && (
          <button
            type="button"
            onClick={() => run(back.to)}
            disabled={pending}
            title={back.label}
            aria-label={`${back.label}: ${petName}`}
            className={`btn-ghost min-h-11 shrink-0 px-3 text-ink-500 ${next || compact ? "" : "w-full"}`}
          >
            {busy === back.to ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Undo2 aria-hidden className="size-4" />}
            <span className={compact ? "sr-only" : ""}>Ibalik</span>
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold text-danger-700">
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
