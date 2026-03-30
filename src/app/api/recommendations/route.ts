import { NextRequest, NextResponse } from "next/server";
import {
  getTrendingArticles,
  getRecommendationsByCategory,
} from "@/lib/services/recommendation";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get("category");
  const limit = parseInt(searchParams.get("limit") || "10");

  try {
    const articles = category
      ? await getRecommendationsByCategory(category, limit)
      : await getTrendingArticles(limit);

    return NextResponse.json({ articles });
  } catch (error) {
    console.error("[API] Recommendations error:", error);
    return NextResponse.json(
      { error: "Recommendations failed" },
      { status: 500 }
    );
  }
}
