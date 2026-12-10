export interface SocialLink {
  name: string;
  username: string;
  url?: string;
  icon: "github" | "instagram" | "discord" | "mail";
  copyable?: boolean;
  copyValue?: string;
  color?: string;
}

export interface BioConfig {
  name: string;
  alias: string;
  githubUsername: string;
  discordUsername: string;
  discordUserId?: string;
  tagline: string;
  location: string;
  timezone: string;
  avatar: string;
  bio: string;
  status: {
    text: string;
    available: boolean;
  };
  socials: SocialLink[];
  skills: string[];
}

export const bioConfig: BioConfig = {
  name: "Blackeker",
  alias: "blackeker",
  githubUsername: "blackeker",
  discordUsername: "blackeker",
  discordUserId: "1123893835773263934",
  tagline: "Mekatronik Mühendisliği Öğrencisi",
  location: "Elazığ, Türkiye",
  timezone: "Europe/Istanbul",
  avatar: "/api/avatar?url=https%3A%2F%2Fcdn.discordapp.com%2Favatars%2F1123893835773263934%2Fa_9942b0858dac186eaeccd37516058df5.gif%3Fsize%3D256",
  bio: "Fırat Üniversitesi Mekatronik Mühendisliği 2. sınıf öğrencisiyim.",
  status: {
    text: "Aktif (Yazabilirsiniz)",
    available: true,
  },
  socials: [
    {
      name: "GitHub",
      username: "@blackeker",
      url: "https://github.com/blackeker",
      icon: "github",
      color: "from-zinc-700 to-zinc-900",
    },
    {
      name: "Instagram",
      username: "@gecici",
      url: "https://instagram.com/gecici",
      icon: "instagram",
      color: "from-pink-600 via-purple-600 to-amber-500",
    },
    {
      name: "Discord",
      username: "blackeker",
      icon: "discord",
      copyable: true,
      copyValue: "blackeker",
      color: "from-indigo-600 to-violet-800",
    },
    {
      name: "E-posta",
      username: "kaymazy3@gmail.com",
      url: "mailto:kaymazy3@gmail.com",
      icon: "mail",
      copyable: true,
      copyValue: "kaymazy3@gmail.com",
      color: "from-emerald-600 to-teal-800",
    },
  ],
  skills: [
    "AutoCAD 2D",
    "Matlab",
    "Git",
    "Node.js",
    "Next.js",
    "React.js",
    "Python",
    "C++",
  ],
};
