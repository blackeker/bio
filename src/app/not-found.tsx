import Link from "next/link";
import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Sayfa Bulunamadı • Blackeker",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-center text-center p-6 space-y-4">
      <p className="text-xs font-mono text-zinc-500">404</p>
      <h2 className="text-lg font-semibold text-zinc-100">Aradığınız sayfa bulunamadı</h2>
      <Link
        href="/"
        className="px-4 py-2 rounded-lg bg-zinc-100 text-zinc-950 text-xs font-medium hover:bg-white transition-colors"
      >
        Ana sayfaya dön
      </Link>
    </div>
  );
}
