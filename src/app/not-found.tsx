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
    <div className="min-h-screen flex flex-col items-center justify-center text-center p-6 space-y-4">
      <h2 className="text-4xl font-extrabold text-white">404</h2>
      <p className="text-zinc-400 text-sm">Aradığınız sayfa bulunamadı.</p>
      <Link
        href="/"
        className="px-4 py-2 rounded-xl bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-sm hover:bg-indigo-600/40 transition-colors"
      >
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
