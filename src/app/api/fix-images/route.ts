import { NextResponse } from "next/server";
import { getArticlesCollection } from "@/lib/db/mongodb";
import { scrapeArticle } from "@/lib/services/ingestion";

export async function POST() {
  const collection = await getArticlesCollection();

  // Find articles with no imageUrl
  const noImage = await collection
    .find({ $or: [{ imageUrl: null }, { imageUrl: "" }] })
    .toArray();

  console.log(`[FixImages] Found ${noImage.length} articles without images`);

  let fixed = 0;
  for (const article of noImage) {
    try {
      const result = await scrapeArticle(article.url);
      if (result.imageUrl) {
        await collection.updateOne(
          { articleId: article.articleId },
          { $set: { imageUrl: result.imageUrl } }
        );
        fixed++;
        console.log(`[FixImages] Fixed: ${article.title?.substring(0, 50)}`);
      }
      // Small delay to be polite to servers
      await new Promise((r) => setTimeout(r, 300));
    } catch {
      // skip
    }
  }

  return NextResponse.json({
    total: noImage.length,
    fixed,
    remaining: noImage.length - fixed,
  });
}
