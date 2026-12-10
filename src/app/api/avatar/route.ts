import { NextRequest, NextResponse } from "next/server";

function ensureInfiniteGif(buffer: Buffer): Buffer {
  const buf = Buffer.from(buffer);
  // Check for GIF87a or GIF89a header
  const header = buf.subarray(0, 6).toString("ascii");
  if (header !== "GIF89a" && header !== "GIF87a") {
    return buf;
  }

  const netscape = buf.indexOf("NETSCAPE2.0");
  if (netscape !== -1 && netscape + 14 < buf.length) {
    // Sub-block ID is at netscape + 12 (0x01), loop count 2 bytes at netscape + 13 & + 14
    buf[netscape + 13] = 0;
    buf[netscape + 14] = 0;
    return buf;
  }

  // If no NETSCAPE block found, insert one right after the Global Color Table (GCT)
  if (buf.length > 13) {
    const hasGCT = (buf[10] & 0x80) !== 0;
    const gctSize = hasGCT ? 3 * Math.pow(2, (buf[10] & 0x07) + 1) : 0;
    const insertPos = 13 + gctSize;
    if (insertPos <= buf.length) {
      const netscapeBlock = Buffer.from([
        0x21, 0xff, 0x0b, // Extension Introducer, App Extension Label, Block Size (11)
        0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, // 'NETSCAPE2.0'
        0x03, 0x01, 0x00, 0x00, // Sub-block: len 3, ID 1, loop count 0 (infinite)
        0x00, // Block Terminator
      ]);
      return Buffer.concat([
        buf.subarray(0, insertPos),
        netscapeBlock,
        buf.subarray(insertPos),
      ]);
    }
  }

  return buf;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get("url");

  if (!targetUrl) {
    return new NextResponse("Missing url parameter", { status: 400 });
  }

  // Security check: Only allow Discord CDN avatars / embeds or GitHub avatars
  if (
    !targetUrl.startsWith("https://cdn.discordapp.com/") &&
    !targetUrl.startsWith("https://media.discordapp.net/") &&
    !targetUrl.startsWith("https://avatars.githubusercontent.com/")
  ) {
    return new NextResponse("Forbidden target domain", { status: 403 });
  }

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return new NextResponse("Failed to fetch upstream image", {
        status: res.status,
      });
    }

    const MAX_BYTES = 5 * 1024 * 1024;
    const declaredLength = Number(res.headers.get("content-length") || 0);
    if (declaredLength > MAX_BYTES) {
      return new NextResponse("Upstream image too large", { status: 413 });
    }

    const contentType = res.headers.get("content-type") || "image/gif";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Upstream is not an image", { status: 415 });
    }

    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return new NextResponse("Upstream image too large", { status: 413 });
    }
    let dataBuffer = Buffer.from(arrayBuffer) as Buffer;

    if (contentType.includes("gif") || targetUrl.includes(".gif")) {
      dataBuffer = ensureInfiniteGif(dataBuffer);
    }

    return new Response(new Uint8Array(dataBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      },
    });
  } catch (err: any) {
    console.error("Avatar proxy error:", err);
    return new NextResponse("Error fetching avatar", { status: 500 });
  }
}
