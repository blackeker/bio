"use client";

import React, { useState, useEffect, useRef } from "react";
import { soundEffects } from "@/lib/sounds";
import { bioConfig } from "@/config/bio";
import {
  Terminal,
  Search,
  ExternalLink,
  Copy,
  Check,
  Music,
  Send,
  Sparkles,
  X,
  Code,
  Laptop,
} from "lucide-react";

interface CommandItem {
  id: string;
  title: string;
  description: string;
  category: "Navigasyon" | "İletişim" | "Eğlence" | "Müzik";
  icon: React.ElementType;
  action: () => void;
  shortcut?: string;
}

interface CommandPaletteProps {
  onOpenMessage: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ onOpenMessage }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [terminalOutput, setTerminalOutput] = useState<string | null>(null);
  const [isMatrixActive, setIsMatrixActive] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setSearch("");
            setTerminalOutput(null);
          }
          return !prev;
        });
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Matrix Rain Canvas Animation (Easter Egg)
  useEffect(() => {
    if (!isMatrixActive) return;

    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const chars = "0123456789ABCDEF@#$%&*+-/<>~";
    const fontSize = 14;
    const columns = Math.floor(width / fontSize);
    const drops = Array(columns).fill(1);

    let animationId: number;

    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.06)";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#00FF66";
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [isMatrixActive]);

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback
    }
  };

  const commands: CommandItem[] = [
    {
      id: "projects",
      title: "GitHub Projeleri",
      description: `@${bioConfig.githubUsername} profilindeki repoları görüntüle`,
      category: "Navigasyon",
      icon: Code,
      action: () => {
        window.open(`https://github.com/${bioConfig.githubUsername}`, "_blank");
        setIsOpen(false);
      },
      shortcut: "GH",
    },
    {
      id: "message",
      title: "İletişime Geç",
      description: "Doğrudan mesaj ve iş birliği talebi gönder",
      category: "İletişim",
      icon: Send,
      action: () => {
        setIsOpen(false);
        onOpenMessage();
      },
      shortcut: "MSG",
    },
    {
      id: "copy-discord",
      title: "Discord Adresini Kopyala",
      description: "blackeker kullanıcı adını panoya kopyalar",
      category: "İletişim",
      icon: Copy,
      action: () => {
        copyToClipboard("blackeker", "discord");
      },
    },
    {
      id: "copy-email",
      title: "E-posta Adresini Kopyala",
      description: "kaymazy3@gmail.com adresini panoya kopyalar",
      category: "İletişim",
      icon: Copy,
      action: () => {
        copyToClipboard("kaymazy3@gmail.com", "email");
      },
    },
    {
      id: "neofetch",
      title: "neofetch",
      description: "Blackeker sistem bilgilerini terminal tarzında gösterir",
      category: "Eğlence",
      icon: Laptop,
      action: () => {
        setTerminalOutput(`
        /\\        OS: Blackeker Linux x86_64
       /  \\       Host:  (@blackeker)
      /\\   \\      Role: Student & Software Developer
     /      \\     Uptime: Since 2008
    /   ,,   \\    Stack: C++, Python, TypeScript, React, Next.js
   /   |  |  -\\   Sound: Web Audio API Synthesizer
  /_-''    ''-_\\  Location: ${bioConfig.location} (GMT+3)
        `);
      },
      shortcut: "SYS",
    },
    {
      id: "matrix",
      title: isMatrixActive ? "matrix off (Yağmuru Kapat)" : "matrix on (Yeşil Yağmuru Başlat)",
      description: "Ekrana gizli hacker matrix dijital yağmur efekti patlatır",
      category: "Eğlence",
      icon: Terminal,
      action: () => {
        setIsMatrixActive((prev) => !prev);
        setIsOpen(false);
      },
      shortcut: "MAT",
    },
  ];

  const filteredCommands = commands.filter((cmd) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.description.toLowerCase().includes(q) ||
      cmd.id.toLowerCase().includes(q)
    );
  });

  return (
    <>
      {/* Matrix Canvas Layer (When Active) */}
      {isMatrixActive && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <canvas ref={matrixCanvasRef} className="w-full h-full opacity-80" />
          <button
            onClick={() => {
              soundEffects.pop();
              setIsMatrixActive(false);
            }}
            className="fixed top-6 right-6 pointer-events-auto bg-black/80 border border-emerald-500/50 text-emerald-400 px-3.5 py-1.5 rounded-full text-xs font-mono hover:bg-emerald-950/40 transition-all flex items-center gap-1.5 shadow-lg backdrop-blur-md"
          >
            <X className="w-3.5 h-3.5" /> Matrix Kapat
          </button>
        </div>
      )}

      {/* Floating Trigger Button (Bottom-Right) */}
      <button
        onClick={() => {
          soundEffects.pop();
          setIsOpen(true);
        }}
        className="fixed bottom-5 right-5 z-40 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white px-3 py-1.5 rounded-full border border-white/10 hover:border-white/20 text-xs font-mono flex items-center gap-2 backdrop-blur-md shadow-lg transition-all hover:scale-105 active:scale-95"
      >
        <Terminal className="w-3.5 h-3.5 text-zinc-400" />
        <span className="hidden sm:inline">Komutlar</span>
        <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-white/10 text-zinc-300">
          ⌘K
        </kbd>
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg bg-[#0e0e13] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Header */}
            <div className="flex items-center px-4 py-3.5 border-b border-white/10 gap-3">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setTerminalOutput(null);
                }}
                placeholder="Komut yazın veya arayın... (örn: projects, matrix, neofetch)"
                className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
              <button
                onClick={() => {
                            setIsOpen(false);
                }}
                className="text-zinc-500 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Terminal Output Display */}
            {terminalOutput && (
              <div className="p-4 bg-black/60 border-b border-white/10 font-mono text-xs text-emerald-400 whitespace-pre leading-tight overflow-x-auto">
                {terminalOutput}
              </div>
            )}

            {/* Command List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-xs">
                  Eşleşen komut bulunamadı. <br />
                  <span className="text-zinc-400">`neofetch`</span> veya{" "}
                  <span className="text-zinc-400">`matrix`</span> yazmayı deneyin.
                </div>
              ) : (
                filteredCommands.map((cmd) => {
                  const Icon = cmd.icon;
                  const isCopied = copiedKey && cmd.id.includes(copiedKey);

                  return (
                    <button
                      key={cmd.id}
                      onClick={() => {
                                        cmd.action();
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-white/10 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-white/5 group-hover:bg-white/10 text-zinc-400 group-hover:text-white transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-white flex items-center gap-2">
                            {cmd.title}
                            {isCopied && (
                              <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                                <Check className="w-3 h-3" /> Kopyalandı
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 group-hover:text-zinc-400 line-clamp-1">
                            {cmd.description}
                          </div>
                        </div>
                      </div>

                      {cmd.shortcut && (
                        <kbd className="px-2 py-0.5 text-[10px] font-mono rounded bg-white/5 border border-white/10 text-zinc-400 group-hover:text-zinc-200">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-2.5 px-4 bg-white/[0.02] border-t border-white/5 text-[11px] text-zinc-500 flex items-center justify-between font-mono">
              <div className="flex items-center gap-3">
                <span>ESC Kapat</span>
                <span>•</span>
                <span>Enter Çalıştır</span>
              </div>
              <div className="text-[10px] text-zinc-600">@blackeker v1.0</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

