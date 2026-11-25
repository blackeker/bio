"use client";

import React from "react";

interface DiscordBadgesProps {
  badges?: string[];
  badgeItems?: { id: string; description?: string; iconUrl: string }[];
  isBooster?: boolean;
}

export const DiscordBadges: React.FC<DiscordBadgesProps> = ({ badges = [], badgeItems = [], isBooster }) => {
  if (badgeItems && badgeItems.length > 0) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/10 backdrop-blur-md">
        {badgeItems.map((badge) => (
          <div
            key={badge.id}
            title={badge.description || badge.id}
            className="p-0.5 rounded-md hover:bg-white/10 transition-colors cursor-help flex items-center justify-center shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badge.iconUrl}
              alt={badge.description || badge.id}
              className="w-5 h-5 object-contain"
            />
          </div>
        ))}
      </div>
    );
  }

  const allBadges: { id: string; label: string; icon: React.ReactNode }[] = [];

  // Active Developer
  if (badges.includes("Active Developer")) {
    allBadges.push({
      id: "active_dev",
      label: "Aktif Geliştirici",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-emerald-400">
          <path d="M12 2L9.5 7.5L3.5 8.5L7.5 13L6.5 19L12 16L17.5 19L16.5 13L20.5 8.5L14.5 7.5L12 2Z" />
        </svg>
      ),
    });
  }

  // HypeSquad Bravery
  if (badges.includes("HypeSquad Bravery")) {
    allBadges.push({
      id: "hs_bravery",
      label: "HypeSquad Bravery",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#9b59b6]">
          <path d="M12 2L3 7V12C3 17.5 6.8 22.3 12 23.5C17.2 22.3 21 17.5 21 12V7L12 2ZM12 6L16 14H8L12 6Z" />
        </svg>
      ),
    });
  }

  // HypeSquad Brilliance
  if (badges.includes("HypeSquad Brilliance")) {
    allBadges.push({
      id: "hs_brilliance",
      label: "HypeSquad Brilliance",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#f39c12]">
          <path d="M12 2L4 12L12 22L20 12L12 2ZM12 6.5L16.5 12L12 17.5L7.5 12L12 6.5Z" />
        </svg>
      ),
    });
  }

  // HypeSquad Balance
  if (badges.includes("HypeSquad Balance")) {
    allBadges.push({
      id: "hs_balance",
      label: "HypeSquad Balance",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#00b0f4]">
          <path d="M12 2L2 9L12 16L22 9L12 2ZM12 18.5L4 13L2 14.5L12 21.5L22 14.5L20 13L12 18.5Z" />
        </svg>
      ),
    });
  }

  // Early Supporter
  if (badges.includes("Early Supporter")) {
    allBadges.push({
      id: "early_supporter",
      label: "Erken Dönem Destekçisi",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#e91e63]">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      ),
    });
  }

  // Server Booster
  if (isBooster || badges.includes("Server Booster")) {
    allBadges.push({
      id: "booster",
      label: "Sunucu Takviyecisi (Booster)",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#f47fff]">
          <path d="M12 2L3 9L6 21H18L21 9L12 2ZM12 6L16.5 11H7.5L12 6ZM8 13H16L15 18H9L8 13Z" />
        </svg>
      ),
    });
  }

  if (allBadges.length === 0) return null;

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/40 border border-white/10 backdrop-blur-md">
      {allBadges.map((badge) => (
        <div
          key={badge.id}
          title={badge.label}
          className="p-1 rounded-md hover:bg-white/10 transition-colors cursor-help flex items-center justify-center"
        >
          {badge.icon}
        </div>
      ))}
    </div>
  );
};

