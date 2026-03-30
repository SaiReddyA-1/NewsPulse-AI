import { NextRequest, NextResponse } from "next/server";
import { getArticlesCollection } from "@/lib/db/mongodb";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get("category");
  const limit = parseInt(searchParams.get("limit") || "20");
  const page = parseInt(searchParams.get("page") || "1");
  const sort = searchParams.get("sort") || "publishedAt";
  const since = searchParams.get("since"); // ISO timestamp for delta sync
  const dateParam = searchParams.get("date"); // YYYY-MM-DD for exact date filtering
  const idsOnly = searchParams.get("idsOnly"); // Return only articleIds for sync check
  const articleId = searchParams.get("articleId"); // Single article by ID

  try {
    const collection = await getArticlesCollection();

    // Single article lookup
    if (articleId) {
      const article = await collection.findOne({ articleId });
      if (!article) return NextResponse.json({ error: "Article not found" }, { status: 404 });
      return NextResponse.json({ article });
    }

    const filter: Record<string, unknown> = {};
    if (category && category !== "all") {
      filter.category = category;
    }

    // Delta sync: only return articles ingested after a given timestamp
    if (since) {
      filter.ingestedAt = { $gt: new Date(since) };
    }

    if (dateParam) {
      const [y, m, d] = dateParam.split("-").map(Number);
      filter.publishedAt = {
        $gte: new Date(y, m - 1, d, 0, 0, 0),
        $lte: new Date(y, m - 1, d, 23, 59, 59),
      };
    }

    // Fast ID-only mode for sync checks (very lightweight)
    if (idsOnly === "true") {
      const ids = await collection
        .find(filter, { projection: { articleId: 1, _id: 0 } })
        .toArray();
      return NextResponse.json({
        articleIds: ids.map((a) => a.articleId),
        total: ids.length,
        timestamp: new Date().toISOString(),
      });
    }

    const skip = (page - 1) * limit;

    const [articles, total] = await Promise.all([
      collection
        .find(filter)
        .sort({ [sort]: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    return NextResponse.json({
      articles,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API] Articles error:", error);
    return NextResponse.json(
      { error: "Failed to fetch articles" },
      { status: 500 }
    );
  }
}
