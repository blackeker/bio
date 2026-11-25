import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: "Blackeker • Bio & Links",
  description: "Blackeker kişisel bio hub, projeler, canlı Spotify ve iletişim.",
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
          href="https://fonts.googleapis.com/css2?family=Bangers&family=BioRhyme:wght@700;800&family=Cherry+Bomb+One&family=Chicle&family=Creepster&family=Kalam:wght@700&family=MedievalSharp&family=MuseoModerno:wght@700&family=New+Rocker&family=Orbitron:wght@700;800&family=Pixelify+Sans:wght@700&family=Playpen+Sans:wght@700&family=Zilla+Slab:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#09090b] text-zinc-100 min-h-screen relative selection:bg-white/20 selection:text-white overflow-x-hidden antialiased">
        {/* Modern Minimalist Background: Subtle Radial Spotlight + Micro Grid */}
        <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.12),rgba(255,255,255,0))]" />
        <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        {/* Content Container */}
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
