"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Music, ExternalLink, Mic2, Music2 } from "lucide-react";
import { extractAccentColor, applyMusicAtmosphere } from "@/lib/palette";
import { useTilt } from "@/hooks/useTilt";

export interface SpotifyTrackData {
  isPlaying: boolean;
  id?: string;
  title?: string;
  artist?: string;
  album?: string;
  albumImageUrl?: string;
  songUrl?: string;
  progressMs?: number;
  durationMs?: number;
  bpm?: number;
}

interface ParsedLine {
  timeMs: number;
  text: string;
}

export const MusicSection: React.FC = () => {
  const cardRef = useTilt<HTMLDivElement>({ maxTilt: 6, scale: 1.01 });
  const [data, setData] = useState<SpotifyTrackData | null>(null);
  const [currentProgress, setCurrentProgress] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Lyrics state
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  const activeLineRef = useRef<HTMLParagraphElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dataRef = useRef<SpotifyTrackData | null>(null);
  dataRef.current = data;

  const fetchNowPlaying = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) {
      return;
    }

    try {
      const res = await fetch("/api/spotify/now-playing", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setData(json);
      if (json.progressMs) {
        setCurrentProgress(json.progressMs);
      }
    } catch {
      setData({ isPlaying: false });
    } finally {
      setLoading(false);
    }
  }, []);

  // Adaptive polling (15s if playing, 30s if offline)
  useEffect(() => {
    fetchNowPlaying();

    let timeoutId: NodeJS.Timeout;

    const scheduleNextPoll = () => {
      const interval = dataRef.current?.isPlaying ? 15000 : 30000;
      timeoutId = setTimeout(async () => {
        await fetchNowPlaying();
        scheduleNextPoll();
      }, interval);
    };

    scheduleNextPoll();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchNowPlaying();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchNowPlaying]);

  // Smooth local ticker (advances progress bar locally every 1s without API calls)
  useEffect(() => {
    if (!data?.isPlaying || !data?.durationMs) return;

    const tick = setInterval(() => {
      setCurrentProgress((prev) => {
        if (prev + 1000 >= (data.durationMs || 0)) {
          return prev;
        }
        return prev + 1000;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [data?.isPlaying, data?.durationMs]);

  // Dynamic Ambient Atmosphere (synchronizes background blobs with album art color)
  useEffect(() => {
    if (data?.isPlaying && data?.albumImageUrl) {
      extractAccentColor(data.albumImageUrl).then((rgb) => {
        applyMusicAtmosphere(rgb);
      });
    } else {
      applyMusicAtmosphere(null);
    }
  }, [data?.isPlaying, data?.albumImageUrl]);

  // Fetch lyrics whenever current track changes
  useEffect(() => {
    if (!data?.isPlaying || !data?.artist || !data?.title) {
      setSyncedLyrics(null);
      setPlainLyrics(null);
      setLyricsError(null);
      return;
    }

    let isMounted = true;
    setLyricsLoading(true);
    setLyricsError(null);

    const fetchLyrics = async () => {
      try {
        const res = await fetch(
          `/api/lyrics?artist=${encodeURIComponent(data.artist || "")}&title=${encodeURIComponent(data.title || "")}`
        );
        if (!res.ok) throw new Error("Şarkı sözleri bulunamadı.");
        const json = await res.json();
        if (!isMounted) return;

        if (json.syncedLyrics) {
          const lines = json.syncedLyrics.split("\n");
          const parsed: ParsedLine[] = [];
          const regex = /^\[(\d{2}):(\d{2}(?:\.\d{1,3})?)\](.*)$/;

          for (const line of lines) {
            const match = regex.exec(line.trim());
            if (match) {
              const minutes = parseInt(match[1], 10);
              const seconds = parseFloat(match[2]);
              const timeMs = (minutes * 60 + seconds) * 1000;
              const text = match[3].trim();
              if (text) parsed.push({ timeMs, text });
            }
          }

          if (parsed.length > 0) {
            setSyncedLyrics(parsed);
          } else if (json.plainLyrics) {
            setPlainLyrics(json.plainLyrics);
          }
        } else if (json.plainLyrics) {
          setPlainLyrics(json.plainLyrics);
        } else {
          setLyricsError("Bu parça için söz veritabanında kayıt yok.");
        }
      } catch (err: any) {
        if (isMounted) setLyricsError(err.message || "Sözler yüklenemedi.");
      } finally {
        if (isMounted) setLyricsLoading(false);
      }
    };

    fetchLyrics();
    return () => {
      isMounted = false;
    };
  }, [data?.isPlaying, data?.artist, data?.title]);

  // Calculate current active line index
  const activeLineIdx = syncedLyrics?.findIndex((line, idx) => {
    const nextLine = syncedLyrics[idx + 1];
    return currentProgress >= line.timeMs && (!nextLine || currentProgress < nextLine.timeMs);
  }) ?? -1;

  // Auto-scroll active lyric line strictly inside the container (NEVER scrolls window/page!)
  useEffect(() => {
    if (activeLineIdx < 0 || !containerRef.current || !activeLineRef.current) return;

    const container = containerRef.current;
    const activeEl = activeLineRef.current;
    const activeRect = activeEl.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const relativeOffset = activeRect.top - containerRect.top + container.scrollTop;

    const targetScrollTop = relativeOffset - container.clientHeight / 2 + activeEl.clientHeight / 2;

    container.scrollTo({
      top: Math.max(0, targetScrollTop),
      behavior: "smooth",
    });
  }, [activeLineIdx]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const progressPercent =
    data?.durationMs && currentProgress
      ? Math.min(100, Math.round((currentProgress / data.durationMs) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Spotify Player Card */}
      <div
        ref={cardRef}
        className="glass-card card-shine p-5 select-none transition-all duration-300"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="#1DB954">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
            </svg>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Şu An Çalıyor
            </span>
          </div>

          {data?.isPlaying && (
            <div className="flex items-end gap-[3px] h-3.5">
              <div className="w-[2.5px] bg-[#1DB954] rounded-full music-bar-0" />
              <div className="w-[2.5px] bg-[#1DB954] rounded-full music-bar-1" />
              <div className="w-[2.5px] bg-[#1DB954] rounded-full music-bar-2" />
              <div className="w-[2.5px] bg-[#1DB954] rounded-full music-bar-3" />
            </div>
          )}
        </div>

        {data?.isPlaying ? (
          <div className="mt-4 flex gap-4 items-center">
            <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden shadow-lg border border-white/10 shrink-0 bg-zinc-900">
              {data.albumImageUrl ? (
                <Image
                  src={data.albumImageUrl}
                  alt={data.title || "Album"}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-500">
                  <Music className="w-6 h-6" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <a
                href={data.songUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="group/title inline-flex items-center gap-1.5 font-bold text-white hover:text-[#1DB954] transition-colors truncate max-w-full text-sm sm:text-base"
              >
                <span className="truncate">{data.title}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover/title:opacity-100 transition-opacity shrink-0 text-zinc-400" />
              </a>

              <p className="text-zinc-400 text-xs truncate mt-0.5">
                {data.artist} {data.album ? `• ${data.album}` : ""}
              </p>

              <div className="mt-2.5">
                <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#1DB954] to-emerald-400 rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-zinc-500 mt-1">
                  <span>{formatTime(currentProgress)}</span>
                  <span>{formatTime(data.durationMs || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 py-2 flex items-center gap-3 text-zinc-400">
            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-center shrink-0 text-zinc-500">
              <Music className="w-5 h-5 opacity-50" />
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-300">Şu an bir şey çalmıyor</p>
              <p className="text-[11px] text-zinc-500">Spotify'da şarkı başladığında burada anında görünecek.</p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Live Lyrics Panel */}
      <div className="glass-card card-shine p-5 flex flex-col h-[280px] sm:h-[320px] relative overflow-hidden">
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2">
            <Mic2 className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Canlı Şarkı Sözleri
            </span>
          </div>
          {syncedLyrics && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Senkronize
            </span>
          )}
        </div>

        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto space-y-3.5 pr-2 select-none text-center sm:text-left scroll-smooth"
        >
          {!data?.isPlaying ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500 gap-2">
              <Music2 className="w-6 h-6 opacity-40" />
              <p className="text-xs">Müzik başladığında şarkı sözleri burada canlı olarak akacak.</p>
            </div>
          ) : lyricsLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              <p className="text-xs">Sözler aranıyor...</p>
            </div>
          ) : lyricsError ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-1.5 p-4 text-center">
              <p className="text-xs text-zinc-400">{lyricsError}</p>
            </div>
          ) : syncedLyrics ? (
            syncedLyrics.map((line, idx) => {
              const isActive = idx === activeLineIdx;

              return (
                <p
                  key={idx}
                  ref={isActive ? activeLineRef : null}
                  className={`transition-all duration-300 text-sm leading-relaxed ${
                    isActive
                      ? "text-white font-bold scale-[1.03] origin-left text-base shadow-sm drop-shadow-[0_2px_10px_rgba(255,255,255,0.2)]"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {line.text}
                </p>
              );
            })
          ) : plainLyrics ? (
            <div className="whitespace-pre-wrap text-xs text-zinc-400 leading-relaxed font-sans">
              {plainLyrics}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
