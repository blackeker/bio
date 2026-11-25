import { NextResponse } from "next/server";
import { getNowPlaying, getAudioFeatures } from "@/lib/spotify";

export const dynamic = "force-dynamic";

let cachedNowPlaying: { response: any; timestamp: number } | null = null;

export async function GET() {
  const now = Date.now();
  // 10 second memory cache to protect Spotify API limits and reduce server load
  if (cachedNowPlaying && now - cachedNowPlaying.timestamp < 10000) {
    return NextResponse.json(cachedNowPlaying.response);
  }

  try {
    const response = await getNowPlaying();

    if (!response || response.status === 204 || response.status > 400) {
      const offlineResult = { isPlaying: false };
      cachedNowPlaying = { response: offlineResult, timestamp: Date.now() };
      return NextResponse.json(offlineResult);
    }

    const song = await response.json();
    if (!song || song.item === null) {
      const offlineResult = { isPlaying: false };
      cachedNowPlaying = { response: offlineResult, timestamp: Date.now() };
      return NextResponse.json(offlineResult);
    }

    const isPlaying = song.is_playing ?? false;
    const id = song.item?.id;
    const title = song.item?.name || "Bilinmeyen Şarkı";
    const artist = song.item?.artists?.map((_artist: any) => _artist.name).join(", ") || "Bilinmeyen Sanatçı";
    const album = song.item?.album?.name || "";
    const albumImageUrl = song.item?.album?.images?.[0]?.url || "";
    const songUrl = song.item?.external_urls?.spotify || "";
    const progressMs = song.progress_ms || 0;
    const durationMs = song.item?.duration_ms || 0;

    let bpm = 120;
    if (isPlaying && id) {
      try {
        const featuresResponse = await getAudioFeatures(id);
        if (featuresResponse.status === 200) {
          const features = await featuresResponse.json();
          if (features?.tempo) {
            bpm = Math.round(features.tempo);
          }
        }
      } catch (e) {
        console.error("Failed to fetch audio features", e);
      }
    }

    const result = {
      isPlaying,
      id,
      title,
      artist,
      album,
      albumImageUrl,
      songUrl,
      progressMs,
      durationMs,
      bpm,
      explicit: song.item?.explicit || false,
      popularity: song.item?.popularity || 0,
      releaseDate: song.item?.album?.release_date || "",
    };

    cachedNowPlaying = { response: result, timestamp: Date.now() };
    return NextResponse.json(result);
  } catch (error) {
    console.error("Spotify API Error:", error);
    const offlineResult = { isPlaying: false };
    cachedNowPlaying = { response: offlineResult, timestamp: Date.now() };
    return NextResponse.json(offlineResult);
  }
}
