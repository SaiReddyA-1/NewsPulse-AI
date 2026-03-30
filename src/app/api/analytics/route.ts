import { NextResponse } from "next/server";
import { getArticlesCollection } from "@/lib/db/mongodb";

export async function GET() {
  try {
    const collection = await getArticlesCollection();

    const [
      totalArticles,
      todayArticles,
      credibilityPipeline,
      categoryPipeline,
      sourcePipeline,
      recentArticles,
    ] = await Promise.all([
      collection.countDocuments(),
      collection.countDocuments({
        publishedAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      collection
        .aggregate([
          { $group: { _id: null, avg: { $avg: "$credibilityScore" } } },
        ])
        .toArray(),
      collection
        .aggregate([
          { $group: { _id: "$category", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ])
        .toArray(),
      collection
        .aggregate([
          { $group: { _id: "$sourceName", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ])
        .toArray(),
      collection.find({}).sort({ publishedAt: -1 }).limit(5).toArray(),
    ]);

    const categoryCounts: Record<string, number> = {};
    categoryPipeline.forEach((c) => {
      categoryCounts[c._id as string] = c.count as number;
    });

    return NextResponse.json({
      totalArticles,
      todayArticles,
      avgCredibility: Math.round(credibilityPipeline[0]?.avg || 0),
      categoryCounts,
      topSources: sourcePipeline.map((s) => ({
        name: s._id as string,
        count: s.count as number,
      })),
      recentArticles,
    });
  } catch (error) {
    console.error("[API] Analytics error:", error);
    return NextResponse.json({ error: "Analytics failed" }, { status: 500 });
  }
}
