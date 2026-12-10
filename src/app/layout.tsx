import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Blackeker — Personal Space",
  description: "Blackeker'in projeleri, canlı müzik durumu ve iletişim bağlantıları.",
  keywords: ["Blackeker", "bio", "developer", "portfolio", "mechatronics"],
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
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#070709] text-zinc-100 min-h-screen relative selection:bg-white/20 selection:text-white overflow-x-hidden antialiased">
        {children}
      </body>
    </html>
  );
}
