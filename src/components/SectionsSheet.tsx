"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  MapPin,
  Music2,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { bioConfig } from "@/config/bio";
import { THEME_BY_ID, FlowerTheme } from "@/lib/flowerTheme";

export interface SectionsRepo {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
}

export interface SectionsGithub {
  username: string;
  publicRepos: number;
  followers: number;
  repos: SectionsRepo[];
}

export interface SectionsDiscord {
  status: "online" | "idle" | "dnd" | "offline";
  avatarUrl?: string;
  customStatus?: string | null;
  activityName?: string | null;
  activityDetails?: string | null;
}

export interface SectionsMusic {
  isPlaying: boolean;
  title?: string;
  artist?: string;
  albumImageUrl?: string;
  songUrl?: string;
}

interface SectionsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: FlowerTheme;
  github?: SectionsGithub | null;
  discord?: SectionsDiscord | null;
  music?: SectionsMusic | null;
  objectName: string;
  paletteLabel: string;
  onOpenMessage: () => void;
}

const STATUS_META: Record<
  SectionsDiscord["status"],
  { label: string; dot: string }
> = {
  online: { label: "Çevrimiçi", dot: "bg-emerald-400" },
  idle: { label: "Boşta", dot: "bg-amber-400" },
  dnd: { label: "Meşgul", dot: "bg-rose-400" },
  offline: { label: "Çevrimdışı", dot: "bg-zinc-500" },
};

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  "C++": "#f34b7d",
  C: "#8b949e",
  HTML: "#e34c26",
  CSS: "#663399",
  Kotlin: "#A97BFF",
};

function SectionHeading({
  icon: Icon,
  title,
  hint,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  hint?: string;
  accent: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 pb-3 mb-3.5 border-b border-white/[0.06]">
      <div className="flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
          <Icon className={`w-3.5 h-3.5 ${accent}`} />
        </span>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
          {title}
        </h3>
      </div>
      {hint && (
        <span className="text-[10px] font-mono text-zinc-500 shrink-0 mt-1">{hint}</span>
      )}
    </div>
  );
}

export function SectionsSheet({
  isOpen,
  onClose,
  theme = "rose",
  github,
  discord,
  music,
  objectName,
  paletteLabel,
  onOpenMessage,
}: SectionsSheetProps) {
  const activeTheme = THEME_BY_ID[theme];
  const [copied, setCopied] = React.useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {}
  };

  const status = STATUS_META[discord?.status ?? "offline"];
  const availability = discord
    ? `${status.label}${discord.activityName ? ` — ${discord.activityName}` : ""}`
    : bioConfig.status.text;

  const languages = React.useMemo(() => {
    const repos = github?.repos ?? [];
    if (!repos.length) return [];
    const counts: Record<string, number> = {};
    for (const r of repos) {
      const lang = r.language || "Diğer";
      counts[lang] = (counts[lang] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        pct: Math.round((count / repos.length) * 100),
        color: LANG_COLORS[name] || "#a1a1aa",
      }));
  }, [github?.repos]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md overflow-y-auto cursor-default select-text"
          role="dialog"
          aria-modal="true"
          aria-label="Sayfa bölümleri"
          data-ui-panel
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl my-2 rounded-3xl overflow-hidden border border-white/[0.1] bg-[#08080c] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.95)]"
          >
            {/* Ambient accent glow */}
            <div
              aria-hidden
              className="pointer-events-none absolute -top-32 -right-24 w-[26rem] h-[26rem] rounded-full opacity-[0.16] blur-3xl"
              style={{ background: "radial-gradient(circle, currentColor, transparent 70%)" }}
            />
            <div aria-hidden className={`absolute inset-x-0 top-0 h-px ${activeTheme.barFill} opacity-70`} />

            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-white/[0.07] bg-[#08080c]/95 backdrop-blur-xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-white/[0.12] bg-white/[0.06] shrink-0 flex items-center justify-center">
                  <span className="absolute text-sm font-semibold text-zinc-400">
                    {bioConfig.name.charAt(0)}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={discord?.avatarUrl || bioConfig.avatar}
                    alt={bioConfig.name}
                    className="relative w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-zinc-500">
                    Bölümler
                  </p>
                  <h2 className="text-base sm:text-lg font-semibold text-zinc-100 truncate">
                    {bioConfig.name}
                    <span className="hidden sm:inline text-zinc-500 font-normal">
                      {" "}· {bioConfig.tagline}
                    </span>
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] ${activeTheme.badgeBg}`}
                >
                  <Sparkles className="w-3 h-3" />
                  {objectName} · {paletteLabel}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Bölümleri kapat"
                  className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              {/* Hakkımda */}
              <section className="section-card p-4 sm:p-5 lg:col-span-7">
                <SectionHeading
                  icon={MapPin}
                  title="Hakkımda"
                  hint={bioConfig.location}
                  accent={activeTheme.accentText}
                />
                <p className="text-sm leading-relaxed text-zinc-300">{bioConfig.bio}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] ${
                      discord ? activeTheme.badgeBg : "bg-white/[0.04] border-white/[0.08] text-zinc-300"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                    {availability}
                  </span>
                  {discord?.customStatus && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] text-[11px] text-zinc-400">
                      {discord.customStatus}
                    </span>
                  )}
                </div>

                {discord?.activityDetails && (
                  <p className="mt-3 text-[11px] text-zinc-400 font-mono truncate">
                    {discord.activityDetails}
                  </p>
                )}
              </section>

              {/* Canlı müzik */}
              <section className="section-card p-4 sm:p-5 lg:col-span-5">
                <SectionHeading
                  icon={Music2}
                  title="Şu An Dinliyorum"
                  hint="Spotify"
                  accent={activeTheme.accentText}
                />
                {music?.isPlaying && music.title ? (
                  <div className="flex items-center gap-3">
                    {music.albumImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={music.albumImageUrl}
                        alt={music.title}
                        className="w-14 h-14 rounded-xl object-cover border border-white/[0.08] shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-zinc-100 truncate">{music.title}</p>
                      <p className="text-xs text-zinc-400 truncate">{music.artist}</p>
                      {music.songUrl && (
                        <a
                          href={music.songUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-1.5 inline-flex items-center gap-1 text-[11px] ${activeTheme.accentText} hover:text-white transition-colors`}
                        >
                          Spotify&apos;da aç
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-zinc-400">
                    Şu an çalan bir parça yok. Sahnedeki ambiyans sesini alttaki
                    düğmeden açabilirsin.
                  </p>
                )}
              </section>

              {/* Yetenekler */}
              <section className="section-card p-4 sm:p-5 lg:col-span-5">
                <SectionHeading
                  icon={Sparkles}
                  title="Yetenekler"
                  hint={`${bioConfig.skills.length} araç`}
                  accent={activeTheme.accentText}
                />
                <div className="flex flex-wrap gap-1.5">
                  {bioConfig.skills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </section>

              {/* Projeler */}
              <section className="section-card p-4 sm:p-5 lg:col-span-7">
                <SectionHeading
                  icon={FolderGit2}
                  title="Öne Çıkan Projeler"
                  hint={`@${github?.username || bioConfig.githubUsername}`}
                  accent={activeTheme.accentText}
                />

                {languages.length > 0 && (
                  <div className="mb-3.5 space-y-1.5">
                    <div className="w-full h-1.5 rounded-full overflow-hidden flex bg-white/[0.06]">
                      {languages.map((l) => (
                        <div
                          key={l.name}
                          style={{ width: `${l.pct}%`, backgroundColor: l.color }}
                          className="h-full"
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {languages.map((l) => (
                        <span
                          key={l.name}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: l.color }}
                          />
                          <span className="text-zinc-300">{l.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {github?.repos?.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {github.repos.slice(0, 4).map((repo) => (
                      <a
                        key={repo.id}
                        href={repo.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.16] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-medium text-zinc-100 truncate">
                            {repo.name}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono text-zinc-400">
                            {repo.stargazers_count > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5" />
                                {repo.stargazers_count}
                              </span>
                            )}
                            <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </span>
                        </div>
                        {repo.description && (
                          <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
                            {repo.description}
                          </p>
                        )}
                        {repo.language && (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: LANG_COLORS[repo.language] || "#a1a1aa" }}
                            />
                            {repo.language}
                          </span>
                        )}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">
                    Depolar yükleniyor ya da GitHub verisi şu an alınamıyor.
                  </p>
                )}

                {github && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                      <p className="text-[10px] text-zinc-500">Açık depo</p>
                      <p className="text-sm font-mono tabular-nums text-zinc-100">
                        {github.publicRepos}
                      </p>
                    </div>
                    <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                      <p className="text-[10px] text-zinc-500">Takipçi</p>
                      <p className="text-sm font-mono tabular-nums text-zinc-100">
                        {github.followers}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Bağlantılar */}
              <section className="section-card p-4 sm:p-5 lg:col-span-12">
                <SectionHeading
                  icon={ArrowUpRight}
                  title="Bağlantılar"
                  hint="Kopyala veya aç"
                  accent={activeTheme.accentText}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {bioConfig.socials.map((soc) => {
                    const isCopied = copied === soc.name;
                    const inner = (
                      <>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-zinc-100 truncate">
                            {soc.name}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-500 truncate">
                            {soc.username}
                          </p>
                        </div>
                        <span className="shrink-0 text-zinc-500 group-hover:text-zinc-200 transition-colors">
                          {soc.copyable ? (
                            isCopied ? (
                              <Check className={`w-3.5 h-3.5 ${activeTheme.accentText}`} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </>
                    );

                    const base =
                      "group px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] hover:border-white/[0.16] transition-colors flex items-center justify-between gap-2";

                    if (soc.copyable && soc.copyValue) {
                      return (
                        <button
                          key={soc.name}
                          type="button"
                          onClick={() => copy(soc.copyValue!, soc.name)}
                          className={`${base} text-left`}
                        >
                          {inner}
                        </button>
                      );
                    }
                    return (
                      <a
                        key={soc.name}
                        href={soc.url || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={base}
                      >
                        {inner}
                      </a>
                    );
                  })}
                </div>

                <div className="mt-3.5 pt-3.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-zinc-500">
                    Geri bildirim, iş birliği veya sadece merhaba için yazabilirsin.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMessage();
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTheme.btnPrimary}`}
                  >
                    Mesaj gönder
                  </button>
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
