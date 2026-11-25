"use client";

import React, { useState } from "react";
import {
  Code2,
  Terminal,
  Cpu,
  Layers,
  Sparkles,
} from "lucide-react";

interface SkillItem {
  name: string;
  category: "core" | "frameworks" | "tools";
  description: string;
  tag: string;
  color: string;
}

const skillsData: SkillItem[] = [];

export const SkillsSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<"all" | "core" | "frameworks" | "tools">("all");

  const filteredSkills =
    selectedCategory === "all"
      ? skillsData
      : skillsData.filter((s) => s.category === selectedCategory);

  return (
    <div className="glass-card card-shine p-6 relative overflow-hidden flex flex-col gap-5">
      {/* Header & Category Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-zinc-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Tech Stack & Yetenekler
          </h2>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg text-[11px] self-start sm:self-auto">
          {[
            { id: "all", label: "Tümü" },
            { id: "core", label: "Diller" },
            { id: "frameworks", label: "Web / Framework" },
            { id: "tools", label: "Araçlar" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setSelectedCategory(tab.id as typeof selectedCategory);
              }}
              className={`px-2.5 py-1 rounded-md transition-all font-medium ${
                selectedCategory === tab.id
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filteredSkills.map((skill) => (
          <div
            key={skill.name}
            className="group p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/15 hover:bg-white/[0.04] transition-all flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full transition-transform group-hover:scale-125"
                  style={{ backgroundColor: skill.color }}
                />
                <span className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">
                  {skill.name}
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 border border-white/5 group-hover:border-white/10">
                {skill.tag}
              </span>
            </div>

            <p className="text-[11px] text-zinc-500 leading-relaxed group-hover:text-zinc-400 transition-colors">
              {skill.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

