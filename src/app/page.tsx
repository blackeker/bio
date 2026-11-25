"use client";

import React, { useState, useEffect } from "react";
import { ProfileCard } from "@/components/ProfileCard";
import { GitHubSection } from "@/components/GitHubSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { SkillsSection } from "@/components/SkillsSection";
import { MusicSection } from "@/components/MusicSection";
import { DiscordCard } from "@/components/DiscordCard";
import { ReactionsBar } from "@/components/ReactionsBar";
import { MessageDrawer } from "@/components/MessageDrawer";
import { Clock } from "lucide-react";
import { bioConfig } from "@/config/bio";
import { DiscordProvider, useDiscord } from "@/context/DiscordContext";

function MainContent() {
  const [isMessageOpen, setMessageOpen] = useState(false);
  const [time, setTime] = useState<string>("");
  const { statusInfo } = useDiscord();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        new Intl.DateTimeFormat("tr-TR", {
          timeZone: bioConfig.timezone,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now)
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Track mouse coordinates for interactive card-shine sheen
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.documentElement.style.setProperty("--mouse-x", `${e.clientX}px`);
      document.documentElement.style.setProperty("--mouse-y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 sm:p-8 lg:p-12 z-10 max-w-6xl mx-auto gap-6">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between pb-4 border-b border-white/5 z-20">
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono transition-colors duration-300 ${statusInfo.headerPillClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`} />
            <span>{statusInfo.label}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-500 font-mono">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <span>Gaziantep, TR • {time || "00:00:00"}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Header Action */}
          <button
            onClick={() => setMessageOpen(true)}
            className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-zinc-300 hover:text-white transition-all active:scale-95"
          >
            İletişim
          </button>
        </div>
      </header>

      {/* Main 2-Column Hero Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start z-10 flex-1">
        {/* Left Column — Identity, GitHub Heatmap, Projects & Skills */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          <ProfileCard onOpenMessage={() => setMessageOpen(true)} />
          <GitHubSection />
          <ProjectsSection />
          <SkillsSection />
        </section>

        {/* Right Column — Live Presence: Discord, Gaming Identity, Spotify, Synced Lyrics & Reactions */}
        <section className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-8">
          <DiscordCard />
          <MusicSection />
          <ReactionsBar />
        </section>
      </main>

      {/* Footer */}
      <footer className="pt-8 pb-4 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 font-mono gap-2 z-10">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-zinc-400" />
          <span>Gaziantep, TR • {time || "00:00:00"} (GMT+3)</span>
        </div>
        <div>
          © {new Date().getFullYear()} {bioConfig.name} (@{bioConfig.alias}) • Portfolyo
        </div>
      </footer>

      {/* Message Modal */}
      <MessageDrawer
        isOpen={isMessageOpen}
        onClose={() => setMessageOpen(false)}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <DiscordProvider>
      <MainContent />
    </DiscordProvider>
  );
}
