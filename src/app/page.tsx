"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  WebGLCanvas,
  FLOWER_HOTSPOTS,
  FLOWER_SPECIES_NAMES,
  FlowerTheme,
} from "@/components/WebGLCanvas";
import { SpotifyTrackData } from "@/components/MusicSection";
import { MessageDrawer } from "@/components/MessageDrawer";
import { Pause, Play, ArrowUpRight, Music2, Flower2 } from "lucide-react";
import { bioConfig } from "@/config/bio";

type HotspotId = "profile" | "projects" | "github" | "music";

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
  const [hoveredId, setHoveredId] = useState<HotspotId | null>(null);
  const [pinnedId, setPinnedId] = useState<HotspotId | null>(null);
  const [paused, setPaused] = useState(false);
  // Start with null so the server and the client's first render match (no hydration
  // mismatch from Math.random()); the species is picked right after mount.
  const [species, setSpecies] = useState<number | null>(null);
  const [theme, setTheme] = useState<FlowerTheme>("rose");
  const [sparkles, setSparkles] = useState<{ id: number; x: number; y: number }[]>([]);
  const [time, setTime] = useState<string>("");
  const hotspotRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Live Spotify & Lyrics state
  const [music, setMusic] = useState<SpotifyTrackData | null>(null);
  const [progressMs, setProgressMs] = useState(0);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string[] | null>(null);
  const lastTrackKey = useRef<string>("");

  useEffect(() => {
    setSpecies(Math.floor(Math.random() * 4));
  }, []);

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

  useEffect(() => {
    if (!music?.isPlaying) return;
    const id = setInterval(() => {
      setProgressMs((p) => p + 500);
    }, 500);
    return () => clearInterval(id);
  }, [music?.isPlaying]);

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
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === " ") {
        // Let focused buttons/links handle their own Space activation.
        if (target?.closest("button, a")) return;
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") {
        setPinnedId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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

  const renderHotspotContent = (id: HotspotId) => {
    switch (id) {
      case "profile":
        return (
          <div className="space-y-2.5">
            <div>
              <p className="text-xs font-semibold text-rose-100">{bioConfig.name}</p>
              <p className="text-[11px] text-rose-300/75">{bioConfig.tagline}</p>
            </div>
            <p className="text-[11px] text-rose-100/80 leading-relaxed">{bioConfig.bio.trim()}</p>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {bioConfig.skills.slice(0, 6).map((skill) => (
                <span
                  key={skill}
                  className="px-1.5 py-0.5 rounded bg-rose-200/[0.08] border border-rose-200/[0.10] text-[10px] text-rose-200/85"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        );
      case "music":
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-rose-100">Müzik</span>
              <Music2 className="w-3.5 h-3.5 text-rose-300/70" />
            </div>
            {music?.isPlaying && music.title ? (
              <>
                <p className="text-[11px] text-rose-100 font-medium truncate">{music.title}</p>
                <p className="text-[11px] text-rose-300/70 truncate">{music.artist}</p>
              </>
            ) : (
              <p className="text-[11px] text-rose-300/60">Şu an çalan parça yok.</p>
            )}
          </div>
        );
      case "projects":
        return (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-rose-100">Projeler</p>
            <p className="text-[11px] text-rose-100/80 leading-relaxed">
              Mekatronik sistemler, gömülü yazılım ve modern web arayüzleri.
            </p>
            <a
              href={`https://github.com/${bioConfig.githubUsername}?tab=repositories`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-rose-200 hover:text-white pt-1"
            >
              <span>Depoları Gör</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
        );
      case "github":
        return (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-rose-100">GitHub</p>
            <p className="text-[11px] text-rose-300/75">@{bioConfig.githubUsername}</p>
            <a
              href={`https://github.com/${bioConfig.githubUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-rose-200 hover:text-white pt-1"
            >
              <span>Profili Aç</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>
        );
    }
  };

  const labels: Record<HotspotId, string> = {
    profile: bioConfig.name,
    music: "Müzik",
    projects: "Projeler",
    github: "GitHub",
  };

  const themeMap: Record<
    FlowerTheme,
    { border: string; text: string; btn: string; dot: string }
  > = {
    blue: {
      border: "border-sky-400/30",
      text: "text-sky-100",
      btn: "bg-sky-100 text-zinc-950 hover:bg-white",
      dot: "bg-sky-300",
    },
    violet: {
      border: "border-violet-400/30",
      text: "text-violet-100",
      btn: "bg-violet-100 text-zinc-950 hover:bg-white",
      dot: "bg-violet-300",
    },
    amber: {
      border: "border-amber-400/30",
      text: "text-amber-100",
      btn: "bg-amber-100 text-zinc-950 hover:bg-white",
      dot: "bg-amber-300",
    },
    rose: {
      border: "border-rose-400/25",
      text: "text-rose-100",
      btn: "bg-rose-100 text-zinc-950 hover:bg-white",
      dot: "bg-rose-300",
    },
  };
  const activeTheme = themeMap[theme];

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    const id = Date.now() + Math.random();
    setSparkles((prev) => [...prev.slice(-12), { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 1200);
  };

  return (
    <main
      onClick={handleCanvasClick}
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between p-6 sm:p-8 select-none bg-[#070507] text-rose-50"
    >
      {/* Fullscreen Interactive 3D WebGL Flower */}
      {species !== null && (
        <WebGLCanvas
          paused={paused}
          bpm={music?.isPlaying ? music.bpm : 0}
          speciesIndex={species}
          onThemeChange={setTheme}
          hotspotRefs={hotspotRefs}
        />
      )}

      {/* Visitor Light-Dust Sparkles */}
      <AnimatePresence>
        {sparkles.map((s) => (
          <motion.span
            key={s.id}
            initial={{ opacity: 0.9, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
            style={{ left: s.x, top: s.y }}
            className={`fixed w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none z-10 ${activeTheme.dot} blur-[1px]`}
          />
        ))}
      </AnimatePresence>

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

      {/* Flower Hotspots Layer (All data lives directly on the flower) */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        {FLOWER_HOTSPOTS.map((spot) => {
          const id = spot.id as HotspotId;
          const isOpen = hoveredId === id || pinnedId === id;

          return (
            <div
              key={id}
              ref={(el) => {
                hotspotRefs.current[id] = el;
              }}
              className="absolute top-0 left-0 pointer-events-auto"
              onMouseEnter={() => setHoveredId(id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === id ? null : prev))}
            >
              <button
                type="button"
                onClick={() => setPinnedId((prev) => (prev === id ? null : id))}
                aria-label={labels[id]}
                className="group relative flex items-center gap-1.5 px-1.5 py-1 -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full border transition-all duration-200 ${
                    isOpen
                      ? "bg-white border-white scale-125"
                      : "bg-black/60 border-white/60 group-hover:border-white group-hover:scale-110"
                  }`}
                />
                <span
                  className={`text-[11px] font-medium tracking-tight px-2 py-0.5 rounded-full bg-black/65 border border-white/15 backdrop-blur-sm transition-opacity duration-200 ${
                    isOpen ? "opacity-100 text-white" : "opacity-75 text-zinc-200 group-hover:opacity-100"
                  }`}
                >
                  {labels[id]}
                </span>
              </button>

              {/* Inline Flower Data */}
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 2 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 top-7 w-64 px-3.5 py-2.5 rounded-xl bg-[#090608]/92 border border-rose-200/15 backdrop-blur-md shadow-2xl z-30"
                  >
                    {renderHotspotContent(id)}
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

        <div className="flex items-center gap-2.5 pointer-events-auto">
          <button
            onClick={() => setSpecies((s) => (s === null ? 0 : (s + 1) % 4))}
            title="Çiçek Türünü Değiştir"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#100b0d]/85 border border-white/10 text-xs text-zinc-200 hover:text-white transition-colors"
          >
            <Flower2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {species !== null ? FLOWER_SPECIES_NAMES[species] : ""}
            </span>
          </button>

          <button
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Başlat (Space)" : "Duraklat (Space)" }
            className="p-2 rounded-lg bg-[#100b0d]/85 border border-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setMessageOpen(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTheme.btn}`}
          >
            İletişim
          </button>
        </div>
      </header>

      {/* Message Modal */}
      <MessageDrawer isOpen={isMessageOpen} onClose={() => setMessageOpen(false)} />
    </main>
  );
}
