import type { Metadata, Viewport } from "next";
import { BackgroundEffect } from "@/components/BackgroundEffect";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Blackeker — Personal Space",
  description: "Blackeker'in projeleri, canlı müzik durumu ve iletişim bağlantıları.",
  keywords: ["Blackeker", "bio", "developer", "portfolio", "link hub"],
  authors: [{ name: "Blackeker" }],
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#09090b] text-zinc-100 min-h-screen relative selection:bg-white/20 selection:text-white overflow-x-hidden antialiased">
        <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.18),rgba(255,255,255,0))]" />
        <div className="ambient-mesh" />
        <BackgroundEffect />

        {/* Content Container */}
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
