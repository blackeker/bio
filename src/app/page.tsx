"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  WebGLCanvas,
  FLOWER_HOTSPOTS,
  SCENE_OBJECT_NAMES,
  SCENE_OBJECT_COUNT,
  SCENE_OBJECT_HINTS,
  FlowerTheme,
} from "@/components/WebGLCanvas";
import {
  FLOWER_THEMES,
  THEME_BY_ID,
  SPECIES_DEFAULT_PALETTE,
} from "@/lib/flowerTheme";
import { SpotifyTrackData } from "@/components/MusicSection";
import { MessageDrawer } from "@/components/MessageDrawer";
import { CommandPalette } from "@/components/CommandPalette";
import { SectionsSheet } from "@/components/SectionsSheet";
import { AmbientSoundToggle } from "@/components/AmbientSoundToggle";
import { ambientSound } from "@/lib/ambientSound";
import { sounds } from "@/lib/soundManager";
import CursorTrail from "@/components/CursorTrail";
import {
  Pause,
  Play,
  ArrowUpRight,
  Music2,
  Flower2,
  Gem,
  Orbit,
  Sparkles,
  Terminal,
  Copy,
  Check,
  Star,
  RotateCcw,
  X,
  CloudRain,
  LayoutGrid,
} from "lucide-react";
import { bioConfig } from "@/config/bio";

type HotspotId = "profile" | "music" | "projects" | "github";

const HOTSPOT_ORDER: HotspotId[] = ["profile", "music", "projects", "github"];

interface ParsedLine {
  timeMs: number;
  text: string;
}

interface DiscordSummary {
  status: "online" | "idle" | "dnd" | "offline";
  avatarUrl?: string;
  customStatus?: string | null;
  activityName?: string | null;
  activityDetails?: string | null;
}

interface GitHubRepoItem {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
}

interface GitHubSummary {
  username: string;
  publicRepos: number;
  followers: number;
  repos: GitHubRepoItem[];
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  "C++": "#f34b7d",
  C: "#8b949e",
  HTML: "#e34c26",
  CSS: "#663399",
};

function ObjectGlyph({ index, className }: { index: number; className?: string }) {
  if (index === 4) return <Gem className={className} />;
  if (index === 5) return <Orbit className={className} />;
  if (index === 6) return <Sparkles className={className} />;
  return <Flower2 className={className} />;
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

function formatMs(ms?: number): string {
  if (!ms || ms < 0) return "0:00";
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function HomePage() {
  const [isMessageOpen, setMessageOpen] = useState(false);
  const [isPaletteOpen, setPaletteOpen] = useState(false);
  const [isSectionsOpen, setSectionsOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<HotspotId | null>(null);
  const [pinnedId, setPinnedId] = useState<HotspotId | null>(null);
  const [paused, setPaused] = useState(false);

  // Start null on SSR so client mount picks initial species & matching palette cleanly
  const [species, setSpecies] = useState<number | null>(null);
  const [paletteIndex, setPaletteIndex] = useState<number>(3);
  const [theme, setTheme] = useState<FlowerTheme>("rose");
  const [resetViewSignal, setResetViewSignal] = useState(0);

  const [sparkles, setSparkles] = useState<{ id: number; x: number; y: number }[]>([]);
  const [time, setTime] = useState<string>("");
  const [copiedSocial, setCopiedSocial] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const hotspotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const didDragRef = useRef(false);

  // Live Spotify & Lyrics state
  const [music, setMusic] = useState<SpotifyTrackData | null>(null);
  const [progressMs, setProgressMs] = useState(0);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string[] | null>(null);
  const lastTrackKey = useRef<string>("");

  // Live Discord & GitHub summaries
  const [discord, setDiscord] = useState<DiscordSummary | null>(null);
  const [github, setGithub] = useState<GitHubSummary | null>(null);

  useEffect(() => {
    const initialSpecies = Math.floor(Math.random() * SCENE_OBJECT_COUNT);
    const initialPalette = SPECIES_DEFAULT_PALETTE[initialSpecies];
    setSpecies(initialSpecies);
    setPaletteIndex(initialPalette);
    setTheme(FLOWER_THEMES[initialPalette].id);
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

  // Live Discord summary polling
  const fetchDiscord = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await fetch("/api/discord", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.success) return;

      const nonSpotifyAct = Array.isArray(data.activities)
        ? data.activities.find(
            (a: { type?: number; name?: string }) =>
              a.type !== 4 && a.name?.toLowerCase() !== "spotify"
          )
        : data.activity && data.activity.name?.toLowerCase() !== "spotify"
        ? data.activity
        : null;

      setDiscord({
        status: data.status || "offline",
        avatarUrl: data.avatarUrl || bioConfig.avatar,
        customStatus: data.customStatus || null,
        activityName: nonSpotifyAct?.name || null,
        activityDetails: nonSpotifyAct?.details || nonSpotifyAct?.state || null,
      });
    } catch {}
  }, []);

  useEffect(() => {
    fetchDiscord();
    const id = setInterval(fetchDiscord, 45000);
    return () => clearInterval(id);
  }, [fetchDiscord]);

  // Live GitHub summary
  useEffect(() => {
    let active = true;
    fetch("/api/github")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setGithub({
          username: data.username || bioConfig.githubUsername,
          publicRepos: data.publicRepos ?? 0,
          followers: data.followers ?? 0,
          repos: Array.isArray(data.repos) ? data.repos : [],
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Live Spotify polling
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
      setProgressMs((p) =>
        music.durationMs ? Math.min(music.durationMs, p + 500) : p + 500
      );
    }, 500);
    return () => clearInterval(id);
  }, [music?.isPlaying, music?.durationMs]);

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

  const cycleSpecies = useCallback(() => {
    sounds.playClick();
    setSpecies((prev) => {
      const next = prev === null ? 0 : (prev + 1) % SCENE_OBJECT_COUNT;
      const defaultPal = SPECIES_DEFAULT_PALETTE[next];
      setPaletteIndex(defaultPal);
      setTheme(FLOWER_THEMES[defaultPal].id);
      return next;
    });
  }, []);

  const cyclePalette = useCallback(() => {
    sounds.playClick();
    setPaletteIndex((prev) => {
      const next = (prev + 1) % FLOWER_THEMES.length;
      setTheme(FLOWER_THEMES[next].id);
      return next;
    });
  }, []);

  const selectPalette = useCallback((idx: number) => {
    sounds.playClick();
    setPaletteIndex(idx);
    setTheme(FLOWER_THEMES[idx].id);
  }, []);

  const resetCamera = useCallback(() => {
    setResetViewSignal((s) => s + 1);
  }, []);

  // Global keyboard shortcuts (Space, Escape, R, 1-4)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isMessageOpen || isPaletteOpen || isSectionsOpen) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;

      if (e.key === " ") {
        if (target?.closest("button, a")) return;
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") {
        setPinnedId(null);
      } else if (e.key.toLowerCase() === "b" && !e.ctrlKey && !e.metaKey) {
        setSectionsOpen(true);
      } else if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey) {
        resetCamera();
      } else if (["1", "2", "3", "4"].includes(e.key) && !e.ctrlKey && !e.metaKey) {
        const idx = Number(e.key) - 1;
        const targetSpot = HOTSPOT_ORDER[idx];
        if (targetSpot) {
          setPinnedId((prev) => (prev === targetSpot ? null : targetSpot));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMessageOpen, isPaletteOpen, isSectionsOpen, resetCamera]);

  // Compute synced lyrics lines
  let leftLines: { text: string; active?: boolean }[] = [];
  let rightLines: { text: string }[] = [];
  let activeLyricText = "";

  if (music?.isPlaying) {
    if (syncedLyrics && syncedLyrics.length > 0) {
      let activeIdx = 0;
      for (let i = 0; i < syncedLyrics.length; i++) {
        if (syncedLyrics[i].timeMs <= progressMs) activeIdx = i;
        else break;
      }
      activeLyricText = syncedLyrics[activeIdx]?.text || "";
      const start = Math.max(0, activeIdx - 2);
      leftLines = syncedLyrics.slice(start, activeIdx + 1).map((l, idx, arr) => ({
        text: l.text,
        active: idx === arr.length - 1,
      }));
      rightLines = syncedLyrics.slice(activeIdx + 1, activeIdx + 4).map((l) => ({
        text: l.text,
      }));
    } else if (plainLyrics && plainLyrics.length > 0) {
      activeLyricText = plainLyrics[0] || "";
      leftLines = plainLyrics.slice(0, 3).map((text, idx) => ({ text, active: idx === 0 }));
      rightLines = plainLyrics.slice(3, 6).map((text) => ({ text }));
    }
  }

  // Compute GitHub language breakdown
  const languageBreakdown = useMemo(() => {
    if (!github?.repos?.length) return [];
    const counts: Record<string, number> = {};
    let total = 0;
    for (const r of github.repos) {
      const lang = r.language || "TypeScript";
      counts[lang] = (counts[lang] || 0) + 1;
      total++;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        pct: Math.round((count / total) * 100),
        color: LANG_COLORS[name] || "#a1a1aa",
      }));
  }, [github]);

  const activeTheme = THEME_BY_ID[theme];

  const copySocialValue = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedSocial(key);
      setTimeout(() => setCopiedSocial(null), 1800);
    } catch {}
  };

  const statusMeta = useMemo(() => {
    const st = discord?.status;
    if (st === "online") return { dot: "bg-emerald-400", label: "Çevrimiçi" };
    if (st === "idle") return { dot: "bg-amber-400", label: "Boşta" };
    if (st === "dnd") return { dot: "bg-rose-400", label: "Meşgul" };
    if (st === "offline") return { dot: "bg-zinc-500", label: "Çevrimdışı" };
    return {
      dot: bioConfig.status.available ? "bg-emerald-400" : "bg-zinc-500",
      label: bioConfig.status.available ? "Aktif" : "Çevrimdışı",
    };
  }, [discord?.status]);

  const labels: Record<HotspotId, string> = {
    profile: bioConfig.name,
    music: "Müzik",
    projects: "Projeler",
    github: "GitHub",
  };

  const renderHotspotContent = (id: HotspotId) => {
    switch (id) {
      case "profile":
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-white/[0.06] border border-white/[0.1] shrink-0 flex items-center justify-center">
                  {!avatarError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={discord?.avatarUrl || bioConfig.avatar}
                      alt={bioConfig.name}
                      onError={() => setAvatarError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-semibold text-zinc-200">
                      {bioConfig.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-100 truncate">{bioConfig.name}</p>
                  <p className="text-[11px] text-zinc-400 truncate">{bioConfig.tagline}</p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[10px] text-zinc-300 shrink-0">
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                <span>{statusMeta.label}</span>
              </span>
            </div>

            {(discord?.activityName || discord?.customStatus) && (
              <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[11px] text-zinc-300 truncate">
                {discord.activityName ? (
                  <span>
                    <span className="text-zinc-500">Şu an: </span>
                    <span className="font-medium text-zinc-200">{discord.activityName}</span>
                    {discord.activityDetails ? ` — ${discord.activityDetails}` : ""}
                  </span>
                ) : (
                  <span className="text-zinc-400">{discord.customStatus}</span>
                )}
              </div>
            )}

            <p className="text-[11px] text-zinc-300 leading-relaxed">{bioConfig.bio.trim()}</p>

            <div className="flex flex-wrap gap-1">
              {bioConfig.skills.map((skill) => (
                <span
                  key={skill}
                  className="px-1.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[10px] text-zinc-300"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="pt-2 border-t border-white/[0.07] flex flex-wrap items-center gap-1.5">
              {bioConfig.socials.map((soc) => {
                const isCopied = copiedSocial === soc.name;
                if (soc.copyable && soc.copyValue) {
                  return (
                    <button
                      key={soc.name}
                      type="button"
                      onClick={() => copySocialValue(soc.copyValue!, soc.name)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[10px] text-zinc-300 hover:text-zinc-100 transition-colors"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-2.5 h-2.5 text-zinc-400" />
                      )}
                      <span>{isCopied ? "Kopyalandı" : soc.name}</span>
                    </button>
                  );
                }
                return (
                  <a
                    key={soc.name}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[10px] text-zinc-300 hover:text-zinc-100 transition-colors"
                  >
                    <span>{soc.name}</span>
                    <ArrowUpRight className="w-2.5 h-2.5 text-zinc-400" />
                  </a>
                );
              })}
            </div>
          </div>
        );

      case "music": {
        const progressPct =
          music?.isPlaying && music.durationMs
            ? Math.min(100, Math.max(0, (progressMs / music.durationMs) * 100))
            : 0;

        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-100">Canlı müzik</span>
              <Music2 className={`w-3.5 h-3.5 ${activeTheme.accentText}`} />
            </div>

            {music?.isPlaying && music.title ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  {music.albumImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={music.albumImageUrl}
                      alt={music.album || music.title}
                      className="w-10 h-10 rounded-lg object-cover border border-white/[0.08] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-zinc-100 font-medium truncate">{music.title}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{music.artist}</p>
                  </div>
                </div>

                {music.durationMs ? (
                  <div className="space-y-1">
                    <div className="w-full h-1 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className={`h-full rounded-full ${activeTheme.barFill} transition-[width] duration-500`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-zinc-500">
                      <span>{formatMs(progressMs)}</span>
                      <span>{formatMs(music.durationMs)}</span>
                    </div>
                  </div>
                ) : null}

                {activeLyricText && (
                  <p className="text-[11px] text-zinc-300 border-l-2 pl-2 border-white/20 line-clamp-2">
                    {activeLyricText}
                  </p>
                )}

                {music.songUrl && (
                  <a
                    href={music.songUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 text-[11px] ${activeTheme.accentText} hover:text-white transition-colors`}
                  >
                    <span>Spotify üzerinde aç</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Şu an Spotify üzerinde çalan parça yok. Dilersen sahne için yağmur ambiyansını açabilirsin.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    ambientSound.toggle();
                    window.dispatchEvent(new Event("ambient-sound-sync"));
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-zinc-200 transition-colors"
                >
                  <CloudRain className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Yağmur ambiyansı değiştir</span>
                </button>
              </div>
            )}
          </div>
        );
      }

      case "projects":
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-zinc-100">Öne çıkan projeler</p>
              <a
                href={`https://github.com/${bioConfig.githubUsername}?tab=repositories`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-0.5 text-[11px] ${activeTheme.accentText} hover:text-white transition-colors`}
              >
                <span>Tümü</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>

            {github?.repos && github.repos.length > 0 ? (
              <div className="space-y-1.5">
                {github.repos.slice(0, 3).map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-medium text-zinc-100 truncate">
                        {repo.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono tabular-nums text-zinc-400">
                        {repo.stargazers_count > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-zinc-300">
                            <Star className="w-2.5 h-2.5" />
                            {repo.stargazers_count}
                          </span>
                        )}
                        {repo.language && (
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: LANG_COLORS[repo.language] || "#a1a1aa" }}
                            />
                            {repo.language}
                          </span>
                        )}
                      </div>
                    </div>
                    {repo.description && (
                      <p className="text-[10px] text-zinc-400 line-clamp-1 mt-0.5">
                        {repo.description}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Mekatronik sistemler, gömülü yazılım ve modern web arayüzleri.
              </p>
            )}
          </div>
        );

      case "github":
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-zinc-100">GitHub</p>
                <p className="text-[11px] font-mono text-zinc-400">
                  @{github?.username || bioConfig.githubUsername}
                </p>
              </div>
              <a
                href={`https://github.com/${bioConfig.githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 text-[11px] ${activeTheme.accentText} hover:text-white transition-colors`}
              >
                <span>Profili aç</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>

            {github && (
              <div className="grid grid-cols-2 gap-2">
                <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <p className="text-[10px] text-zinc-500">Açık depo</p>
                  <p className="text-xs font-mono font-medium tabular-nums text-zinc-100 mt-0.5">
                    {github.publicRepos}
                  </p>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  <p className="text-[10px] text-zinc-500">Takipçi</p>
                  <p className="text-xs font-mono font-medium tabular-nums text-zinc-100 mt-0.5">
                    {github.followers}
                  </p>
                </div>
              </div>
            )}

            {languageBreakdown.length > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-white/[0.06]">
                  {languageBreakdown.map((l) => (
                    <div
                      key={l.name}
                      style={{ width: `${l.pct}%`, backgroundColor: l.color }}
                      className="h-full"
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {languageBreakdown.map((l) => (
                    <span
                      key={l.name}
                      className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-zinc-400"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: l.color }}
                      />
                      <span className="text-zinc-300">{l.name}</span>
                      <span>{l.pct}%</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if ((e.target as HTMLElement).closest("button, a, input, textarea, [data-ui-panel]")) return;

    if (pinnedId) {
      setPinnedId(null);
    }

    const id = Date.now() + Math.random();
    setSparkles((prev) => [...prev.slice(-12), { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 1100);
  };

  return (
    <main
      onClick={handleCanvasClick}
      className="relative h-dvh w-full overflow-hidden flex flex-col justify-between p-5 sm:p-8 select-none bg-[#070709] text-zinc-100 cursor-grab active:cursor-grabbing"
    >
      {/* Fullscreen Interactive 3D WebGL Flower */}
      {species !== null && (
        <>
          <CursorTrail accentColor={activeTheme.swatch} />
          <WebGLCanvas
            paused={paused}
            bpm={music?.isPlaying ? music.bpm : 0}
            speciesIndex={species}
            paletteIndex={paletteIndex}
            focusedHotspotId={pinnedId || hoveredId}
            resetViewSignal={resetViewSignal}
            didDragRef={didDragRef}
            onThemeChange={setTheme}
            hotspotRefs={hotspotRefs}
          />
        </>
      )}

      {/* Subtle Light-Dust Click Sparkles */}
      <AnimatePresence>
        {sparkles.map((s) => (
          <motion.span
            key={s.id}
            initial={{ opacity: 0.85, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0, ease: "easeOut" }}
            style={{ left: s.x, top: s.y }}
            className={`fixed w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none z-10 ${activeTheme.dot} blur-[1px]`}
          />
        ))}
      </AnimatePresence>

      {/* Desktop Left & Right Editorial Lyrics when Spotify is playing */}
      {music?.isPlaying && (
        <>
          <div
            className={`hidden md:flex fixed left-8 top-1/2 -translate-y-1/2 z-10 w-60 flex-col gap-2.5 pl-4 border-l ${activeTheme.borderAccent} pointer-events-none`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 mb-0.5">
              <Music2 className={`w-3.5 h-3.5 ${activeTheme.accentText} shrink-0`} />
              <span className="truncate">{music.title}</span>
            </div>
            {leftLines.length > 0 ? (
              leftLines.map((line, i) => (
                <p
                  key={i}
                  className={`text-sm leading-relaxed transition-colors duration-300 ${
                    line.active ? "text-zinc-100 font-medium" : "text-zinc-500"
                  }`}
                >
                  {line.text}
                </p>
              ))
            ) : (
              <p className="text-xs text-zinc-500">Şu an çalıyor</p>
            )}
          </div>

          <div
            className={`hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 z-10 w-60 flex-col gap-2.5 pr-4 border-r ${activeTheme.borderAccent} text-right pointer-events-none`}
          >
            <div className="text-[11px] font-mono text-zinc-400 mb-0.5 truncate">
              {music.artist}
            </div>
            {rightLines.map((line, i) => (
              <p key={i} className="text-sm leading-relaxed text-zinc-500">
                {line.text}
              </p>
            ))}
          </div>
        </>
      )}

      {/* 3D Projected Flower Hotspots Layer */}
      <div className="fixed inset-0 z-10 pointer-events-none">
        {FLOWER_HOTSPOTS.map((spot) => {
          const id = spot.id as HotspotId;
          const idx = HOTSPOT_ORDER.indexOf(id) + 1;
          const isOpen = hoveredId === id || pinnedId === id;
          const isPinned = pinnedId === id;

          return (
            <div
              key={id}
              ref={(el) => {
                hotspotRefs.current[id] = el;
              }}
              className="absolute top-0 left-0 pointer-events-auto cursor-default"
              onMouseEnter={() => setHoveredId(id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === id ? null : prev))}
            >
              <button
                type="button"
                onClick={() => setPinnedId((prev) => (prev === id ? null : id))}
                aria-label={labels[id]}
                aria-expanded={isOpen}
                className="group relative flex items-center gap-1.5 px-1.5 py-1 -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full border transition-[transform,background-color,border-color] duration-200 ${
                    isOpen
                      ? `${activeTheme.dot} border-white scale-125`
                      : "bg-[#09090b]/85 border-white/65 group-hover:border-white group-hover:scale-110"
                  }`}
                />
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#0b0b0e]/85 border backdrop-blur-md transition-colors duration-200 ${
                    isPinned
                      ? `${activeTheme.borderAccent} text-zinc-100`
                      : isOpen
                      ? "border-white/25 text-zinc-100"
                      : "border-white/[0.12] text-zinc-300 group-hover:text-zinc-100 group-hover:border-white/20"
                  }`}
                >
                  <span>{labels[id]}</span>
                  {id === "music" && music?.isPlaying && (
                    <span className={`w-1.5 h-1.5 rounded-full ${activeTheme.dot}`} />
                  )}
                  <kbd className="hidden sm:inline text-[9px] font-mono text-zinc-500">
                    {idx}
                  </kbd>
                </span>
              </button>

              {/* Desktop Viewport-Aware Popover Card */}
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    data-ui-panel
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 2 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="hotspot-popover hidden sm:block absolute w-72 p-3.5 rounded-xl bg-[#0b0b0e]/94 border border-white/[0.09] backdrop-blur-md shadow-2xl z-30"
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
      <header className="relative z-20 flex items-center justify-between gap-3 pointer-events-none cursor-default">
        <div className="pointer-events-auto" data-ui-panel>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              {bioConfig.name}
            </h1>
            <span
              title={`Durum: ${statusMeta.label}`}
              className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[10px] text-zinc-300"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
              <span className="hidden xs:inline sm:inline">{statusMeta.label}</span>
            </span>
          </div>
          <p className="text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
            {bioConfig.location} • {time || "00:00:00"}
          </p>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto" data-ui-panel>
          {/* Palette Swatches */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#0d0d10]/88 border border-white/[0.08]"
            role="group"
            aria-label="Renk paleti seçici"
          >
            {FLOWER_THEMES.map((t, idx) => {
              const selected = paletteIndex === idx;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectPalette(idx)}
                  title={`Palet: ${t.label}`}
                  aria-label={t.label}
                  aria-pressed={selected}
                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-transform ${
                    selected ? "ring-1 ring-white ring-offset-1 ring-offset-[#0d0d10] scale-110" : "opacity-65 hover:opacity-100"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: t.swatch }}
                  />
                </button>
              );
            })}
          </div>

          {/* Scene Object Cycler */}
          <button
            type="button"
            onClick={cycleSpecies}
            title={
              species !== null && SCENE_OBJECT_HINTS[species]
                ? `${SCENE_OBJECT_NAMES[species]} — ${SCENE_OBJECT_HINTS[species]}`
                : "Sahne nesnesini değiştir"
            }
            aria-label="Sahne nesnesini değiştir"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d0d10]/88 hover:bg-white/[0.06] border border-white/[0.08] text-xs text-zinc-200 hover:text-white transition-colors"
          >
            <ObjectGlyph
              index={species ?? 0}
              className={`w-3.5 h-3.5 ${activeTheme.accentText}`}
            />
            <span className="hidden sm:inline">
              {species !== null ? SCENE_OBJECT_NAMES[species] : "Nesne"}
            </span>
          </button>

          {/* Mobile Single-Tap Palette Cycler */}
          <button
            type="button"
            onClick={cyclePalette}
            title={`Palet: ${activeTheme.label}`}
            aria-label="Renk paletini değiştir"
            className="sm:hidden p-2 rounded-lg bg-[#0d0d10]/88 border border-white/[0.08] flex items-center justify-center"
          >
            <span
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: activeTheme.swatch }}
            />
          </button>

          {/* Pause / Play */}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Başlat (Space)" : "Duraklat (Space)"}
            aria-label={paused ? "Animasyonu başlat" : "Animasyonu duraklat"}
            className="p-2 rounded-lg bg-[#0d0d10]/88 hover:bg-white/[0.06] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          {/* Contact CTA */}
          <button
            type="button"
            onClick={() => setSectionsOpen(true)}
            title="Tüm bölümler (B)"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d0d10]/88 hover:bg-white/[0.06] border border-white/[0.08] text-xs text-zinc-200 hover:text-white transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Bölümler</span>
          </button>

          <button
            type="button"
            onClick={() => setMessageOpen(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTheme.btnPrimary}`}
          >
            İletişim
          </button>
        </div>
      </header>

      {/* Floating Compact Player (Visible when music is playing and no detail is pinned) */}
      {music?.isPlaying && !pinnedId && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          onClick={() => setPinnedId("music")}
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-40 cursor-pointer group px-3 py-2 rounded-2xl bg-[#0b0b0e]/80 border ${activeTheme.borderAccent} backdrop-blur-xl shadow-2xl flex items-center gap-3 transition-all duration-300 hover:bg-[#0b0b0e]/95 hover:scale-105`}
        >
          {music.albumImageUrl && (
            <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-white/10 shrink-0">
              <img src={music.albumImageUrl} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className={`absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity`}>
                <Music2 className={`w-4 h-4 ${activeTheme.accentText}`} />
              </div>
            </div>
          )}
          <div className="min-w-0 max-w-[180px] sm:max-w-[260px]">
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-medium text-zinc-100 truncate leading-none">{music.title}</p>
              <span className={`w-1 h-1 rounded-full ${activeTheme.dot} animate-pulse`} />
            </div>
            <p className="text-[10px] text-zinc-400 truncate leading-none mt-1">{music.artist}</p>
          </div>
          <div className="pl-2 border-l border-white/10">
            <span className={`text-[10px] font-mono text-zinc-500 group-hover:text-zinc-300 transition-colors`}>
              {formatMs(progressMs)}
            </span>
          </div>
        </motion.div>
      )}

      {/* Mobile Bottom Docked Hotspot Sheet */}
      <div className="sm:hidden fixed inset-x-4 bottom-16 z-30 pointer-events-none flex flex-col gap-2">
        <AnimatePresence>
          {pinnedId && (
            <motion.div
              data-ui-panel
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="pointer-events-auto relative p-4 rounded-2xl bg-[#0b0b0e]/95 border border-white/[0.1] backdrop-blur-md shadow-2xl cursor-default"
            >
              <button
                type="button"
                onClick={() => setPinnedId(null)}
                aria-label="Kartı kapat"
                className="absolute top-3 right-3 p-1 rounded-lg bg-white/[0.04] text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="pr-6">{renderHotspotContent(pinnedId)}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quiet Bottom Instrument HUD */}
      <footer className="relative z-20 flex items-center justify-between gap-2 pointer-events-none cursor-default">
        {/* Mobile Quick Hotspot Switcher */}
        <div
          data-ui-panel
          className="flex sm:hidden items-center gap-1 p-1 rounded-xl bg-[#0d0d10]/90 border border-white/[0.08] backdrop-blur-md pointer-events-auto overflow-x-auto"
        >
          {HOTSPOT_ORDER.map((id) => {
            const active = pinnedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPinnedId((prev) => (prev === id ? null : id))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? `${activeTheme.badgeBg} border`
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {id === "profile" ? "Profil" : labels[id]}
              </button>
            );
          })}
        </div>

        {/* Desktop Subtle Camera & Shortcut Hints */}
        <div
          data-ui-panel
          className="hidden sm:flex items-center gap-3 text-[11px] text-zinc-500 pointer-events-auto"
        >
          <span>Sürükle: Döndür</span>
          <span>•</span>
          <span>Tekerlek: Yakınlaştır</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] font-mono text-[10px] text-zinc-400">
              1–4
            </kbd>
            <span>Bölümler</span>
          </span>
          <button
            type="button"
            onClick={resetCamera}
            title="Kamera açısını sıfırla (R)"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 transition-colors ml-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Sıfırla</span>
          </button>
        </div>

        {/* Right HUD Utilities: Ambient Rain + Command Palette */}
        <div className="flex items-center gap-2 pointer-events-auto" data-ui-panel>
          <AmbientSoundToggle theme={theme} />

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="Komut paleti (Ctrl+K / ⌘K)"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d0d10]/88 hover:bg-white/[0.06] border border-white/[0.08] text-xs text-zinc-300 hover:text-white transition-colors"
          >
            <Terminal className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Komutlar</span>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/[0.05] border border-white/[0.07] text-zinc-400">
              ⌘K
            </kbd>
          </button>
        </div>
      </footer>

      {/* Theme-Aware Contact Modal */}
      <MessageDrawer
        isOpen={isMessageOpen}
        onClose={() => setMessageOpen(false)}
        theme={theme}
      />

      {/* Full Sections Sheet */}
      <SectionsSheet
        isOpen={isSectionsOpen}
        onClose={() => setSectionsOpen(false)}
        theme={theme}
        github={github}
        discord={discord}
        music={music}
        objectName={species !== null ? SCENE_OBJECT_NAMES[species] : "Zambak"}
        paletteLabel={activeTheme.label}
        onOpenMessage={() => setMessageOpen(true)}
      />

      {/* Integrated Command Palette */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onOpenChange={setPaletteOpen}
        onOpenMessage={() => setMessageOpen(true)}
        theme={theme}
        speciesName={species !== null ? SCENE_OBJECT_NAMES[species] : "Zambak"}
        paletteLabel={activeTheme.label}
        paused={paused}
        onCycleSpecies={cycleSpecies}
        onCyclePalette={cyclePalette}
        onTogglePause={() => setPaused((p) => !p)}
        onResetCamera={resetCamera}
        onOpenSections={() => setSectionsOpen(true)}
        onSelectHotspot={(id) => setPinnedId(id)}
      />
    </main>
  );
}
