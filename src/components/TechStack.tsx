"use client";

import React from "react";
import { bioConfig } from "@/config/bio";
import { Code2, Cpu } from "lucide-react";

export const TechStack: React.FC = () => {
  return (
    <div className="rounded-3xl glass-panel p-5 sm:p-6">
      <div className="flex items-center gap-2 pb-4 border-b border-white/5">
        <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
          <Code2 className="w-4 h-4" />
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Yetenekler & Teknolojiler
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {bioConfig.skills.map((skill, index) => (
          <span
            key={index}
            className="group px-3 py-1.5 rounded-xl glass-pill text-xs font-medium text-zinc-300 hover:text-white hover:border-indigo-500/40 hover:bg-indigo-500/10 transition-all duration-200 cursor-default flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400/60 group-hover:bg-indigo-400 transition-colors" />
            {skill}
          </span>
        ))}
      </div>
    </div>
  );
};

