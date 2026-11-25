import { NextRequest, NextResponse } from "next/server";

// Default seed counts
const reactionCounts: Record<string, number> = {
  fire: 142,
  rocket: 89,
  coffee: 64,
  code: 118,
  heart: 95,
};

export async function GET() {
  return NextResponse.json(reactionCounts);
}

export async function POST(req: NextRequest) {
  try {
    const { reaction } = await req.json();
    if (typeof reaction === "string" && reaction in reactionCounts) {
      reactionCounts[reaction] = (reactionCounts[reaction] || 0) + 1;
      return NextResponse.json({ success: true, counts: reactionCounts });
    }
    return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

