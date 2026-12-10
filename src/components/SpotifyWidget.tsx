"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Music, ExternalLink } from "lucide-react";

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

interface SpotifyWidgetProps {
  onTrackChange?: (data: SpotifyTrackData | null) => void;
  onProgressTick?: (progressMs: number) => void;
}

export const SpotifyWidget: React.FC<SpotifyWidgetProps> = ({
  onTrackChange,
  onProgressTick,
}) => {
  const [data, setData] = useState<SpotifyTrackData | null>(null);
  const [currentProgress, setCurrentProgress] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const dataRef = useRef<SpotifyTrackData | null>(null);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const fetchNowPlaying = useCallback(async () => {
    // If the tab is hidden / in background, skip fetching to save bandwidth and API quota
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
      if (onTrackChange) onTrackChange(json);
    } catch {
      const offline = { isPlaying: false };
      setData(offline);
      if (onTrackChange) onTrackChange(offline);
    } finally {
      setLoading(false);
    }
  }, [onTrackChange]);

  // Smart Adaptive Polling with Page Visibility API
  useEffect(() => {
    fetchNowPlaying();

    let timeoutId: NodeJS.Timeout;

    const scheduleNextPoll = () => {
      // 15 seconds if music is playing, 30 seconds if offline
      const interval = dataRef.current?.isPlaying ? 15000 : 30000;
      timeoutId = setTimeout(async () => {
        await fetchNowPlaying();
        scheduleNextPoll();
      }, interval);
    };

    scheduleNextPoll();

    // Refetch immediately when tab gains focus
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

  // Smooth local ticker (advances progress bar smoothly each second without API calls)
  useEffect(() => {
    if (!data?.isPlaying || !data?.durationMs) return;

    const tick = setInterval(() => {
      setCurrentProgress((prev) => {
        const next = prev + 1000 >= (data.durationMs || 0) ? prev : prev + 1000;
        if (onProgressTick) onProgressTick(next);
        return next;
      });
    }, 1000);

    return () => clearInterval(tick);
  }, [data?.isPlaying, data?.durationMs, onProgressTick]);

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
    <div className="glass-card p-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          {/* Spotify Green Icon */}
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

      {/* Body */}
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

            {/* Progress */}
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
            <p className="text-[11px] text-zinc-500">Spotify&apos;da şarkı başladığında burada anında görünecek.</p>
          </div>
        </div>
      )}
    </div>
  );
};
