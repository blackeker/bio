"use client";

import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Send, Mail, CheckCircle2, AlertCircle, Loader2, Copy, Check } from "lucide-react";
import { FlowerTheme, THEME_BY_ID } from "@/lib/flowerTheme";
import { bioConfig } from "@/config/bio";

interface MessageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: FlowerTheme;
}

export const MessageDrawer: React.FC<MessageDrawerProps> = ({
  isOpen,
  onClose,
  theme = "rose",
}) => {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"discord" | "mail" | null>(null);

  const activeTheme = THEME_BY_ID[theme];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const copyQuick = async (value: string, field: "discord" | "mail") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError("Lütfen bir mesaj yazın");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, message }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Mesaj iletilemedi");
      }

      setSuccess(true);

      setTimeout(() => {
        setSuccess(false);
        setMessage("");
        setName("");
        setContact("");
        onClose();
      }, 2200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Bir hata oluştu");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-ui-panel
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-white/[0.09] shadow-2xl overflow-hidden bg-[#0c0c0f]/96 p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${activeTheme.surfaceTint}`}
                >
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">İletişim</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Proje, iş birliği veya teknik danışma için not bırakabilirsin
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {success ? (
              <div className="py-10 flex flex-col items-center justify-center text-center space-y-2.5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-100">Mesajın iletildi</h4>
                <p className="text-xs text-zinc-400 max-w-xs">
                  En kısa sürede inceleyip dönüş sağlayacağım.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                {error && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Adın <span className="text-zinc-500 font-normal">(İsteğe bağlı)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ali Yıldız"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={50}
                      className={`w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none ${activeTheme.focusRing} focus:bg-white/[0.05] transition-colors`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Dönüş adresi <span className="text-zinc-500 font-normal">(Discord / E-posta)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="@kullanici veya e-posta"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      maxLength={100}
                      className={`w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none ${activeTheme.focusRing} focus:bg-white/[0.05] transition-colors`}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-zinc-300">Mesajın</label>
                    <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                      {message.length}/1000
                    </span>
                  </div>
                  <textarea
                    required
                    rows={4}
                    placeholder="Merhaba, bir proje hakkında görüşmek istiyordum..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={1000}
                    className={`w-full px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none ${activeTheme.focusRing} focus:bg-white/[0.05] transition-colors resize-none leading-relaxed`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !message.trim()}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${activeTheme.btnPrimary}`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Gönderiliyor</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Mesajı gönder</span>
                    </>
                  )}
                </button>

                {/* Quick direct copy footer */}
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <span>Doğrudan ulaş:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyQuick(bioConfig.discordUsername, "discord")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-zinc-300 transition-colors"
                    >
                      {copiedField === "discord" ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-zinc-500" />
                      )}
                      <span>Discord</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyQuick("kaymazy3@gmail.com", "mail")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-zinc-300 transition-colors"
                    >
                      {copiedField === "mail" ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-zinc-500" />
                      )}
                      <span>E-posta</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
