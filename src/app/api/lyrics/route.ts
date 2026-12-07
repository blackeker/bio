import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface CacheItem {
  syncedLyrics: string | null;
  plainLyrics: string | null;
  notFound?: boolean;
  fetchedAt: string;
}

type LyricsCache = Record<string, CacheItem>;

const memoryCache: LyricsCache = {};

function getCacheKey(artist: string, title: string): string {
  return `${artist.trim().toLowerCase()} - ${title.trim().toLowerCase()}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const artist = searchParams.get("artist");
  const title = searchParams.get("title");

  if (!artist || !title) {
    return NextResponse.json({ error: "Artist and title are required" }, { status: 400 });
  }

  const cacheKey = getCacheKey(artist, title);

  try {
    const cachedItem = memoryCache[cacheKey];

    if (cachedItem) {
      if (cachedItem.notFound) {
        return NextResponse.json({ error: "Lyrics not found (cached)" }, { status: 404 });
      }
      return NextResponse.json({
        syncedLyrics: cachedItem.syncedLyrics,
        plainLyrics: cachedItem.plainLyrics,
        cached: true,
      });
    }

    try {
      const baseUrl = (process.env.KEKPITY_API_URL || "http://111.235.150.203:3060").replace(/\/$/, "");
      const lyricsUrl =
        `${baseUrl}/v1/lyrics/search` +
        `?artist=${encodeURIComponent(artist)}` +
        `&title=${encodeURIComponent(title)}`;
      const kekpityResponse = await fetch(lyricsUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });

      if (kekpityResponse.ok) {
        const kekpityData = await kekpityResponse.json();
        const lyrics = kekpityData?.candidate?.lyrics || kekpityData?.lyrics;
        if (lyrics?.content) {
          if (lyrics.format === "lrc") {
            return NextResponse.json({
              syncedLyrics: lyrics.content,
              plainLyrics: null,
              provider: "kekpity",
            });
          }
          return NextResponse.json({
            syncedLyrics: null,
            plainLyrics: lyrics.content,
            provider: "kekpity",
          });
        }
      }
    } catch (error) {
      console.error("Kekpity lyrics API error:", error);
    }

    let syncedLyrics: string | null = null;
    let plainLyrics: string | null = null;
    let lyricsFound = false;

    // LRCLIB API
    try {
      const lrclibRes = await fetch(
        `https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`,
        {
          headers: {
            "User-Agent": "blackekerBio/1.0",
          },
        }
      );

      if (lrclibRes.ok) {
        const data = await lrclibRes.json();
        if (data.syncedLyrics || data.plainLyrics) {
          syncedLyrics = data.syncedLyrics || null;
          plainLyrics = data.plainLyrics || null;
          lyricsFound = true;
        }
      }
    } catch (e) {
      console.error("LRCLIB Fetch Error:", e);
    }

    // Fallback: lyrics.ovh
    if (!lyricsFound) {
      try {
        const ovhRes = await fetch(
          `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`
        );
        if (ovhRes.ok) {
          const data = await ovhRes.json();
          if (data.lyrics) {
            plainLyrics = data.lyrics;
            lyricsFound = true;
          }
        }
      } catch (e) {
        console.error("Lyrics.ovh Fetch Error:", e);
      }
    }

    memoryCache[cacheKey] = {
      syncedLyrics,
      plainLyrics,
      notFound: !lyricsFound,
      fetchedAt: new Date().toISOString(),
    };

    if (lyricsFound) {
      return NextResponse.json({
        syncedLyrics,
        plainLyrics,
      });
    }

    return NextResponse.json({ error: "Lyrics not found" }, { status: 404 });
  } catch (error) {
    console.error("Lyrics Fetch Error:", error);
    return NextResponse.json({ error: "Failed to fetch lyrics" }, { status: 500 });
  }
}
