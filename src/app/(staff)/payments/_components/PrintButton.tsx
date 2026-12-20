"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary">
      <Printer aria-hidden className="size-5" />
      I-print ang resibo
    </button>
  );
}
