"use client";

import React, { useEffect, useState } from "react";
import { X, Send, Mail, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

interface MessageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MessageDrawer: React.FC<MessageDrawerProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError("Lütfen bir mesaj yazın.");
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
        throw new Error(data.error || "Mesaj iletilemedi.");
      }

      setSuccess(true);

      setTimeout(() => {
        setSuccess(false);
        setMessage("");
        setName("");
        setContact("");
        onClose();
      }, 2500);
    } catch (err: any) {
      setError(err.message || "Bir hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="message-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl glass-panel border border-white/10 shadow-2xl overflow-hidden bg-zinc-950/95 p-6 sm:p-7"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 text-white border border-white/10 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 id="message-drawer-title" className="text-base font-bold text-white">İletişime Geçin</h3>
              <p className="text-xs text-zinc-400">Proje, iş teklifi veya danışma amaçlı mesaj bırakabilirsiniz</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content / Form */}
        {success ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-white">Mesajınız İletildi!</h4>
            <p className="text-xs text-zinc-400 max-w-xs">
              Mesajınız başarıyla iletildi. En kısa sürede dönüş sağlayacağım.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Adın  <span className="text-zinc-500 font-normal">(İsteğe bağlı)</span>
              </label>
              <input
                type="text"
                placeholder="Örn: Ali Yıldız"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/[0.07] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Discord / Instagram / E-posta{" "}
                <span className="text-zinc-500 font-normal">(Ulaşmamı istersen)</span>
              </label>
              <input
                type="text"
                placeholder="Örn: @kullaniciadi veya mail@domain.com"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/[0.07] transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Mesajın <span className="text-rose-400">*</span>
                </label>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {message.length}/1000
                </span>
              </div>
              <textarea
                required
                rows={4}
                placeholder="Selam KeKe, bir proje hakkında danışmak istiyordum..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={1000}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/[0.07] transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.99]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gönderiliyor...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Mesajı Gönder</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

