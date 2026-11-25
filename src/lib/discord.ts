import fs from "fs";
import path from "path";

/**
 * Direct Discord API Client using Discord Bot Token.
 * Fetches user profile, avatar, banners, badges, clan tag, Discord Nitro display name styles,
 * and server role gradients.
 */

export interface DiscordDisplayNameStyles {
  font_id: number;
  effect_id: number;
  colors: number[];
}

export interface DiscordClan {
  identity_guild_id?: string;
  identity_enabled?: boolean;
  tag: string;
  badge: string;
}

export interface DiscordRole {
  id: string;
  name: string;
  position: number;
  color: number;
  colors?: {
    primary_color: number;
    secondary_color?: number | null;
    tertiary_color?: number | null;
  } | null;
}

export interface DiscordUserResponse {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
  avatar_decoration_data?: {
    asset: string;
    sku_id: string;
  } | null;
  discriminator: string;
  public_flags: number;
  banner: string | null;
  banner_color: string | null;
  accent_color: number | null;
  bio?: string | null;
  clan?: DiscordClan | null;
  display_name_styles?: DiscordDisplayNameStyles | null;
}

export interface DiscordGuildMemberResponse {
  user?: DiscordUserResponse;
  nick?: string | null;
  avatar?: string | null;
  roles: string[];
  joined_at: string;
  premium_since?: string | null;
}

export interface FormattedDisplayNameStyles {
  fontId: number;
  fontFamily: string;
  effectId: number;
  effectName: string;
  colors: string[]; // e.g. ['#2c2c2c', '#535353', ...]
}

export interface CustomGradientColors {
  color1: string;
  color2: string;
  color3: string;
}

export interface FormattedDiscordData {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl: string | null;
  bannerColor: string | null;
  accentColor: string | null;
  badges: string[];
  clanTag: string | null;
  clanBadgeUrl: string | null;
  displayNameStyles: FormattedDisplayNameStyles | null;
  customGradientColors: CustomGradientColors | null;
  bio: string | null;
  badgeItems?: { id: string; description?: string; iconUrl: string }[];
  isBooster: boolean;
  joinedAt: string | null;
  isBotConnected: boolean;
}

export const DISCORD_FONTS: Record<number, { name: string; family: string; googleFont?: string }> = {
  1: { name: "Bangers", family: "'Bangers', cursive", googleFont: "Bangers" },
  2: { name: "BioRhyme", family: "'BioRhyme', serif", googleFont: "BioRhyme:wght@700;800" },
  3: { name: "Sakura", family: "'Cherry Bomb One', cursive", googleFont: "Cherry+Bomb+One" },
  4: { name: "Jellybean", family: "'Chicle', cursive", googleFont: "Chicle" },
  5: { name: "Compagnon", family: "'Compagnon', serif" },
  6: { name: "Modern", family: "'MuseoModerno', cursive", googleFont: "MuseoModerno:wght@600;700;800" },
  7: { name: "Medieval", family: "'MedievalSharp', serif", googleFont: "MedievalSharp" },
  8: { name: "8Bit", family: "'Pixelify Sans', sans-serif", googleFont: "Pixelify+Sans:wght@600;700" },
  9: { name: "Ribes", family: "'Ribes', cursive" },
  10: { name: "Vampyre", family: "'Creepster', cursive", googleFont: "Creepster" },
  11: { name: "Default", family: "'gg sans', 'Noto Sans', sans-serif" },
  12: { name: "Tempo", family: "'Zilla Slab', serif", googleFont: "Zilla+Slab:wght@600;700" },
  13: { name: "Monkey Bars", family: "'Playpen Sans', cursive", googleFont: "Playpen+Sans:wght@600;700;800" },
  14: { name: "Mainframe", family: "'Orbitron', sans-serif", googleFont: "Orbitron:wght@600;700;800" },
  15: { name: "Headbang", family: "'New Rocker', 'gg sans', Arial, sans-serif", googleFont: "New+Rocker" },
  16: { name: "Journal", family: "'Kalam', cursive", googleFont: "Kalam:wght@600;700" },
};

export const DISCORD_EFFECTS: Record<number, string> = {
  1: "SOLID",
  2: "GRADIENT",
  3: "NEON",
  4: "TOON",
  5: "POP",
  6: "GLOW",
  7: "PRISM",
  8: "GUMMY",
};

export const parseDiscordBadges = (flags: number = 0): string[] => {
  const badges: string[] = [];
  if (flags & (1 << 0)) badges.push("Discord Staff");
  if (flags & (1 << 1)) badges.push("Partnered Server Owner");
  if (flags & (1 << 2)) badges.push("HypeSquad Events");
  if (flags & (1 << 3)) badges.push("Bug Hunter Level 1");
  if (flags & (1 << 6)) badges.push("HypeSquad Bravery");
  if (flags & (1 << 7)) badges.push("HypeSquad Brilliance");
  if (flags & (1 << 8)) badges.push("HypeSquad Balance");
  if (flags & (1 << 9)) badges.push("Early Supporter");
  if (flags & (1 << 14)) badges.push("Bug Hunter Level 2");
  if (flags & (1 << 17)) badges.push("Early Verified Bot Developer");
  if (flags & (1 << 18)) badges.push("Discord Certified Moderator");
  if (flags & (1 << 22)) badges.push("Active Developer");
  return badges;
};

const intToHex = (colorInt: number): string => {
  return `#${colorInt.toString(16).padStart(6, "0")}`;
};

export const fetchDiscordUserDirect = async (
  userId: string
): Promise<FormattedDiscordData | null> => {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!botToken) {
    return null;
  }

  try {
    // 1. Fetch User Object
    const userRes = await fetch(`https://discord.com/api/v10/users/${userId}`, {
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
        "User-Agent": "DiscordBot (https://github.com/blackeker, 1.0.0)",
      },
      next: { revalidate: 30 },
    });

    if (!userRes.ok) {
      console.error(`Discord API error: ${userRes.status} ${userRes.statusText}`);
      return null;
    }

    const userData: DiscordUserResponse = await userRes.json();

    // 2. Fetch Guild Member Object and Roles if guildId is available
    let memberData: DiscordGuildMemberResponse | null = null;
    let customGradientColors: CustomGradientColors | null = null;

    if (guildId) {
      try {
        const [memberRes, rolesRes] = await Promise.all([
          fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`, {
            headers: {
              Authorization: `Bot ${botToken}`,
              "Content-Type": "application/json",
              "User-Agent": "DiscordBot (https://github.com/blackeker, 1.0.0)",
            },
            next: { revalidate: 30 },
          }),
          fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
            headers: {
              Authorization: `Bot ${botToken}`,
              "Content-Type": "application/json",
              "User-Agent": "DiscordBot (https://github.com/blackeker, 1.0.0)",
            },
            next: { revalidate: 60 },
          }),
        ]);

        if (memberRes.ok) {
          memberData = await memberRes.json();
        }

        if (rolesRes.ok && memberData?.roles?.length) {
          const roles: DiscordRole[] = await rolesRes.json();
          const userRoleIds = new Set(memberData.roles);
          const userRoles = roles.filter((r) => userRoleIds.has(r.id));
          userRoles.sort((a, b) => b.position - a.position);

          // Find highest role with colors
          const highestColorRole = userRoles.find(
            (r) => (r.colors && r.colors.primary_color) || (r.color && r.color !== 0)
          );

          if (highestColorRole) {
            if (highestColorRole.colors?.primary_color) {
              const c1 = intToHex(highestColorRole.colors.primary_color);
              const c2 = highestColorRole.colors.secondary_color
                ? intToHex(highestColorRole.colors.secondary_color)
                : c1;
              const c3 = highestColorRole.colors.tertiary_color
                ? intToHex(highestColorRole.colors.tertiary_color)
                : c1;
              customGradientColors = { color1: c1, color2: c2, color3: c3 };
            } else if (highestColorRole.color) {
              const hex = intToHex(highestColorRole.color);
              customGradientColors = { color1: hex, color2: hex, color3: hex };
            }
          }
        }
      } catch {}
    }

    // Build dynamic avatar URL (GIF if animated, otherwise PNG)
    const isAnimatedAvatar = userData.avatar?.startsWith("a_");
    const rawAvatarUrl = userData.avatar
      ? `https://cdn.discordapp.com/avatars/${userData.id}/${userData.avatar}.${isAnimatedAvatar ? "gif" : "png"}?size=256`
      : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(userData.id) >> 22n) % 6}.png`;
    const avatarUrl = isAnimatedAvatar
      ? `/api/avatar?url=${encodeURIComponent(rawAvatarUrl)}`
      : rawAvatarUrl;

    // Build dynamic banner URL
    const isAnimatedBanner = userData.banner?.startsWith("a_");
    const bannerUrl = userData.banner
      ? `https://cdn.discordapp.com/banners/${userData.id}/${userData.banner}.${isAnimatedBanner ? "gif" : "png"}?size=600`
      : null;

    const badges = parseDiscordBadges(userData.public_flags);

    // Parse Display Name Styles (Nitro dynamic font & effect)
    let displayNameStyles: FormattedDisplayNameStyles | null = null;
    if (userData.display_name_styles) {
      const font = DISCORD_FONTS[userData.display_name_styles.font_id] || DISCORD_FONTS[11];
      const effectName = DISCORD_EFFECTS[userData.display_name_styles.effect_id] || "UNKNOWN";
      const hexColors = (userData.display_name_styles.colors || []).map(intToHex);
      displayNameStyles = {
        fontId: userData.display_name_styles.font_id,
        fontFamily: font.family,
        effectId: userData.display_name_styles.effect_id,
        effectName,
        colors: hexColors,
      };

      // Fallback customGradientColors if not set from server roles
      if (!customGradientColors && hexColors.length >= 2) {
        customGradientColors = {
          color1: hexColors[0],
          color2: hexColors[1],
          color3: hexColors[2] || hexColors[0],
        };
      }
    }

    // Parse Clan Tag and Badge Icon
    const clanTag = userData.clan?.tag || null;
    let clanBadgeUrl: string | null = null;
    if (userData.clan?.badge) {
      const clanGuildId = userData.clan.identity_guild_id || guildId || "1430933377975849090";
      clanBadgeUrl = `https://cdn.discordapp.com/clan-badges/${clanGuildId}/${userData.clan.badge}.png`;
    }

    // Dynamic Bio & Badges Resolution via User Profile Token
    let dynamicBio = userData.bio || null;
    let badgeItems: { id: string; description?: string; iconUrl: string }[] = [];

    if (process.env.DISCORD_USER_TOKEN) {
      try {
        const profileRes = await fetch(`https://discord.com/api/v10/users/${userId}/profile`, {
          headers: {
            Authorization: process.env.DISCORD_USER_TOKEN,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          },
          next: { revalidate: 30 },
        });
        if (profileRes.ok) {
          const profileJson = await profileRes.json();
          dynamicBio = profileJson.user?.bio || profileJson.user_profile?.bio || dynamicBio;
          if (profileJson.badges && Array.isArray(profileJson.badges)) {
            badgeItems = profileJson.badges.map((b: any) => ({
              id: b.id,
              description: b.description,
              iconUrl: `https://cdn.discordapp.com/badge-icons/${b.icon}.png`,
            }));
          }
        }
      } catch {}
    }

    if (!dynamicBio) {
      try {
        const cachePath = path.join(process.cwd(), ".discord-cache.json");
        if (fs.existsSync(cachePath)) {
          const cacheData = JSON.parse(fs.readFileSync(cachePath, "utf8"));
          if (cacheData && cacheData.bio) {
            dynamicBio = cacheData.bio;
          }
        }
      } catch {}
    }

    if (!dynamicBio) {
      dynamicBio = "Beni Benden Aldığını Söylemiş Miydim?";
    }

    return {
      id: userData.id,
      username: userData.username,
      displayName: memberData?.nick || userData.global_name || userData.username,
      avatarUrl,
      bannerUrl,
      bannerColor: userData.banner_color,
      accentColor: userData.accent_color ? `#${userData.accent_color.toString(16).padStart(6, "0")}` : null,
      badges,
      badgeItems,
      clanTag,
      clanBadgeUrl,
      displayNameStyles,
      customGradientColors,
      bio: dynamicBio,
      isBooster: Boolean(memberData?.premium_since),
      joinedAt: memberData?.joined_at || null,
      isBotConnected: true,
    };
  } catch (error) {
    console.error("Failed to fetch Discord user:", error);
    return null;
  }
};
