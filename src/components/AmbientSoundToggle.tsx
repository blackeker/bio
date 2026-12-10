"use client";

import React, { useState, useEffect } from "react";
import { CloudRain, Volume2 } from "lucide-react";
import { ambientSound } from "@/lib/ambientSound";
import { soundEffects } from "@/lib/sounds";
import { FlowerTheme, THEME_BY_ID } from "@/lib/flowerTheme";

interface AmbientSoundToggleProps {
  theme?: FlowerTheme;
}

export const AmbientSoundToggle: React.FC<AmbientSoundToggleProps> = ({ theme = "rose" }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(35);
  const [showSlider, setShowSlider] = useState(false);
  const activeTheme = THEME_BY_ID[theme];

  useEffect(() => {
    setIsPlaying(ambientSound.getIsPlaying());
    const syncState = () => setIsPlaying(ambientSound.getIsPlaying());
    window.addEventListener("ambient-sound-sync", syncState);
    return () => window.removeEventListener("ambient-sound-sync", syncState);
  }, []);

  const toggleSound = () => {
    soundEffects.click();
    const playing = ambientSound.toggle();
    setIsPlaying(playing);
    window.dispatchEvent(new Event("ambient-sound-sync"));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    ambientSound.setVolume(val / 100);
  };

  return (
    <div
      data-ui-panel
      className="relative flex items-center"
      onMouseEnter={() => setShowSlider(true)}
      onMouseLeave={() => setShowSlider(false)}
    >
      <button
        type="button"
        onClick={toggleSound}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
          isPlaying
            ? `${activeTheme.badgeBg}`
            : "bg-[#0d0d10]/88 hover:bg-white/[0.06] border-white/[0.08] text-zinc-400 hover:text-zinc-200"
        }`}
        title="Yağmur ambiyansı (Aç / Kapat)"
      >
        <CloudRain className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{isPlaying ? "Yağmur açık" : "Ambiyans"}</span>
        {isPlaying && <span className={`w-1.5 h-1.5 rounded-full ${activeTheme.dot}`} />}
      </button>

      {showSlider && (
        <div className="absolute right-0 bottom-full mb-2 p-2.5 rounded-xl bg-[#0c0c0f]/95 border border-white/[0.09] backdrop-blur-md shadow-2xl flex items-center gap-2.5 z-50 min-w-[152px]">
          <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={handleVolumeChange}
            aria-label="Ambiyans ses seviyesi"
            className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-200"
          />
          <span className="text-[11px] font-mono tabular-nums text-zinc-400 w-8 text-right shrink-0">
            {volume}%
          </span>
        </div>
      )}
    </div>
  );
};
