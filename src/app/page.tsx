"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { WebGLCanvas, FLOWER_HOTSPOTS } from "@/components/WebGLCanvas";
import { ProfileCard } from "@/components/ProfileCard";
import { GitHubSection } from "@/components/GitHubSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { MusicSection, SpotifyTrackData } from "@/components/MusicSection";
import { MessageDrawer } from "@/components/MessageDrawer";
import { Pause, Play, X, ArrowUpRight, Music2 } from "lucide-react";
import { bioConfig } from "@/config/bio";

type ActivePanel = "profile" | "projects" | "github" | "music" | null;

interface ParsedLine {
  timeMs: number;
  text: string;
}

function parseLrc(lrc: string): ParsedLine[] {
  const lines: ParsedLine[] = [];
  const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/;
  for (const raw of lrc.split("\n")) {
    const match = raw.match(regex);
    if (match) {
      const min = parseInt(match[1], 10);
      const sec = parseInt(match[2], 10);
      const ms = parseInt(match[3].padEnd(3, "0"), 10);
      const text = match[4].trim();
      if (text) lines.push({ timeMs: min * 60000 + sec * 1000 + ms, text });
    }
  }
  return lines;
}

export default function HomePage() {
  const [isMessageOpen, setMessageOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState<string>("");
  const hotspotRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Live Spotify & Lyrics state
  const [music, setMusic] = useState<SpotifyTrackData | null>(null);
  const [progressMs, setProgressMs] = useState(0);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string[] | null>(null);
  const lastTrackKey = useRef<string>("");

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

  const fetchNowPlaying = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await fetch("/api/spotify/now-playing", { cache: "no-store" });
      if (!res.ok) return;
      const json: SpotifyTrackData = await res.json();
      setMusic(json);
      if (json.progressMs !== undefined) setProgressMs(json.progressMs);
    } catch {
      setMusic({ isPlaying: false });
    }
  }, []);

  useEffect(() => {
    fetchNowPlaying();
    const id = setInterval(fetchNowPlaying, music?.isPlaying ? 15000 : 30000);
    return () => clearInterval(id);
  }, [fetchNowPlaying, music?.isPlaying]);

  // Smoothly advance progress while playing
  useEffect(() => {
    if (!music?.isPlaying) return;
    const id = setInterval(() => {
      setProgressMs((p) => p + 500);
    }, 500);
    return () => clearInterval(id);
  }, [music?.isPlaying]);

  // Fetch lyrics when track changes
  useEffect(() => {
    if (!music?.isPlaying || !music.title || !music.artist) {
      setSyncedLyrics(null);
      setPlainLyrics(null);
      lastTrackKey.current = "";
      return;
    }
    const key = `${music.artist}::${music.title}`;
    if (key === lastTrackKey.current) return;
    lastTrackKey.current = key;

    fetch(
      `/api/lyrics?artist=${encodeURIComponent(music.artist)}&title=${encodeURIComponent(
        music.title
      )}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.syncedLyrics) {
          setSyncedLyrics(parseLrc(data.syncedLyrics));
          setPlainLyrics(null);
        } else if (data.plainLyrics) {
          setPlainLyrics(
            String(data.plainLyrics)
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean)
          );
          setSyncedLyrics(null);
        }
      })
      .catch(() => {
        setSyncedLyrics(null);
        setPlainLyrics(null);
      });
  }, [music?.isPlaying, music?.title, music?.artist]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") {
        setActivePanel(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Compute left (previous/current) and right (upcoming) lyric lines
  let leftLines: { text: string; active?: boolean }[] = [];
  let rightLines: { text: string }[] = [];

  if (music?.isPlaying) {
    if (syncedLyrics && syncedLyrics.length > 0) {
      let activeIdx = 0;
      for (let i = 0; i < syncedLyrics.length; i++) {
        if (syncedLyrics[i].timeMs <= progressMs) activeIdx = i;
        else break;
      }
      const start = Math.max(0, activeIdx - 2);
      leftLines = syncedLyrics.slice(start, activeIdx + 1).map((l, idx, arr) => ({
        text: l.text,
        active: idx === arr.length - 1,
      }));
      rightLines = syncedLyrics.slice(activeIdx + 1, activeIdx + 4).map((l) => ({
        text: l.text,
      }));
    } else if (plainLyrics && plainLyrics.length > 0) {
      leftLines = plainLyrics.slice(0, 3).map((text, idx) => ({ text, active: idx === 0 }));
      rightLines = plainLyrics.slice(3, 6).map((text) => ({ text }));
    }
  }

  const hotspotMeta: Record<
    Exclude<ActivePanel, null>,
    { label: string; subtitle: string; detail: string }
  > = {
    profile: {
      label: bioConfig.name,
      subtitle: bioConfig.tagline,
      detail: bioConfig.bio.trim(),
    },
    music: {
      label: "Müzik",
      subtitle: music?.isPlaying && music.title ? music.title : "Spotify",
      detail:
        music?.isPlaying && music.artist
          ? `${music.artist} • Şu an çalıyor`
          : "Dinlediğim parça ve canlı sözler için tıkla.",
    },
    projects: {
      label: "Projeler",
      subtitle: "Mekatronik & Yazılım",
      detail: "Geliştirdiğim donanım ve web projelerini incele.",
    },
    github: {
      label: "GitHub",
      subtitle: `@${bioConfig.githubUsername}`,
      detail: "Açık kaynak depoları ve katkı grafiği.",
    },
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between p-6 sm:p-8 select-none bg-[#070507] text-rose-50">
      {/* Fullscreen Interactive 3D WebGL Lily */}
      <WebGLCanvas paused={paused} hotspotRefs={hotspotRefs} />

      {/* Left & Right Lyrics around the flower when music is playing */}
      {music?.isPlaying && (
        <>
          <div className="hidden md:flex fixed left-8 top-1/2 -translate-y-1/2 z-10 w-60 flex-col gap-2.5 pl-4 border-l border-rose-400/25 pointer-events-none">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-rose-300/80 mb-0.5">
              <Music2 className="w-3.5 h-3.5 text-rose-400/80 shrink-0" />
              <span className="truncate">{music.title}</span>
            </div>
            {leftLines.length > 0 ? (
              leftLines.map((line, i) => (
                <p
                  key={i}
                  className={`text-sm leading-relaxed transition-all duration-300 ${
                    line.active ? "text-rose-100 font-medium" : "text-rose-300/45"
                  }`}
                >
                  {line.text}
                </p>
              ))
            ) : (
              <p className="text-xs text-rose-300/50 italic">Şu an çalıyor</p>
            )}
          </div>

          <div className="hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 z-10 w-60 flex-col gap-2.5 pr-4 border-r border-rose-400/25 text-right pointer-events-none">
            <div className="text-[11px] font-mono text-rose-300/70 mb-0.5 truncate">
              {music.artist}
            </div>
            {rightLines.map((line, i) => (
              <p key={i} className="text-sm leading-relaxed text-rose-300/45">
                {line.text}
              </p>
            ))}
          </div>
        </>
      )}

      {/* Flower Hotspots Layer */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        {FLOWER_HOTSPOTS.map((spot) => {
          const id = spot.id as Exclude<ActivePanel, null>;
          const meta = hotspotMeta[id];
          const isHovered = hoveredId === id;

          return (
            <div
              key={id}
              ref={(el) => {
                hotspotRefs.current[id] = el;
              }}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
              onMouseEnter={() => setHoveredId(id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === id ? null : prev))}
            >
              <button
                type="button"
                onClick={() => setActivePanel(id)}
                aria-label={meta.label}
                className="group relative flex items-center gap-2 focus:outline-none"
              >
                <span
                  className={`w-3 h-3 rounded-full border transition-all duration-200 ${isHovered
                      ? "bg-rose-200 border-rose-200 scale-125"
                      : "bg-[#070507]/60 border-rose-200/45 hover:border-rose-200/80"
                    }`}
                />
                <span
                  className={`text-[11px] font-medium tracking-tight px-2 py-0.5 rounded bg-[#100b0d]/80 border border-rose-200/[0.10] backdrop-blur-sm transition-opacity duration-200 ${isHovered ? "opacity-100 text-rose-100" : "opacity-80 text-rose-200/80"
                    }`}
                >
                  {meta.label}
                </span>
              </button>

              {/* Hover Data Card */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 top-7 w-60 p-3.5 rounded-xl bg-[#100b0d]/95 border border-rose-200/[0.12] backdrop-blur-md shadow-xl pointer-events-none z-30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-rose-100">{meta.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-rose-300/70" />
                    </div>
                    <p className="text-[11px] text-rose-300/70 mt-0.5 truncate">{meta.subtitle}</p>
                    <p className="text-[11px] text-rose-100/80 mt-2 leading-relaxed line-clamp-2">
                      {meta.detail}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Quiet Top Chrome */}
      <header className="relative z-20 flex items-center justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto">
          <p className="text-sm font-semibold tracking-tight text-rose-50">{bioConfig.name}</p>
          <p className="text-xs text-rose-200/50 font-mono mt-0.5">
            {bioConfig.location} • {time || "00:00:00"}
          </p>
        </div>

        <div className="flex items-center gap-3 pointer-events-auto">
          <button
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Başlat (Space)" : "Duraklat (Space)"}
            className="p-2 rounded-lg bg-[#100b0d]/85 border border-rose-200/[0.10] text-rose-200/70 hover:text-rose-100 transition-colors"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setMessageOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-rose-100 text-zinc-950 text-xs font-medium hover:bg-white transition-colors"
          >
            İletişim
          </button>
        </div>
      </header>

      {/* Detail Modal */}
      <AnimatePresence>
        {activePanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setActivePanel(null)}
            className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 4 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl bg-[#100b0d]/95 border border-rose-200/[0.12] p-5 sm:p-6 shadow-2xl"
            >
              <button
                onClick={() => setActivePanel(null)}
                aria-label="Paneli Kapat"
                className="absolute top-4 right-4 p-2 rounded-lg bg-rose-200/[0.06] hover:bg-rose-200/[0.12] text-rose-200/70 hover:text-rose-100 transition-colors z-10"
              >
                <X className="w-4 h-4" />
              </button>

              {activePanel === "profile" && (
                <ProfileCard onOpenMessage={() => setMessageOpen(true)} />
              )}
              {activePanel === "projects" && <ProjectsSection />}
              {activePanel === "github" && <GitHubSection />}
              {activePanel === "music" && <MusicSection />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Modal */}
      <MessageDrawer isOpen={isMessageOpen} onClose={() => setMessageOpen(false)} />
    </div>
  );
}
