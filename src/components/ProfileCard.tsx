"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { bioConfig } from "@/config/bio";
import { useDiscord } from "@/context/DiscordContext";
import {
  Mail,
  Copy,
  Check,
  Send,
  MapPin,
  ExternalLink,
} from "lucide-react";

interface ProfileCardProps {
  onOpenMessage: () => void;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ onOpenMessage }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { presence, statusInfo } = useDiscord();
  const avatarUrl = presence.avatarUrl || bioConfig.avatar;

  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="profile-hero glass-card card-shine relative overflow-hidden flex flex-col gap-5 p-5 sm:p-7">
      <span className="hero-stamp" aria-hidden="true">B</span>
      {/* Top Bar: Availability & Location Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium transition-colors duration-300 ${statusInfo.pillClass}`}
        >
          <span className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`} />
          <span>{statusInfo.label}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/10 text-xs text-zinc-400 font-mono">
          <MapPin className="w-3.5 h-3.5 text-zinc-400" />
          <span>{bioConfig.location}</span>
        </div>
      </div>

      {/* Main Identity: Crisp Minimalist Typography with Avatar */}
      <div className="flex items-start gap-4 sm:gap-5">
        <div className="relative shrink-0 mt-1">
          <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-[1.35rem] overflow-hidden border border-white/15 bg-zinc-900 shadow-[0_16px_40px_-18px_rgba(0,0,0,0.9)] relative transition-transform duration-300 hover:scale-[1.035]">
            {avatarFailed ? (
              <div className="avatar-fallback w-full h-full flex flex-col items-center justify-center">
                <span className="text-2xl sm:text-3xl font-bold tracking-[-0.08em] text-white">BK</span>
                <span className="text-[7px] font-mono tracking-[0.22em] text-white/65 mt-0.5">MAKER</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={bioConfig.name}
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <span
            className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#09090b] transition-colors duration-300 ${statusInfo.avatarDotClass}`}
          />
        </div>

        <div className="space-y-1.5 flex-1 min-w-0">
          <p className="eyebrow text-[9px] sm:text-[10px] font-semibold uppercase font-mono mb-2">
            ENGINEERING · BUILDING · EXPLORING
          </p>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="profile-name text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-none">
              {bioConfig.name}
            </h1>
            <span className="text-xs sm:text-sm font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-400">
              @{bioConfig.alias}
            </span>
          </div>
          <p className="text-sm sm:text-base text-zinc-400 font-medium tracking-tight">
            {bioConfig.tagline}
          </p>
        </div>
      </div>

      {/* Professional Bio */}
      <p className="text-zinc-300/90 text-sm sm:text-base leading-relaxed max-w-xl border-l-2 border-violet-300/40 pl-4 py-1">
        {bioConfig.bio}
      </p>

      <div className="space-y-2">
        <p className="eyebrow text-[9px] font-semibold uppercase font-mono">TOOLKIT</p>
        <div className="flex flex-wrap gap-1.5">
          {bioConfig.skills.map((skill) => (
            <span key={skill} className="skill-chip">
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Social & Contact Actions */}
      <div className="social-actions flex flex-wrap items-center gap-2 pt-1">
        {/* GitHub */}
        <a
          href="https://github.com/blackeker"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-medium text-zinc-200 hover:text-white transition-all active:scale-95"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
          </svg>
          <span>GitHub</span>
        </a>

        {/* Instagram */}
        <a
          href="https://instagram.com/gecici"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-medium text-zinc-200 hover:text-white transition-all active:scale-95"
        >
          <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
          <span>Instagram</span>
        </a>

        {/* Discord Copy */}
        <button
          onClick={() => handleCopy("discord", bioConfig.discordUsername)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-medium text-zinc-200 hover:text-white transition-all active:scale-95"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
          </svg>
          {copiedKey === "discord" ? (
            <span className="text-emerald-400 font-mono flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Kopyalandı
            </span>
          ) : (
            <span>Discord</span>
          )}
        </button>

        {/* Email Copy */}
        <button
          onClick={() => handleCopy("mail", "kaymazy3@gmail.com")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-medium text-zinc-200 hover:text-white transition-all active:scale-95"
        >
          <Mail className="w-4 h-4" />
          {copiedKey === "mail" ? (
            <span className="text-emerald-400 font-mono flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Kopyalandı
            </span>
          ) : (
            <span>E-posta</span>
          )}
        </button>

        {/* İletişime Geç (Replaces Not Bırak) */}
        <button
          onClick={onOpenMessage}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-zinc-950 font-semibold hover:bg-violet-100 hover:shadow-[0_10px_28px_-14px_rgba(196,181,253,0.9)] transition-all duration-200 active:scale-[0.97] text-xs shadow-sm ml-auto sm:ml-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>İletişime Geç</span>
        </button>
      </div>
    </div>
  );
};
