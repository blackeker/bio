"use client";

import React, { useEffect, useState } from "react";
import { X, Mic2, AlertCircle, Loader2 } from "lucide-react";

interface LyricsModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: string;
  title: string;
  progressMs?: number;
}

interface ParsedLine {
  timeMs: number;
  text: string;
}

export const LyricsModal: React.FC<LyricsModalProps> = ({
  isOpen,
  onClose,
  artist,
  title,
  progressMs = 0,
}) => {
  const [loading, setLoading] = useState(false);
  const [syncedLyrics, setSyncedLyrics] = useState<ParsedLine[] | null>(null);
  const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !artist || !title) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setSyncedLyrics(null);
    setPlainLyrics(null);

    const fetchLyrics = async () => {
      try {
        const res = await fetch(
          `/api/lyrics?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(title)}`
        );
        if (!res.ok) {
          throw new Error("Şarkı sözleri bulunamadı.");
        }
        const data = await res.json();
        if (!isMounted) return;

        if (data.syncedLyrics) {
          // Parse LRC format: [mm:ss.xx] Lyric text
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
              if (text) {
                parsed.push({ timeMs, text });
              }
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
          setError("Bu parça için şarkı sözü bulunamadı.");
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || "Şarkı sözleri alınamadı.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchLyrics();

    return () => {
      isMounted = false;
    };
  }, [isOpen, artist, title]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl glass-panel border border-white/10 shadow-2xl overflow-hidden bg-zinc-950/90">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Mic2 className="w-4 h-4" />
            </div>
            <div className="truncate">
              <h3 className="text-sm font-bold text-white truncate">{title}</h3>
              <p className="text-xs text-zinc-400 truncate">{artist}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-center">
          {loading && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
              <p className="text-sm">Şarkı sözleri aranıyor...</p>
            </div>
          )}

          {error && !loading && (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-zinc-400">
              <AlertCircle className="w-8 h-8 text-amber-400/80" />
              <p className="text-sm font-medium text-zinc-300">{error}</p>
              <p className="text-xs text-zinc-500">LRCLIB ve veritabanlarında söz bulunamadı.</p>
            </div>
          )}

          {syncedLyrics && !loading && (
            <div className="space-y-4 py-2">
              <div className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-3">
                SENKRONİZE ŞARKI SÖZLERİ
              </div>
              {syncedLyrics.map((line, idx) => {
                // Find if this line is currently active
                const nextLine = syncedLyrics[idx + 1];
                const isActive =
                  progressMs >= line.timeMs && (!nextLine || progressMs < nextLine.timeMs);

                return (
                  <p
                    key={idx}
                    className={`transition-all duration-300 text-sm sm:text-base leading-relaxed ${
                      isActive
                        ? "text-indigo-300 font-bold scale-105"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })}
            </div>
          )}

          {plainLyrics && !syncedLyrics && !loading && (
            <div className="py-2 text-left whitespace-pre-wrap text-sm leading-relaxed text-zinc-300 font-sans px-2">
              {plainLyrics}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

