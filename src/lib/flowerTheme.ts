export type FlowerTheme = "blue" | "violet" | "amber" | "rose";

export interface ThemeTokens {
  id: FlowerTheme;
  label: string;
  swatch: string;
  accentText: string;
  mutedAccentText: string;
  borderAccent: string;
  surfaceTint: string;
  btnPrimary: string;
  dot: string;
  barFill: string;
  badgeBg: string;
  focusRing: string;
  clearRgb: [number, number, number];
}

export const FLOWER_THEMES: ThemeTokens[] = [
  {
    id: "blue",
    label: "Buz Mavisi",
    swatch: "#7dd3fc",
    accentText: "text-sky-200",
    mutedAccentText: "text-sky-300/65",
    borderAccent: "border-sky-300/25",
    surfaceTint: "bg-sky-400/[0.07] border-sky-300/15 text-sky-100",
    btnPrimary: "bg-sky-100 text-zinc-950 hover:bg-white",
    dot: "bg-sky-300",
    barFill: "bg-sky-300",
    badgeBg: "bg-sky-300/10 border-sky-300/20 text-sky-200",
    focusRing: "focus:border-sky-300/45",
    clearRgb: [0.022, 0.026, 0.036],
  },
  {
    id: "violet",
    label: "Gece Lavantası",
    swatch: "#c4b5fd",
    accentText: "text-violet-200",
    mutedAccentText: "text-violet-300/65",
    borderAccent: "border-violet-300/25",
    surfaceTint: "bg-violet-400/[0.07] border-violet-300/15 text-violet-100",
    btnPrimary: "bg-violet-100 text-zinc-950 hover:bg-white",
    dot: "bg-violet-300",
    barFill: "bg-violet-300",
    badgeBg: "bg-violet-300/10 border-violet-300/20 text-violet-200",
    focusRing: "focus:border-violet-300/45",
    clearRgb: [0.027, 0.022, 0.036],
  },
  {
    id: "amber",
    label: "Altın Kehribar",
    swatch: "#fcd34d",
    accentText: "text-amber-200",
    mutedAccentText: "text-amber-300/65",
    borderAccent: "border-amber-300/25",
    surfaceTint: "bg-amber-400/[0.07] border-amber-300/15 text-amber-100",
    btnPrimary: "bg-amber-100 text-zinc-950 hover:bg-white",
    dot: "bg-amber-300",
    barFill: "bg-amber-300",
    badgeBg: "bg-amber-300/10 border-amber-300/20 text-amber-200",
    focusRing: "focus:border-amber-300/45",
    clearRgb: [0.032, 0.026, 0.02],
  },
  {
    id: "rose",
    label: "Kızıl Sakura",
    swatch: "#fda4af",
    accentText: "text-rose-200",
    mutedAccentText: "text-rose-300/65",
    borderAccent: "border-rose-300/25",
    surfaceTint: "bg-rose-400/[0.07] border-rose-300/15 text-rose-100",
    btnPrimary: "bg-rose-100 text-zinc-950 hover:bg-white",
    dot: "bg-rose-300",
    barFill: "bg-rose-300",
    badgeBg: "bg-rose-300/10 border-rose-300/20 text-rose-200",
    focusRing: "focus:border-rose-300/45",
    clearRgb: [0.033, 0.021, 0.027],
  },
];

export const THEME_BY_ID: Record<FlowerTheme, ThemeTokens> = {
  blue: FLOWER_THEMES[0],
  violet: FLOWER_THEMES[1],
  amber: FLOWER_THEMES[2],
  rose: FLOWER_THEMES[3],
};

// Natural default palette index for each scene object:
// 0: Zambak -> Buz Mavisi (0), 1: Gül -> Kızıl Sakura (3), 2: Ayçiçeği -> Altın Kehribar (2),
// 3: Sakura -> Gece Lavantası (1), 4: Kristal -> Buz Mavisi (0),
// 5: Orbit -> Gece Lavantası (1), 6: Galaksi -> Altın Kehribar (2)
export const SPECIES_DEFAULT_PALETTE = [0, 3, 2, 1, 0, 1, 2] as const;
