"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { CleanDiscordPresence } from "@/app/api/discord/route";
import { bioConfig } from "@/config/bio";

export interface DiscordStatusInfo {
  label: string;
  dotClass: string;
  avatarDotClass: string;
  pillClass: string;
  headerPillClass: string;
}

export function getDiscordStatusInfo(
  status: "online" | "idle" | "dnd" | "offline"
): DiscordStatusInfo {
  switch (status) {
    case "online":
      return {
        label: "Aktif (Yazabilirsiniz)",
        dotClass: "bg-emerald-400 animate-pulse",
        avatarDotClass: "bg-emerald-500",
        pillClass: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
        headerPillClass:
          "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
      };
    case "idle":
      return {
        label: "Boşta",
        dotClass: "bg-amber-400",
        avatarDotClass: "bg-amber-500",
        pillClass: "border-amber-500/20 bg-amber-500/10 text-amber-400",
        headerPillClass: "border-amber-500/20 bg-amber-500/10 text-amber-300",
      };
    case "dnd":
      return {
        label: "Rahatsız Etmeyin",
        dotClass: "bg-rose-500",
        avatarDotClass: "bg-rose-500",
        pillClass: "border-rose-500/20 bg-rose-500/10 text-rose-400",
        headerPillClass: "border-rose-500/20 bg-rose-500/10 text-rose-300",
      };
    case "offline":
    default:
      return {
        label: "Çevrimdışı",
        dotClass: "bg-zinc-500",
        avatarDotClass: "bg-zinc-600",
        pillClass: "border-zinc-500/20 bg-zinc-500/10 text-zinc-400",
        headerPillClass: "border-white/10 bg-white/5 text-zinc-400",
      };
  }
}

interface DiscordContextType {
  presence: CleanDiscordPresence;
  statusInfo: DiscordStatusInfo;
}

const defaultPresence: CleanDiscordPresence = {
  success: true,
  status: "offline",
  username: bioConfig.discordUsername,
  globalName: bioConfig.name,
  avatarUrl: bioConfig.avatar,
  badges: [],
  customStatus: "Esenlikler",
  customStatusEmoji: {
    name: "UwU",
    id: "1000273728426496010",
    animated: false,
  },
  isBotConnected: false,
  isMonitored: false,
};

const DiscordContext = createContext<DiscordContextType>({
  presence: defaultPresence,
  statusInfo: getDiscordStatusInfo("offline"),
});

export const DiscordProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [presence, setPresence] = useState<CleanDiscordPresence>(defaultPresence);

  useEffect(() => {
    let isMounted = true;

    const fetchPresence = async () => {
      try {
        const res = await fetch(
          `/api/discord?id=${bioConfig.discordUserId || bioConfig.discordUsername}`
        );
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json && json.success) {
            setPresence(json);
          }
        }
      } catch {}
    };

    fetchPresence();
    const interval = setInterval(fetchPresence, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const statusInfo = getDiscordStatusInfo(presence.status || "offline");

  return (
    <DiscordContext.Provider value={{ presence, statusInfo }}>
      {children}
    </DiscordContext.Provider>
  );
};

export const useDiscord = () => useContext(DiscordContext);
