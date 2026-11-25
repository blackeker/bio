import { NextRequest } from "next/server";
import { getDiscordGatewayPresence, subscribeToDiscordPresence, LivePresenceData } from "@/lib/discordGateway";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let unsubscribe: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendData = (data: LivePresenceData | null) => {
        if (!data) return;
        try {
          const payload = `data: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(new TextEncoder().encode(payload));
        } catch {}
      };

      // Send current live state immediately
      const initial = getDiscordGatewayPresence();
      if (initial) {
        sendData(initial);
      }

      // Subscribe to real-time gateway updates
      unsubscribe = subscribeToDiscordPresence((presence) => {
        sendData(presence);
      });
    },
    cancel() {
      if (unsubscribe) {
        unsubscribe();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
