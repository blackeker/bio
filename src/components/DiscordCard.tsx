"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { bioConfig } from "@/config/bio";
import { FormattedDisplayNameStyles, CustomGradientColors } from "@/lib/discord";
import { VoiceActivityData } from "@/lib/discordGateway";
import { DiscordBadges } from "@/components/DiscordBadges";
import { useTilt } from "@/hooks/useTilt";
import { useDiscord } from "@/context/DiscordContext";
import {
  ExternalLink,
  Copy,
  Check,
  Gamepad2,
  Code,
  Sparkles,
  MicOff,
  VolumeX,
} from "lucide-react";

interface CleanDiscordPresence {
  success: boolean;
  status: "online" | "idle" | "dnd" | "offline";
  username: string;
  globalName: string;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  clanTag?: string | null;
  clanBadgeUrl?: string | null;
  displayNameStyles?: FormattedDisplayNameStyles | null;
  customGradientColors?: CustomGradientColors | null;
  badges?: string[];
  badgeItems?: { id: string; description?: string; iconUrl: string }[];
  isBooster?: boolean;
  bio?: string | null;
  customStatus?: string | null;
  customStatusEmoji?: {
    name: string;
    id?: string;
    animated?: boolean;
  } | null;
  activity?: {
    name: string;
    details?: string;
    state?: string;
    type: number;
    applicationId?: string;
    assets?: {
      large_text?: string;
      large_image?: string;
      small_text?: string;
      small_image?: string;
    };
    timestamps?: {
      start?: number;
      end?: number;
    };
    syncId?: string;
  } | null;
  activities?: {
    name: string;
    details?: string;
    state?: string;
    type: number;
    applicationId?: string;
    assets?: {
      large_text?: string;
      large_image?: string;
      small_text?: string;
      small_image?: string;
    };
    timestamps?: {
      start?: number;
      end?: number;
    };
    syncId?: string;
  }[];
  voiceState?: VoiceActivityData | null;
  isStreaming?: boolean;
  isBotConnected: boolean;
  isMonitored: boolean;
}

function renderBioWithEmojis(bioText: string) {
  const parts = bioText.split(/(<a?:\w+:\d+>)/g);
  return parts.map((part, idx) => {
    const match = part.match(/<(a?):(\w+):(\d+)>/);
    if (match) {
      const isAnimated = Boolean(match[1]);
      const name = match[2];
      const id = match[3];
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={idx}
          src={`https://cdn.discordapp.com/emojis/${id}.${isAnimated ? "gif" : "png"}?size=44`}
          alt={name}
          title={`:${name}:`}
          className="inline-block w-4 h-4 sm:w-5 sm:h-5 align-middle mx-0.5 object-contain"
        />
      );
    }
    return part;
  });
}

function getDiscordAssetUrl(applicationId?: string, imageKey?: string): string | null {
  if (!imageKey) return null;
  if (imageKey.startsWith("spotify:")) {
    const hash = imageKey.replace("spotify:", "");
    return `https://i.scdn.co/image/${hash}`;
  }
  if (imageKey.startsWith("mp:external/")) {
    return imageKey.replace("mp:", "https://media.discordapp.net/");
  }
  if (imageKey.startsWith("http://") || imageKey.startsWith("https://")) {
    return imageKey;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${imageKey}.png`;
  }
  return null;
}

function formatElapsed(startTimeMs: number): string {
  const elapsedSec = Math.max(0, Math.floor((Date.now() - startTimeMs) / 1000));
  const hrs = Math.floor(elapsedSec / 3600);
  const mins = Math.floor((elapsedSec % 3600) / 60);
  const secs = elapsedSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export const DiscordCard: React.FC = () => {
  const cardRef = useTilt<HTMLDivElement>({ maxTilt: 6, scale: 1.01 });
  const { presence } = useDiscord();
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const discordUserId = bioConfig.discordUserId;

  useEffect(() => {
    setAvatarFailed(false);
  }, [presence.avatarUrl]);

  const handleCopy = () => {
    navigator.clipboard.writeText(bioConfig.discordUsername);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusColorMap = {
    online: "bg-emerald-500",
    idle: "bg-amber-500",
    dnd: "bg-rose-500",
    offline: "bg-zinc-500",
  };

  const statusLabelMap = {
    online: "Çevrimiçi",
    idle: "Boşta",
    dnd: "Rahatsız Etmeyin",
    offline: "Çevrimdışı",
  };

  // Dynamic Name Styles
  const nameStyle = useMemo(() => {
    const style: React.CSSProperties & Record<string, any> = {
      fontFamily: presence.displayNameStyles?.fontFamily || "'New Rocker', 'gg sans', Arial, sans-serif",
    };

    if (presence.customGradientColors) {
      style["--custom-gradient-color-1"] = presence.customGradientColors.color1;
      style["--custom-gradient-color-2"] = presence.customGradientColors.color2;
      style["--custom-gradient-color-3"] = presence.customGradientColors.color3;
      style.backgroundImage = `linear-gradient(to right, ${presence.customGradientColors.color1}, ${presence.customGradientColors.color2}, ${presence.customGradientColors.color3}, ${presence.customGradientColors.color1})`;
      style.WebkitBackgroundClip = "text";
      style.backgroundClip = "text";
      style.WebkitTextFillColor = "transparent";
      style.color = "transparent";
      style.textDecorationColor = presence.customGradientColors.color1;
    } else if (presence.displayNameStyles?.colors && presence.displayNameStyles.colors.length > 0) {
      const colors = presence.displayNameStyles.colors;
      const allStops = [...colors, colors[0]].join(", ");
      style.backgroundImage = `linear-gradient(135deg, ${allStops})`;
      style.WebkitBackgroundClip = "text";
      style.backgroundClip = "text";
      style.WebkitTextFillColor = "transparent";
      style.color = "transparent";
    }

    return style;
  }, [presence.displayNameStyles, presence.customGradientColors]);

  const nameClassName = useMemo(() => {
    if (presence.customGradientColors) {
      return "text-base sm:text-lg font-bold discord-dns-font discord-username-gradient tracking-wide cursor-default";
    }
    if (!presence.displayNameStyles) {
      return "text-base font-bold text-white tracking-normal";
    }
    const { effectId } = presence.displayNameStyles;
    if (effectId === 7) {
      return "text-base sm:text-lg font-bold discord-name-prism tracking-wide drop-shadow-sm";
    }
    if (effectId === 2) {
      return "text-base sm:text-lg font-bold discord-name-gradient tracking-wide drop-shadow-sm";
    }
    if (effectId === 3) {
      return "text-base sm:text-lg font-bold discord-name-neon tracking-wide";
    }
    return "text-base sm:text-lg font-bold text-white tracking-wide";
  }, [presence.displayNameStyles, presence.customGradientColors]);

  return (
    <div
      ref={cardRef}
      className="glass-card card-shine rounded-2xl overflow-hidden flex flex-col relative border border-white/10 select-none transition-all duration-300"
    >
      {/* Dynamic Discord Banner (if available) */}
      {presence.bannerUrl ? (
        <div className="h-20 sm:h-24 w-full relative bg-zinc-900 overflow-hidden">
          <Image
            src={presence.bannerUrl}
            alt="Discord Banner"
            fill
            unoptimized
            className="object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0e0e13]" />

          {/* Badges in Banner Corner */}
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-2">
            {presence.isStreaming && (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-600/70 border border-purple-400/40 text-[10px] font-mono text-white shadow-lg animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-300" />
                <span>CANLI YAYIN</span>
              </div>
            )}
            <DiscordBadges badges={presence.badges} badgeItems={presence.badgeItems} isBooster={presence.isBooster} />
          </div>
        </div>
      ) : (
        <div className="px-5 pt-4 pb-2 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 fill-[#5865F2]" viewBox="0 0 24 24">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Discord Canlı Durum
            </span>
          </div>

          <div className="flex items-center gap-2">
            {presence.isStreaming && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-purple-600/30 border border-purple-500/40 text-[10px] font-mono text-purple-300 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                <span>YAYINDA</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono">
              <span className={`w-2 h-2 rounded-full ${statusColorMap[presence.status]} animate-pulse`} />
              <span className="text-zinc-300">{statusLabelMap[presence.status]}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className={`p-5 flex flex-col gap-4 ${presence.bannerUrl ? "-mt-7 relative z-10" : ""}`}>
        {/* User Info Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#0e0e13] bg-zinc-900 relative shadow-xl">
                {avatarFailed ? (
                  <div className="avatar-fallback w-full h-full flex items-center justify-center">
                    <span className="text-xl font-bold tracking-[-0.08em] text-white">BK</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={presence.avatarUrl}
                    alt="Discord Avatar"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              {/* Online Status Pip */}
              <span
                className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#0e0e13] ${statusColorMap[presence.status]}`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Dynamically styled Display Name with exact Discord font & gradient effect */}
                <span
                  className={nameClassName}
                  style={nameStyle}
                  data-text={presence.globalName}
                  data-username-has-gradient={Boolean(presence.customGradientColors)}
                >
                  {presence.globalName}
                </span>

                {/* Dynamic Discord Clan Tag with Badge */}
                {presence.clanTag && (
                  <span
                    className="chipletContainerInner__10651 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-[#1e1f29]/90 hover:bg-[#2b2d3d] border border-white/10 text-[12px] font-semibold text-[#dbdee1] select-none transition-colors cursor-default"
                    title={`Sunucu Etiketi: ${presence.clanTag}`}
                  >
                    {presence.clanBadgeUrl && (
                      <img
                        src={
                          presence.clanBadgeUrl.includes("?")
                            ? presence.clanBadgeUrl
                            : `${presence.clanBadgeUrl}?size=16`
                        }
                        alt=""
                        width={14}
                        height={14}
                        className="badge__10651 messageBadge__10651 shrink-0"
                      />
                    )}
                    <span className="sr-only">Sunucu Etiketi: {presence.clanTag}</span>
                    <span className="tagText__10651 leading-none tracking-normal" aria-hidden="true">
                      {presence.clanTag}
                    </span>
                  </span>
                )}
              </div>

              <div className="text-xs font-mono text-zinc-400 mt-0.5">
                @{presence.username}
              </div>
            </div>
          </div>

          {/* Badges or Status Label if banner shown */}
          {presence.bannerUrl ? (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono shrink-0">
              <span className={`w-2 h-2 rounded-full ${statusColorMap[presence.status]} animate-pulse`} />
              <span className="text-zinc-300">{statusLabelMap[presence.status]}</span>
            </div>
          ) : (
            <DiscordBadges badges={presence.badges} badgeItems={presence.badgeItems} isBooster={presence.isBooster} />
          )}
        </div>

        {/* 2.1 Discord Voice Activity (if active in a voice channel) */}
        {presence.voiceState?.inVoice && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex items-end gap-0.5 h-3.5">
                <span className="w-1 bg-emerald-400 rounded-full animate-bounce h-2" style={{ animationDuration: "0.8s" }} />
                <span className="w-1 bg-emerald-400 rounded-full animate-bounce h-3.5" style={{ animationDuration: "0.6s", animationDelay: "150ms" }} />
                <span className="w-1 bg-emerald-400 rounded-full animate-bounce h-2.5" style={{ animationDuration: "0.75s", animationDelay: "300ms" }} />
              </div>
              <div>
                <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                  <span>Ses Kanalında</span>
                  <span className="text-zinc-400">•</span>
                  <span className="text-zinc-200">{presence.voiceState.channelName || "Jayus Mlbb"}</span>
                </div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  Discord Voice Connection
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {presence.voiceState.selfMute && (
                <span title="Mikrofon Kapalı" className="p-1 rounded bg-black/40 text-rose-400 border border-rose-500/20">
                  <MicOff className="w-3.5 h-3.5" />
                </span>
              )}
              {presence.voiceState.selfDeaf && (
                <span title="Kulaklık Kapalı" className="p-1 rounded bg-black/40 text-rose-400 border border-rose-500/20">
                  <VolumeX className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          </div>
        )}

        {/* Dynamic Discord Custom Status / Açıklama */}
        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center gap-3">
          {presence.customStatusEmoji?.id ? (
            <img
              src={`https://cdn.discordapp.com/emojis/${presence.customStatusEmoji.id}.${presence.customStatusEmoji.animated ? "gif" : "png"}?size=48`}
              alt={presence.customStatusEmoji.name || "emoji"}
              className="w-5 h-5 shrink-0 object-contain"
            />
          ) : presence.customStatusEmoji?.name ? (
            <span className="text-sm shrink-0">{presence.customStatusEmoji.name}</span>
          ) : (
            <Sparkles className="w-4 h-4 text-[#5865F2] shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-200">
              {presence.customStatus}
            </div>
          </div>
        </div>

        {/* Active Activities (Discord Authentic Game & Media Cards) */}
        {(() => {
          const activeList =
            presence.activities && presence.activities.length > 0
              ? presence.activities
              : presence.activity
              ? [presence.activity]
              : [];

          if (activeList.length === 0) return null;

          return (
            <div className="space-y-3 pt-0.5">
              {activeList.map((act, idx) => {
                const isSpotify =
                  act.name?.toLowerCase() === "spotify" || act.type === 2;
                const largeImageUrl = getDiscordAssetUrl(
                  act.applicationId,
                  act.assets?.large_image
                );
                const smallImageUrl = getDiscordAssetUrl(
                  act.applicationId,
                  act.assets?.small_image
                );
                const activityHeader = isSpotify
                  ? "SPOTIFY DİNLİYOR"
                  : act.type === 1
                  ? "CANLI YAYINDA"
                  : act.type === 3
                  ? "İZLİYOR"
                  : act.type === 5
                  ? "YARIŞIYOR"
                  : "BİR OYUN OYNUYOR";

                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono flex items-center gap-1.5">
                      {isSpotify && (
                        <span className="w-2 h-2 rounded-full bg-[#1DB954] animate-pulse" />
                      )}
                      <span>{activityHeader}</span>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-2xl bg-[#111218]/90 border border-white/[0.08] shadow-md flex items-start gap-3.5 relative overflow-hidden">
                      {/* Left: Artwork / Large Icon with Small Badge */}
                      <div className="relative shrink-0">
                        <div className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-xl overflow-hidden bg-black/40 border border-white/10 relative flex items-center justify-center shadow-inner">
                          {largeImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={largeImageUrl}
                              alt={act.assets?.large_text || act.name}
                              title={act.assets?.large_text}
                              className="w-full h-full object-cover"
                            />
                          ) : isSpotify ? (
                            <div className="w-full h-full bg-[#1DB954] flex items-center justify-center text-black">
                              <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
                                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.435-5.308-1.76-8.793-.963-.335.077-.67-.133-.746-.468-.077-.334.132-.67.467-.746 3.808-.87 7.076-.496 9.722 1.115.294.18.386.563.207.855zm1.226-2.723c-.226.367-.707.482-1.074.256-2.69-1.653-6.79-2.134-9.97-1.168-.413.125-.85-.11-.975-.523-.125-.413.11-.85.523-.975 3.633-1.103 8.147-.568 11.24 1.336.367.226.482.707.256 1.074zm.106-2.835C14.692 8.95 8.083 8.732 4.24 9.9c-.496.15-1.022-.133-1.173-.63-.151-.496.133-1.021.63-1.172 4.417-1.34 11.713-1.085 15.544 1.19.447.265.592.846.327 1.293-.265.447-.846.592-1.293.327z" />
                              </svg>
                            </div>
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-indigo-500/20 to-purple-600/20 flex items-center justify-center text-zinc-300">
                              {act.name?.toLowerCase().includes("code") ? (
                                <Code className="w-7 h-7 text-indigo-400" />
                              ) : (
                                <Gamepad2 className="w-7 h-7 text-indigo-400" />
                              )}
                            </div>
                          )}
                        </div>

                        {/* Small floating badge */}
                        {smallImageUrl && (
                          <div
                            className="w-6 h-6 rounded-full border-2 border-[#111218] overflow-hidden absolute -bottom-1 -right-1 bg-black/90 shadow-md"
                            title={act.assets?.small_text}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={smallImageUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {/* Right: Details hierarchy */}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <h4 className="text-sm font-bold text-white leading-tight truncate">
                          {act.name}
                        </h4>

                        {act.details && (
                          <p className="text-xs font-medium text-zinc-200 leading-snug truncate">
                            {act.details}
                          </p>
                        )}

                        {act.state && (
                          <p className="text-xs text-zinc-400 leading-snug truncate">
                            {act.state}
                          </p>
                        )}

                        {/* Spotify / Time Progress or Elapsed */}
                        {isSpotify && act.timestamps?.start && act.timestamps?.end ? (
                          <div className="pt-1.5 space-y-1">
                            <div className="w-full bg-white/10 h-1 rounded-full overflow-hidden">
                              <div
                                className="bg-[#1DB954] h-full rounded-full transition-all duration-1000"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      ((Date.now() - act.timestamps.start) /
                                        (act.timestamps.end - act.timestamps.start)) *
                                        100
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        ) : act.timestamps?.start ? (
                          <p className="text-[11px] text-zinc-400 font-mono pt-0.5">
                            {formatElapsed(act.timestamps.start)} geçti
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Hakkımda (Bio) */}
        {presence.bio && (
          <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
              Hakkımda
            </div>
            <div className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {renderBioWithEmojis(presence.bio)}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-white transition-all active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-mono">Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
                <span>Adı Kopyala</span>
              </>
            )}
          </button>

          <a
            href={
              discordUserId
                ? `https://discord.com/users/${discordUserId}`
                : `https://discord.com/users/${bioConfig.discordUsername}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#5865F2]/20 hover:bg-[#5865F2]/30 border border-[#5865F2]/40 text-xs font-medium text-white transition-all active:scale-95"
          >
            <span>Profil Aç</span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-300" />
          </a>
        </div>
      </div>
    </div>
  );
};
