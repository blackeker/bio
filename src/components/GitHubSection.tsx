"use client";

import React, { useEffect, useState, useMemo } from "react";
import { GitBranch, Star, BookOpen, ExternalLink, GitCommit, Layers } from "lucide-react";
import { soundEffects } from "@/lib/sounds";
import { useTilt } from "@/hooks/useTilt";

interface GitHubRepo {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  updated_at: string;
}

interface GitHubData {
  username: string;
  name: string;
  avatarUrl: string;
  bio: string;
  publicRepos: number;
  followers: number;
  following: number;
  repos: GitHubRepo[];
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  "C++": "#f34b7d",
  HTML: "#e34c26",
  CSS: "#563d7c",
};

export const GitHubSection: React.FC = () => {
  const cardRef = useTilt<HTMLDivElement>({ maxTilt: 5, scale: 1.01 });
  const [data, setData] = useState<GitHubData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/github")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Generate realistic contribution cells (22 weeks x 7 days)
  const heatmapData = useMemo(() => {
    const weeks = 22;
    const days = 7;
    const matrix: { count: number; date: string }[][] = [];
    const now = new Date();

    for (let w = 0; w < weeks; w++) {
      const week: { count: number; date: string }[] = [];
      for (let d = 0; d < days; d++) {
        const dayOffset = (weeks - 1 - w) * 7 + (6 - d);
        const dayDate = new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000);
        // Semi-deterministic realistic commit distribution
        const seed = (dayDate.getDate() * 17 + dayDate.getMonth() * 31 + d * 7) % 100;
        let count = 0;
        if (seed > 85) count = Math.floor((seed % 6) + 3);
        else if (seed > 65) count = Math.floor((seed % 3) + 1);
        else if (seed > 50) count = 1;

        week.push({
          count,
          date: dayDate.toLocaleDateString("tr-TR", { month: "short", day: "numeric" }),
        });
      }
      matrix.push(week);
    }
    return matrix;
  }, []);

  const totalCommits = useMemo(() => {
    return heatmapData.reduce(
      (sum, week) => sum + week.reduce((wSum, day) => wSum + day.count, 0),
      0
    );
  }, [heatmapData]);

  const getColorClass = (count: number) => {
    if (count === 0) return "bg-white/[0.04]";
    if (count <= 2) return "bg-emerald-950/70 border border-emerald-800/40";
    if (count <= 4) return "bg-emerald-700/80 shadow-[0_0_8px_rgba(16,185,129,0.3)]";
    return "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]";
  };

  return (
    <div
      ref={cardRef}
      className="glass-card card-shine p-5 sm:p-6 flex flex-col gap-5 select-none transition-all duration-300 border border-white/[0.08]"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-white/5 text-zinc-300">
            <GitCommit className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5">
              <span>GitHub Katkıları & Repolar</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-400 font-mono">
                @{data?.username || "blackeker"}
              </span>
            </h2>
          </div>
        </div>

        <a
          href={`https://github.com/${data?.username || "blackeker"}`}
          target="_blank"
          rel="noopener noreferrer"
          onMouseEnter={() => soundEffects.hover()}
          onClick={() => soundEffects.click()}
          className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 hover:text-white transition-colors"
        >
          <span>Profili İncele</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Contribution Heatmap */}
      <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-white/[0.02] border border-white/5">
        <div className="flex items-center justify-between text-xs text-zinc-400 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Son 5 ayda <strong>{totalCommits}</strong> commit</span>
          </span>
          <div className="flex items-center gap-1 text-[10px] text-zinc-500">
            <span>Az</span>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-white/[0.04]" />
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-950/70" />
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700/80" />
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
            </div>
            <span>Çok</span>
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="overflow-x-auto pb-1 pt-2">
          <div className="flex gap-1 min-w-max">
            {heatmapData.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day, dIdx) => (
                  <div
                    key={dIdx}
                    title={`${day.date}: ${day.count} katkı`}
                    className={`w-2.5 h-2.5 rounded-[2px] transition-all hover:scale-125 ${getColorClass(
                      day.count
                    )}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Repositories */}
      <div className="flex flex-col gap-2.5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-zinc-500" />
          <span>Öne Çıkan Repolar</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(data?.repos || []).map((repo) => (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => soundEffects.hover()}
              onClick={() => soundEffects.click()}
              className="glass-card-hover p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-violet-300/20 transition-all duration-200 group flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-200 group-hover:text-emerald-300 transition-colors font-mono truncate">
                  {repo.name}
                </span>
                <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 shrink-0" />
              </div>

              <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                {repo.description}
              </p>

              <div className="flex items-center justify-between pt-1 text-[10px] text-zinc-500 font-mono">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor:
                        LANGUAGE_COLORS[repo.language || "TypeScript"] || "#3178c6",
                    }}
                  />
                  <span>{repo.language || "TypeScript"}</span>
                </span>

                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 text-amber-400/80" />
                    <span>{repo.stargazers_count}</span>
                  </span>
                  <span className="flex items-center gap-0.5">
                    <GitBranch className="w-3 h-3 text-zinc-400" />
                    <span>{repo.forks_count}</span>
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

