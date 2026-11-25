"use client";

import React, { useState, useEffect } from "react";
import { Heart, Sparkles } from "lucide-react";

interface ReactionDef {
  id: string;
  emoji: string;
  label: string;
}

const REACTIONS: ReactionDef[] = [
  { id: "fire", emoji: "🔥", label: "Ateş" },
  { id: "rocket", emoji: "🚀", label: "Roket" },
  { id: "coffee", emoji: "☕", label: "Kahve" },
  { id: "code", emoji: "💻", label: "Kod" },
  { id: "heart", emoji: "🖤", label: "Obsidyen" },
];

export const ReactionsBar: React.FC = () => {
  const [counts, setCounts] = useState<Record<string, number>>({
    fire: 142,
    rocket: 89,
    coffee: 64,
    code: 118,
    heart: 95,
  });
  const [userClicked, setUserClicked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Fetch initial counts
    fetch("/api/reactions")
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data === "object") {
          setCounts((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});

    // Read local clicks
    try {
      const saved = localStorage.getItem("user_reactions");
      if (saved) {
        setUserClicked(JSON.parse(saved));
      }
    } catch {}
  }, []);

  const handleReact = async (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    // Optimistic count update
    setCounts((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));

    const updatedClicked = { ...userClicked, [id]: true };
    setUserClicked(updatedClicked);
    try {
      localStorage.setItem("user_reactions", JSON.stringify(updatedClicked));
    } catch {}

    // Send to backend API
    try {
      await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: id }),
      });
    } catch {}
  };

  return (
    <div className="glass-card card-shine p-4 flex flex-col sm:flex-row items-center justify-between gap-3 relative overflow-hidden">
      <div className="flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
        <span className="text-xs font-semibold text-zinc-300">
          Ziyaretçi Reaksiyonları
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {REACTIONS.map((item) => {
          const isSelected = !!userClicked[item.id];
          return (
            <button
              key={item.id}
              onClick={(e) => handleReact(e, item.id)}
              title={item.label}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border transition-all active:scale-95 ${
                isSelected
                  ? "bg-white/15 border-white/20 text-white shadow-sm"
                  : "bg-white/[0.03] border-white/5 text-zinc-400 hover:border-white/15 hover:text-zinc-200"
              }`}
            >
              <span>{item.emoji}</span>
              <span className="text-[11px] font-semibold">{counts[item.id] || 0}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

