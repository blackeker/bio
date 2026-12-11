"use client";

import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { soundEffects } from "@/lib/sounds";
import { ambientSound } from "@/lib/ambientSound";
import { bioConfig } from "@/config/bio";
import { FlowerTheme, THEME_BY_ID } from "@/lib/flowerTheme";
import {
  Terminal,
  Search,
  Copy,
  Check,
  Send,
  X,
  Code,
  Laptop,
  Flower2,
  Palette,
  CloudRain,
  RotateCcw,
  Pause,
  Play,
  User,
  Music2,
  GitBranch,
  LayoutGrid,
} from "lucide-react";

interface CommandItem {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  action: () => void;
  shortcut?: string;
}

interface CommandPaletteProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onOpenMessage: () => void;
  theme?: FlowerTheme;
  speciesName?: string;
  paletteLabel?: string;
  paused?: boolean;
  onCycleSpecies?: () => void;
  onCyclePalette?: () => void;
  onTogglePause?: () => void;
  onResetCamera?: () => void;
  onOpenSections?: () => void;
  onSelectHotspot?: (id: "profile" | "music" | "projects" | "github") => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen: controlledOpen,
  onOpenChange,
  onOpenMessage,
  theme = "rose",
  speciesName = "Zambak",
  paletteLabel = "Kızıl Sakura",
  paused = false,
  onCycleSpecies,
  onCyclePalette,
  onTogglePause,
  onResetCamera,
  onOpenSections,
  onSelectHotspot,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next);
    else setInternalOpen(next);
  };

  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [terminalOutput, setTerminalOutput] = useState<string | null>(null);
  const [isMatrixActive, setIsMatrixActive] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeTheme = THEME_BY_ID[theme];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!isOpen) {
          setSearch("");
          setTerminalOutput(null);
          setSelectedIndex(0);
          setIsOpen(true);
        } else {
          setIsOpen(false);
        }
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    if (isOpen) {
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  // Matrix Rain Canvas Easter Egg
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

      ctx.fillStyle = "#34d399";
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
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {}
  };

  const commands: CommandItem[] = [
    ...(onCycleSpecies
      ? [
          {
            id: "species",
            title: `Sahne nesnesini değiştir (${speciesName})`,
            description: "Çiçekler, kristal, orbit ve galaksi arasında geçiş yap",
            icon: Flower2,
            action: () => {
              onCycleSpecies();
              setIsOpen(false);
            },
            shortcut: "TÜR",
          },
        ]
      : []),
    ...(onCyclePalette
      ? [
          {
            id: "palette",
            title: `Renk paletini değiştir (${paletteLabel})`,
            description: "3B sahne ve arayüz vurgu rengini değiştir",
            icon: Palette,
            action: () => {
              onCyclePalette();
              setIsOpen(false);
            },
            shortcut: "RENK",
          },
        ]
      : []),
    ...(onTogglePause
      ? [
          {
            id: "pause",
            title: paused ? "Sahne hareketini başlat" : "Sahne hareketini duraklat",
            description: "3B nokta bulutu rüzgar akışını aç veya durdur",
            icon: paused ? Play : Pause,
            action: () => {
              onTogglePause();
              setIsOpen(false);
            },
            shortcut: "SPACE",
          },
        ]
      : []),
    ...(onResetCamera
      ? [
          {
            id: "reset-camera",
            title: "Kamera açısını sıfırla",
            description: "3B döndürme ve yakınlaştırmayı başlangıç konumuna getir",
            icon: RotateCcw,
            action: () => {
              onResetCamera();
              setIsOpen(false);
            },
            shortcut: "R",
          },
        ]
      : []),
    ...(onOpenSections
      ? [
          {
            id: "sections",
            title: "Tüm bölümleri aç",
            description: "Hakkımda, yetenekler, projeler ve bağlantılar tek panelde",
            icon: LayoutGrid,
            action: () => {
              onOpenSections();
              setIsOpen(false);
            },
            shortcut: "BÖL",
          },
        ]
      : []),
    {
      id: "ambient-rain",
      title: ambientSound.getIsPlaying()
        ? "Yağmur ambiyansını kapat"
        : "Yağmur ambiyansını başlat",
      description: "Web Audio ile üretilen sakinleştirici yağmur sesi",
      icon: CloudRain,
      action: () => {
        ambientSound.toggle();
        window.dispatchEvent(new Event("ambient-sound-sync"));
        setIsOpen(false);
      },
      shortcut: "SES",
    },
    ...(onSelectHotspot
      ? [
          {
            id: "spot-profile",
            title: "Profil ve canlı durum kartını aç",
            description: "Biyografi, yetenekler ve canlı Discord durumu",
            icon: User,
            action: () => {
              onSelectHotspot("profile");
              setIsOpen(false);
            },
            shortcut: "1",
          },
          {
            id: "spot-music",
            title: "Müzik kartını aç",
            description: "Anlık Spotify parçası ve şarkı sözü akışı",
            icon: Music2,
            action: () => {
              onSelectHotspot("music");
              setIsOpen(false);
            },
            shortcut: "2",
          },
          {
            id: "spot-projects",
            title: "Öne çıkan projeleri göster",
            description: "GitHub üzerindeki güncel açık kaynak depolar",
            icon: Code,
            action: () => {
              onSelectHotspot("projects");
              setIsOpen(false);
            },
            shortcut: "3",
          },
          {
            id: "spot-github",
            title: "GitHub özetini göster",
            description: "Dil dağılımı ve profil istatistikleri",
            icon: GitBranch,
            action: () => {
              onSelectHotspot("github");
              setIsOpen(false);
            },
            shortcut: "4",
          },
        ]
      : []),
    {
      id: "message",
      title: "İletişim formunu aç",
      description: "Doğrudan mesaj veya iş birliği notu gönder",
      icon: Send,
      action: () => {
        setIsOpen(false);
        onOpenMessage();
      },
      shortcut: "MSG",
    },
    {
      id: "copy-discord",
      title: "Discord kullanıcı adını kopyala",
      description: `${bioConfig.discordUsername} adresini panoya kopyalar`,
      icon: Copy,
      action: () => copyToClipboard(bioConfig.discordUsername, "discord"),
    },
    {
      id: "copy-email",
      title: "E-posta adresini kopyala",
      description: "kaymazy3@gmail.com adresini panoya kopyalar",
      icon: Copy,
      action: () => copyToClipboard("kaymazy3@gmail.com", "email"),
    },
    {
      id: "neofetch",
      title: "neofetch",
      description: "Sistem ve geliştirici özetini terminal görünümünde aç",
      icon: Laptop,
      action: () => {
        setTerminalOutput(
          [
            `  /\\        kullanıcı : ${bioConfig.name} (@${bioConfig.githubUsername})`,
            ` /  \\       bölüm     : Fırat Üni. Mekatronik Mühendisliği`,
            `/ /\\ \\      konum     : ${bioConfig.location}`,
            `\\ \\/ /      yığın     : ${bioConfig.skills.join(", ")}`,
            ` \\  /       motor     : Prosedürel WebGL Nokta Bulutu + Web Audio`,
          ].join("\n")
        );
      },
      shortcut: "SYS",
    },
    {
      id: "matrix",
      title: isMatrixActive ? "Matrix yağmurunu kapat" : "Matrix dijital yağmurunu başlat",
      description: "Gizli terminal ekran katmanını değiştirir",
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

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredCommands.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => (i + 1) % filteredCommands.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => (i - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredCommands[selectedIndex] || filteredCommands[0];
      target?.action();
    }
  };

  return (
    <>
      {isMatrixActive && (
        <div data-ui-panel className="fixed inset-0 z-50 pointer-events-none">
          <canvas ref={matrixCanvasRef} className="w-full h-full opacity-75" />
          <button
            type="button"
            onClick={() => {
              soundEffects.pop();
              setIsMatrixActive(false);
            }}
            className="fixed top-6 right-6 pointer-events-auto bg-[#0c0c0f]/90 border border-emerald-400/35 text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-mono hover:bg-emerald-950/40 transition-colors flex items-center gap-1.5 backdrop-blur-md"
          >
            <X className="w-3.5 h-3.5" /> Matrix kapat
          </button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-ui-panel
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="w-full max-w-lg bg-[#0c0c0f]/96 border border-white/[0.09] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center px-4 py-3 border-b border-white/[0.07] gap-3">
                <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={search}
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSelectedIndex(0);
                    setTerminalOutput(null);
                  }}
                  placeholder="Komut veya bölüm ara..."
                  className="w-full bg-transparent text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Kapat"
                  className="text-zinc-500 hover:text-zinc-200 p-1 rounded-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {terminalOutput && (
                <div className="p-3.5 bg-black/50 border-b border-white/[0.07] font-mono text-[11px] text-zinc-200 whitespace-pre leading-relaxed overflow-x-auto">
                  {terminalOutput}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                {filteredCommands.length === 0 ? (
                  <div className="p-8 text-center text-zinc-500 text-xs">
                    Eşleşen komut bulunamadı
                  </div>
                ) : (
                  filteredCommands.map((cmd, idx) => {
                    const Icon = cmd.icon;
                    const isCopied = copiedKey && cmd.id.includes(copiedKey);
                    const isSelected = idx === selectedIndex;

                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => cmd.action()}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors text-left ${
                          isSelected ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`p-1.5 rounded-lg border shrink-0 transition-colors ${
                              isSelected
                                ? activeTheme.surfaceTint
                                : "bg-white/[0.03] border-white/[0.06] text-zinc-400"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-zinc-100 flex items-center gap-2 truncate">
                              <span className="truncate">{cmd.title}</span>
                              {isCopied && (
                                <span className="text-[10px] text-emerald-400 inline-flex items-center gap-1 font-mono shrink-0">
                                  <Check className="w-3 h-3" /> Kopyalandı
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-500 truncate">
                              {cmd.description}
                            </div>
                          </div>
                        </div>

                        {cmd.shortcut && (
                          <kbd className="ml-3 px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/[0.04] border border-white/[0.08] text-zinc-400 shrink-0">
                            {cmd.shortcut}
                          </kbd>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="px-4 py-2 bg-white/[0.02] border-t border-white/[0.06] text-[11px] text-zinc-500 flex items-center justify-between font-mono">
                <div className="flex items-center gap-3">
                  <span>↑↓ Seç</span>
                  <span>•</span>
                  <span>Enter Çalıştır</span>
                  <span>•</span>
                  <span>Esc Kapat</span>
                </div>
                <span className="text-[10px] text-zinc-500">@{bioConfig.githubUsername}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
