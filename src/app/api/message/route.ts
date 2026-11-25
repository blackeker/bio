import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { name, contact, message } = await request.json();

    if (!message || message.trim().length < 2) {
      return NextResponse.json({ error: "Mesaj en az 2 karakter olmalıdır." }, { status: 400 });
    }

    if (message.length > 1000) {
      return NextResponse.json({ error: "Mesaj 1000 karakterden uzun olamaz." }, { status: 400 });
    }

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn("DISCORD_WEBHOOK_URL ayarlanmamış.");
      return NextResponse.json({ error: "Mesaj servisi şu anda aktif değil." }, { status: 503 });
    }

    const senderName = name?.trim() || "Anonim Ziyaretçi";
    const senderContact = contact?.trim() || "Belirtilmedi";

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
              value: message.trim(),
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

