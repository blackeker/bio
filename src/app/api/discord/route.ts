import { NextRequest, NextResponse } from "next/server";
import { bioConfig } from "@/config/bio";
import { fetchDiscordUserDirect, FormattedDisplayNameStyles, CustomGradientColors } from "@/lib/discord";
import { getDiscordGatewayPresence, VoiceActivityData } from "@/lib/discordGateway";

export interface CleanDiscordPresence {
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

// Short-lived in-memory cache so bursts of visitors don't hammer Discord or the VPS.
const PRESENCE_CACHE_MS = 8000;
let presenceCache: { key: string; data: unknown; timestamp: number } | null = null;

function respond(key: string, data: unknown) {
  presenceCache = { key, data, timestamp: Date.now() };
  return NextResponse.json(data);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId =
    searchParams.get("id") ||
    process.env.DISCORD_USER_ID ||
    bioConfig.discordUserId ||
    "1123893835773263934";

  if (
    presenceCache &&
    presenceCache.key === userId &&
    Date.now() - presenceCache.timestamp < PRESENCE_CACHE_MS
  ) {
    return NextResponse.json(presenceCache.data);
  }

  // 1. Primary: Fetch 24/7 Live Presence from our VPS Dedicated Service
  const vpsPresenceUrl =
    process.env.DISCORD_PRESENCE_URL || "http://111.235.150.203/discord/";

  try {
    const vpsRes = await fetch(vpsPresenceUrl, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (vpsRes.ok) {
      const vpsData = await vpsRes.json();
      if (vpsData && vpsData.success) {
        // Ensure animated avatar loops infinitely via /api/avatar
        let finalAvatarUrl = vpsData.avatarUrl;
        if (
          finalAvatarUrl &&
          finalAvatarUrl.includes(".gif") &&
          !finalAvatarUrl.startsWith("/api/avatar")
        ) {
          finalAvatarUrl = `/api/avatar?url=${encodeURIComponent(finalAvatarUrl)}`;
        }

        const cleanResponse: CleanDiscordPresence = {
          success: true,
          status: vpsData.status || "offline",
          username: vpsData.username || bioConfig.discordUsername,
          globalName: vpsData.globalName || bioConfig.name,
          avatarUrl: finalAvatarUrl || bioConfig.avatar,
          bannerUrl: vpsData.bannerUrl,
          bannerColor: vpsData.bannerColor,
          clanTag: vpsData.clanTag,
          clanBadgeUrl: vpsData.clanBadgeUrl,
          displayNameStyles: vpsData.displayNameStyles,
          customGradientColors: vpsData.customGradientColors,
          badges: vpsData.badges || [],
          badgeItems: vpsData.badgeItems || [],
          isBooster: Boolean(vpsData.isBooster),
          bio: vpsData.bio || "Beni Benden Aldığını Söylemiş Miydim?",
          customStatus: vpsData.customStatus || "Esenlikler",
          customStatusEmoji: vpsData.customStatusEmoji || {
            name: "UwU",
            id: "1000273728426496010",
            animated: false,
          },
          activity: vpsData.activity || null,
          activities: vpsData.activities || [],
          voiceState: vpsData.voiceState || null,
          isStreaming: Boolean(vpsData.isStreaming),
          isBotConnected: true,
          isMonitored: true,
        };

        return respond(userId, cleanResponse);
      }
    }
  } catch {
    // VPS service unreachable or timeout, fallback to direct REST
  }

  // 2. Secondary fallback: Local Gateway presence (when running locally in Node.js)
  const gatewayPresence = getDiscordGatewayPresence();

  // 3. Direct Discord Bot REST API (for avatar, banner, server roles, bio)
  const directData = await fetchDiscordUserDirect(userId);

  // Status and Custom Activity
  const status: "online" | "idle" | "dnd" | "offline" = gatewayPresence?.status || "offline";
  const customStatus = gatewayPresence?.customStatus || null;
  const customStatusEmoji = gatewayPresence?.customStatusEmoji || null;
  const activities = (gatewayPresence?.activities as CleanDiscordPresence["activities"]) ||
    (gatewayPresence?.activity ? [gatewayPresence.activity] : []);
  const activity = activities[0] || gatewayPresence?.activity || null;
  const isMonitored = Boolean(gatewayPresence);
  const voiceState: VoiceActivityData | null = gatewayPresence?.voiceState || null;
  const isStreaming = Boolean(gatewayPresence?.isStreaming || gatewayPresence?.activity?.type === 1);

  if (directData) {
    const presence: CleanDiscordPresence = {
      success: true,
      status,
      username: directData.username,
      globalName: directData.displayName,
      avatarUrl: directData.avatarUrl,
      bannerUrl: directData.bannerUrl,
      bannerColor: directData.bannerColor,
      clanTag: directData.clanTag,
      clanBadgeUrl: directData.clanBadgeUrl,
      displayNameStyles: directData.displayNameStyles,
      customGradientColors: directData.customGradientColors,
      badges: directData.badges || [],
      badgeItems: directData.badgeItems || [],
      isBooster: directData.isBooster,
      bio: directData.bio || "Beni Benden Aldığını Söylemiş Miydim?",
      customStatus: customStatus || "Esenlikler",
      customStatusEmoji: customStatusEmoji || { name: "UwU", id: "1000273728426496010", animated: false },
      activity,
      activities,
      voiceState,
      isStreaming,
      isBotConnected: true,
      isMonitored,
    };

    return respond(userId, presence);
  }

  // Fallback
  return respond(userId, {
    success: true,
    status: "offline",
    username: bioConfig.discordUsername,
    globalName: bioConfig.name,
    avatarUrl: bioConfig.avatar,
    bio: "Beni Benden Aldığını Söylemiş Miydim?",
    badges: [],
    customStatus: "Esenlikler",
    customStatusEmoji: { name: "UwU", id: "1000273728426496010", animated: false },
    isBotConnected: false,
    isMonitored: false,
  });
}
