import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Small in-memory rate limiter: max 5 messages per 10 minutes per IP.
// It is per server instance; a shared store is needed for multi-instance deploys.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const recentHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (recentHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    recentHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  recentHits.set(ip, recent);
  if (recentHits.size > 5000) recentHits.clear(); // keep memory bounded
  return false;
}

const asString = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Çok fazla mesaj gönderdiniz. Lütfen biraz bekleyin." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const name = asString(body?.name, 50);
    const contact = asString(body?.contact, 100);
    const message = asString(body?.message, 1000);

    if (message.length < 2) {
      return NextResponse.json({ error: "Mesaj en az 2 karakter olmalıdır." }, { status: 400 });
    }

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn("DISCORD_WEBHOOK_URL ayarlanmamış.");
      return NextResponse.json({ error: "Mesaj servisi şu anda aktif değil." }, { status: 503 });
    }

    const senderName = name || "Anonim Ziyaretçi";
    const senderContact = contact || "Belirtilmedi";

    const discordPayload = {
      username: "Bio Sitesi Bildirimcisi",
      avatar_url: "https://api.dicebear.com/7.x/bottts/svg?seed=Blackeker",
      embeds: [
        {
          title: "💌 Bio Sitenden Yeni Bir Mesaj Var!",
          color: 0x6366f1, // indigo
          fields: [
            {
              name: "👤 Gönderen",
              value: senderName,
              inline: true,
            },
            {
              name: "📱 İletişim / Hesap",
              value: senderContact,
              inline: true,
            },
            {
              name: "💬 Mesaj",
              value: message,
            },
          ],
          footer: {
            text: "Blackeker • Webhook Bildirimi",
          },
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const discordRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(discordPayload),
    });

    if (!discordRes.ok) {
      console.error("Discord Webhook Hatası:", discordRes.status, await discordRes.text());
      return NextResponse.json({ error: "Discord'a mesaj iletilemedi." }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Mesajın başarıyla iletildi!" });
  } catch (error) {
    console.error("Mesaj gönderme hatası:", error);
    return NextResponse.json({ error: "Bir hata meydana geldi." }, { status: 500 });
  }
}

