"use client";

import React, { useEffect, useState, useRef } from "react";
import { Mic2, Music2 } from "lucide-react";

interface LyricsPanelProps {
  artist?: string;
  title?: string;
  progressMs?: number;
  isPlaying?: boolean;
}

interface ParsedLine {
  timeMs: number;
  text: string;
}

export const LyricsPanel: React.FC<LyricsPanelProps> = ({
  artist,
  title,
  progressMs = 0,
  isPlaying = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeLineRef = useRef<HTMLParagraphElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPlaying || !artist || !title) {
      setSyncedLyrics(null);
      setPlainLyrics(null);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    const fetchLyrics = async () => {
      try {
        const res = await fetch(
          `/api/lyrics?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(title)}`
        );
        if (!res.ok) throw new Error("Şarkı sözleri bulunamadı.");
        const data = await res.json();
        if (!isMounted) return;

        if (data.syncedLyrics) {
          const lines = data.syncedLyrics.split("\n");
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
          } else if (data.plainLyrics) {
            setPlainLyrics(data.plainLyrics);
          }
        } else if (data.plainLyrics) {
          setPlainLyrics(data.plainLyrics);
        } else {
          setError("Bu parça için söz veritabanında kayıt yok.");
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || "Sözler yüklenemedi.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchLyrics();
    return () => {
      isMounted = false;
    };
  }, [artist, title, isPlaying]);

  // Auto-scroll active line into view smoothly
  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [progressMs]);

  return (
    <div className="glass-card p-5 flex flex-col h-[280px] sm:h-[320px] relative overflow-hidden">
      {/* Header */}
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

      {/* Lyrics Scrollable Area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto space-y-3.5 pr-2 select-none text-center sm:text-left scroll-smooth"
      >
        {!isPlaying ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-zinc-500 gap-2">
            <Music2 className="w-6 h-6 opacity-40" />
            <p className="text-xs">Müzik başladığında şarkı sözleri burada canlı olarak akacak.</p>
          </div>
        ) : loading ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            <p className="text-xs">Sözler aranıyor...</p>
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-1.5 p-4 text-center">
            <p className="text-xs text-zinc-400">{error}</p>
          </div>
        ) : syncedLyrics ? (
          syncedLyrics.map((line, idx) => {
            const nextLine = syncedLyrics[idx + 1];
            const isActive =
              progressMs >= line.timeMs && (!nextLine || progressMs < nextLine.timeMs);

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
  );
};
