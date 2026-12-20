import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito_Sans } from "next/font/google";
import { db } from "@/lib/db";
import "./globals.css";

const nunito = Nunito_Sans({ variable: "--font-nunito", subsets: ["latin"], display: "swap" });
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600"], display: "swap" });

// Laging galing sa database ang pangalan ng shop, kaya walang page na ginagawa habang nagbu-build.
// (Para gumana ang `next build` kahit wala pang database, hal. sa deploy.)
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const shop = await db.shopSettings.findUnique({ where: { id: 1 } });
  const name = shop?.name ?? "Pet Grooming";
  return {
    title: { default: name, template: `%s · ${name}` },
    description: shop?.about ?? "Mag-book ng pet grooming online.",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2346d8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fil" className={`${nunito.variable} ${fredoka.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
