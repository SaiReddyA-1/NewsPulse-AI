import { NextRequest, NextResponse } from "next/server";
import { searchArticles } from "@/lib/services/search";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q");
  const category = searchParams.get("category") || undefined;
  const limit = parseInt(searchParams.get("limit") || "20");

  if (!query) {
    return NextResponse.json(
      { error: "Query parameter 'q' is required" },
      { status: 400 }
    );
  }

  try {
    const results = await searchArticles(query, limit, category);
    return NextResponse.json({
      results,
      query,
      total: results.length,
    });
  } catch (error) {
    console.error("[API] Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
