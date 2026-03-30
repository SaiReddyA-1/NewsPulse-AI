import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/mongodb";
import { cookies } from "next/headers";

async function getCurrentUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session_id")?.value;
  if (!sessionId) return null;

  const db = await getDb();
  const session = await db.collection("sessions").findOne({ sessionId, expiresAt: { $gt: new Date() } });
  return session?.userId?.toString() || null;
}

// GET bookmarks for current user
export async function GET() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      // Return localStorage-based bookmarks from query (handled client-side)
      return NextResponse.json({ bookmarks: [], articles: [] });
    }

    const db = await getDb();
    const bookmarks = await db.collection("bookmarks")
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    const articleIds = bookmarks.map((b) => b.articleId);
    const articles = articleIds.length > 0
      ? await db.collection("articles").find({ articleId: { $in: articleIds } }).toArray()
      : [];

    return NextResponse.json({ bookmarks: articleIds, articles });
  } catch (error) {
    console.error("[Bookmarks] GET error:", error);
    return NextResponse.json({ error: "Failed to fetch bookmarks" }, { status: 500 });
  }
}

// POST - add bookmark
export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    const { articleId } = await request.json();

    if (!articleId) {
      return NextResponse.json({ error: "articleId required" }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ success: true, local: true });
    }

    const db = await getDb();
    await db.collection("bookmarks").updateOne(
      { userId, articleId },
      { $setOnInsert: { userId, articleId, createdAt: new Date() } },
      { upsert: true }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Bookmarks] POST error:", error);
    return NextResponse.json({ error: "Failed to add bookmark" }, { status: 500 });
  }
}

// DELETE - remove bookmark
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    const { articleId } = await request.json();

    if (!articleId) {
      return NextResponse.json({ error: "articleId required" }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ success: true, local: true });
    }

    const db = await getDb();
    await db.collection("bookmarks").deleteOne({ userId, articleId });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Bookmarks] DELETE error:", error);
    return NextResponse.json({ error: "Failed to remove bookmark" }, { status: 500 });
  }
}
