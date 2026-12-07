"use client";

import React, { useEffect, useState } from "react";
import { FolderGit2, ExternalLink, Star, GitFork } from "lucide-react";

interface LanguageItem {
  name: string;
  percentage: number;
  color: string;
}

interface RepoItem {
  name: string;
  description: string;
  url: string;
  stars: number;
  forks?: number;
  language: string;
}

export const ProjectsSection: React.FC = () => {
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [languages, setLanguages] = useState<LanguageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchGitHub = async () => {
      try {
        const res = await fetch("/api/github");
        if (!res.ok) throw new Error("Fetch failed");
        const data = await res.json();
        if (isMounted) {
          if (data.repos) setRepos(data.repos.slice(0, 3));
          if (data.languages) setLanguages(data.languages);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchGitHub();
    return () => { isMounted = false; };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {/* Language Breakdown Bar */}
      {languages.length > 0 && (
        <div className="glass-card glass-card-hover card-shine p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider text-[11px]">GitHub Dil Dağılımı</span>
            <span className="font-mono text-[10px] text-zinc-500">Açık Kaynak Kodlar</span>
          </div>

          {/* Multi-segmented Progress Bar */}
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-white/5">
            {languages.map((lang, idx) => (
              <div
                key={idx}
                style={{
                  width: `${lang.percentage}%`,
                  backgroundColor: lang.color,
                }}
                title={`${lang.name}: ${lang.percentage}%`}
                className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
              />
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400 pt-1">
            {languages.map((lang, idx) => (
              <div key={idx} className="flex items-center gap-1.5 font-mono text-[11px]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: lang.color }}
                />
                <span className="text-zinc-300 font-medium">{lang.name}</span>
                <span className="text-zinc-500">{lang.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured Repos */}
      <div className="glass-card glass-card-hover card-shine p-5 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-white/5">
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-4 h-4 text-zinc-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Öne Çıkan Depolar
            </span>
          </div>
          <a
            href="https://github.com/blackeker?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1"
          >
            <span>Tümü</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-zinc-500">Depolar yükleniyor...</div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {repos.map((repo, idx) => (
              <a
                key={idx}
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-3.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/[0.06] hover:border-violet-300/20 transition-all duration-200 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-white group-hover:text-zinc-300 transition-colors">
                    {repo.name}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500">
                    {repo.stars > 0 && (
                      <span className="flex items-center gap-1 text-amber-400">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{repo.stars}</span>
                      </span>
                    )}
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400" />
                  </div>
                </div>

                <p className="mt-1 text-xs text-zinc-400 line-clamp-1">
                  {repo.description}
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-zinc-400 border border-white/5">
                    {repo.language}
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
