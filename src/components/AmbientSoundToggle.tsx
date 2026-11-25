"use client";

import React, { useState, useEffect } from "react";
import { CloudRain, Volume2, VolumeX, Sparkles } from "lucide-react";
import { ambientSound } from "@/lib/ambientSound";
import { soundEffects } from "@/lib/sounds";

export const AmbientSoundToggle: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(35);
  const [showSlider, setShowSlider] = useState(false);

  const toggleSound = () => {
    soundEffects.click();
    const playing = ambientSound.toggle();
    setIsPlaying(playing);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    ambientSound.setVolume(val / 100);
  };

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={() => setShowSlider(true)}
      onMouseLeave={() => setShowSlider(false)}
    >
      <button
        onClick={toggleSound}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 text-xs font-mono ${
          isPlaying
            ? "bg-cyan-500/15 border-cyan-400/30 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.25)]"
            : "bg-white/5 hover:bg-white/10 border-white/10 text-zinc-400 hover:text-zinc-200"
        }`}
        title="Rahatlatıcı Yağmur Ambiyansı (Aç / Kapat)"
      >
        <CloudRain
          className={`w-3.5 h-3.5 ${
            isPlaying ? "text-cyan-400 animate-pulse" : "text-zinc-400"
          }`}
        />
        <span className="hidden sm:inline">
          {isPlaying ? "Yağmur Açık" : "Ambiyans"}
        </span>

        {isPlaying && (
          <div className="flex items-end gap-0.5 h-2.5 ml-0.5">
            <span className="w-0.5 bg-cyan-400 rounded-full animate-bounce h-1.5" style={{ animationDuration: "0.6s" }} />
            <span className="w-0.5 bg-cyan-400 rounded-full animate-bounce h-2.5" style={{ animationDuration: "0.8s", animationDelay: "150ms" }} />
            <span className="w-0.5 bg-cyan-400 rounded-full animate-bounce h-2" style={{ animationDuration: "0.7s", animationDelay: "300ms" }} />
          </div>
        )}
      </button>

      {/* Floating Volume Slider on Hover */}
      {showSlider && (
        <div className="absolute right-0 top-full mt-2 p-2.5 rounded-xl bg-[#0e0e13]/95 border border-white/15 backdrop-blur-xl shadow-2xl flex items-center gap-2 z-50 min-w-[140px] animate-in fade-in slide-in-from-top-1 duration-200">
          <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={handleVolumeChange}
            className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-[10px] font-mono text-zinc-400 w-6 text-right shrink-0">
            {volume}%
          </span>
        </div>
      )}
    </div>
  );
};

