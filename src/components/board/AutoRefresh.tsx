"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

/** I-refresh ang server data habang nakabukas ang tab, para kita agad ang update ng iba */
export function AutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [last, setLast] = useState<Date | null>(null);

  useEffect(() => {
    setLast(new Date());
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      start(() => router.refresh());
      setLast(new Date());
    };
    const timer = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, seconds]);

  return (
    <button
      type="button"
      onClick={() => {
        start(() => router.refresh());
        setLast(new Date());
      }}
      className="btn-ghost min-h-11 text-sm text-ink-500"
    >
      <RefreshCw aria-hidden className={`size-4 ${pending ? "animate-spin" : ""}`} />
      <span>
        {last
          ? `Updated ${last.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}`
          : "I-refresh"}
      </span>
    </button>
  );
}
