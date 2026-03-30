/**
 * Seeds the database with demo fake/misinformation articles
 * to showcase the fake news detection feature.
 *
 * Usage: npx tsx scripts/seed-fake-news.ts
 */

import { MongoClient } from "mongodb";
import { config } from "../src/lib/config";
import { createHash } from "crypto";

const fakeArticles = [
  {
    title: "EXPOSED!! Government Secretly Adding Mind-Control Chips to Vaccines!!",
    url: "https://fake-news-demo.example.com/vaccine-chips",
    author: null,
    sourceName: "TruthBombs Daily",
    cleanedContent:
      "You won't believe what doctors hate to tell you! A shocking new report has exposed that the government has been secretly inserting microchips into vaccines to control the population. Anonymous sources inside the CDC have confirmed this horrifying truth. Share this before they delete it! Exposed!! The mainstream media doesn't want you to know this. Doctors hate this one weird trick that reveals the chips using a household magnet.",
    rawContent:
      "You won't believe what doctors hate to tell you! A shocking new report has exposed that the government has been secretly inserting microchips into vaccines to control the population.",
    summary:
      "Debunked conspiracy theory claiming vaccines contain microchips. No credible evidence exists for these claims.",
    category: "Health",
    credibilityScore: 8,
    credibilityReasons: [
      "Contains multiple clickbait/sensational phrases",
      "No author attribution",
      "Source not in verified news outlets",
      "Relies on anonymous sources with no verification",
      "Contains debunked conspiracy theory claims",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
  {
    title: "Scientists Confirm Earth Is Actually FLAT - NASA Coverup Exposed!",
    url: "https://fake-news-demo.example.com/flat-earth",
    author: "Anonymous Whistleblower",
    sourceName: "WakeUpSheeple.net",
    cleanedContent:
      "Shocking revelations from a NASA insider have confirmed what many have suspected — the Earth is flat and NASA has been lying for decades. This devastating cover-up involves thousands of scientists who are being paid to maintain the lie. The insane truth is finally out. This will blow your mind! The fury among real scientists is growing as more evidence surfaces. The outrage is unbelievable.",
    rawContent:
      "Shocking revelations from a NASA insider have confirmed what many have suspected — the Earth is flat.",
    summary:
      "False article promoting flat Earth conspiracy. Contradicts established scientific evidence from multiple independent sources worldwide.",
    category: "Technology",
    credibilityScore: 5,
    credibilityReasons: [
      "Promotes scientifically debunked conspiracy theory",
      "Anonymous sourcing with no verifiable claims",
      "Excessive emotional and sensational language",
      "Source not in verified news outlets",
      "Contradicts overwhelming scientific consensus",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
  {
    title: "BREAKING: Drinking Bleach Cures Cancer - Big Pharma Doesn't Want You to Know!!!",
    url: "https://fake-news-demo.example.com/bleach-cure",
    author: null,
    sourceName: "NaturalCuresHQ",
    cleanedContent:
      "What happens next will shock you! A terrifying coverup by Big Pharma has been keeping the real cancer cure hidden from the public. Doctors hate this one weird trick: drinking small amounts of bleach can destroy cancer cells. This insane discovery was made by a self-taught researcher. The evil pharmaceutical companies have been crushing this information to protect their brutal profits. Share before this gets deleted!",
    rawContent:
      "A terrifying coverup by Big Pharma has been keeping the real cancer cure hidden from the public.",
    summary:
      "Extremely dangerous health misinformation. Drinking bleach is life-threatening and does NOT cure cancer. This claim has been debunked by every major health organization.",
    category: "Health",
    credibilityScore: 3,
    credibilityReasons: [
      "Promotes dangerous health misinformation",
      "No author attribution",
      "Multiple clickbait patterns detected",
      "High density of emotional/loaded language",
      "Claims contradict all established medical evidence",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
  {
    title: "5G Towers Confirmed as Cause of Mystery Illness Sweeping the Nation",
    url: "https://fake-news-demo.example.com/5g-illness",
    author: null,
    sourceName: "FreedomNewsAlert",
    cleanedContent:
      "Exposed! A devastating new study by unnamed researchers has confirmed that 5G cell towers are causing a mysterious illness affecting millions. The shocking findings show that electromagnetic radiation from 5G is destroying human cells. The government is covering up the horrifying truth. Outrage is growing among communities living near these towers. This terrifying technology must be stopped before it's too late!",
    rawContent:
      "A devastating new study by unnamed researchers has confirmed that 5G cell towers are causing a mysterious illness.",
    summary:
      "False claims linking 5G technology to health issues. No credible scientific evidence supports these claims. WHO and multiple studies confirm 5G is safe.",
    category: "Technology",
    credibilityScore: 10,
    credibilityReasons: [
      "References unnamed/unverifiable studies",
      "No author attribution",
      "Source not in verified news outlets",
      "Contains sensational and fear-mongering language",
      "Claims debunked by WHO and peer-reviewed research",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
  {
    title: "Celebrity Death Hoax: Famous Actor Reportedly Dead in Car Crash",
    url: "https://fake-news-demo.example.com/celebrity-death",
    author: null,
    sourceName: "ViralBuzzFeed247",
    cleanedContent:
      "BREAKING NEWS! A famous Hollywood actor was reportedly killed in a devastating car crash late last night. Shocking details are emerging about the brutal accident. However, no official sources have confirmed this report and the actor's representatives have not been reached. This unbelievable story is going viral on social media. Share to pay your respects!",
    rawContent:
      "A famous Hollywood actor was reportedly killed in a devastating car crash late last night.",
    summary:
      "Unverified celebrity death hoax with no official confirmation. Classic clickbait pattern designed to generate shares and ad revenue.",
    category: "World",
    credibilityScore: 15,
    credibilityReasons: [
      "No official sources or confirmation cited",
      "Classic celebrity death hoax pattern",
      "No author attribution",
      "Designed to generate viral shares",
      "Source not in verified news outlets",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
  {
    title: "Exposed: Secret Underground Cities Built for the Elite While You Suffer!!",
    url: "https://fake-news-demo.example.com/underground-cities",
    author: "PatriotTruthSeeker",
    sourceName: "DeepStateWatch",
    cleanedContent:
      "The global elite have been secretly building massive underground cities to survive an upcoming catastrophe they're hiding from the public. This shocking exposé reveals the insane scale of these bunkers. You won't believe the disgusting luxury these evil billionaires enjoy while ordinary people are left to suffer. Anonymous insiders have leaked blueprints that prove this devastating conspiracy. Wake up people!",
    rawContent:
      "The global elite have been secretly building massive underground cities to survive an upcoming catastrophe.",
    summary:
      "Unsubstantiated conspiracy theory about secret bunkers. Based entirely on anonymous claims with no verifiable evidence.",
    category: "Politics",
    credibilityScore: 12,
    credibilityReasons: [
      "Relies entirely on anonymous unverifiable sources",
      "Contains conspiracy theory narratives",
      "High density of emotional/loaded language",
      "Multiple exclamation marks in headline",
      "No credible evidence presented",
    ],
    isFakeFlagged: true,
    imageUrl: null,
  },
];

async function seedFakeNews() {
  const client = new MongoClient(config.mongodbUri);

  try {
    await client.connect();
    const db = client.db(config.mongodbName);
    const collection = db.collection("articles");

    // Check which ones already exist
    const existingUrls = new Set(
      (
        await collection
          .find(
            { url: { $regex: "fake-news-demo.example.com" } },
            { projection: { url: 1 } }
          )
          .toArray()
      ).map((a) => a.url)
    );

    const newArticles = fakeArticles
      .filter((a) => !existingUrls.has(a.url))
      .map((a) => ({
        ...a,
        articleId: createHash("sha256")
          .update(a.url)
          .digest("hex")
          .substring(0, 16),
        publishedAt: new Date(
          Date.now() - Math.floor(Math.random() * 24 * 60 * 60 * 1000)
        ),
        ingestedAt: new Date(),
        wordCount: a.cleanedContent.split(/\s+/).length,
      }));

    if (newArticles.length === 0) {
      console.log("All fake news demo articles already exist in the database.");
      return;
    }

    await collection.insertMany(newArticles);
    console.log(`Seeded ${newArticles.length} fake news demo articles:`);
    newArticles.forEach((a) => {
      console.log(`  - [Score: ${a.credibilityScore}%] ${a.title}`);
    });
  } finally {
    await client.close();
  }
}

seedFakeNews().catch(console.error);
