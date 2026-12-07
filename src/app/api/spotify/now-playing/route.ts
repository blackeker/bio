import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

let cachedNowPlaying: { response: any; timestamp: number } | null = null;

export async function GET() {
  const now = Date.now();
  if (cachedNowPlaying && now - cachedNowPlaying.timestamp < 10000) {
    return NextResponse.json(cachedNowPlaying.response);
  }

  try {
    const baseUrl = (process.env.KEKPITY_API_URL || "http://111.235.150.203:3060").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/v1/spotify/now-playing`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      throw new Error(`Kekpity API returned ${response.status}`);
    }

    const result = await response.json();
    cachedNowPlaying = { response: result, timestamp: Date.now() };
    return NextResponse.json(result);
  } catch (error) {
    console.error("Kekpity now-playing API error:", error);
    const offlineResult = { isPlaying: false };
    cachedNowPlaying = { response: offlineResult, timestamp: Date.now() };
    return NextResponse.json(offlineResult);
  }
}
