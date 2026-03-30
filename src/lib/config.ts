export type NewsCategory = "Politics" | "Sports" | "Technology" | "Business" | "Health" | "World";

export const config = {
  appName: "NewsPulse AI",

  newsApiKey: process.env.NEWS_API_KEY || "",
  rssFeeds: [
    // ── Indian News (priority) ──────────────────────────────
    "https://feeds.feedburner.com/ndtvnews-top-stories",           // NDTV
    "https://timesofindia.indiatimes.com/rssfeedstopstories.cms",  // Times of India
    "https://www.thehindu.com/feeder/default.rss",                 // The Hindu
    "https://indianexpress.com/feed/",                             // Indian Express
    "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml", // Hindustan Times
    "https://www.news18.com/rss/india.xml",                        // News18
    "https://theprint.in/feed/",                                   // The Print
    "https://thewire.in/feed",                                     // The Wire
    "https://www.indiatoday.in/rss/home",                          // India Today
    // Indian Business & Economy
    "https://economictimes.indiatimes.com/rssfeedsdefault.cms",    // Economic Times
    "https://www.business-standard.com/rss/home_page_top_stories.rss", // Business Standard
    // Indian Sports
    "https://timesofindia.indiatimes.com/rss/4719148.cms",         // TOI Sports
    // Indian Tech
    "https://feeds.feedburner.com/gadgets360-latest",              // Gadgets360

    // ── International (secondary) ──────────────────────────
    "https://feeds.bbci.co.uk/news/rss.xml",
    "https://feeds.bbci.co.uk/news/world/rss.xml",
    "https://www.aljazeera.com/xml/rss/all.xml",
    "https://www.theguardian.com/world/rss",
    "https://feeds.nbcnews.com/nbcnews/public/news",
    "https://abcnews.go.com/abcnews/topstories",
    "https://techcrunch.com/feed/",
    "https://feeds.bbci.co.uk/news/technology/rss.xml",
    "https://feeds.bbci.co.uk/news/health/rss.xml",
    "https://feeds.bbci.co.uk/sport/rss.xml",
    "https://www.espn.com/espn/rss/news",
    // Removed: CNN RSS (TLS disconnect), WashingtonPost (timeout/blocked)
  ],

  // Domains that block scraping (403/paywall) — skip scraping, use RSS content only
  noScrapeDomains: [
    // Indian paywalls
    "livemint.com",
    "thehindu.com",
    // International paywalls
    "nytimes.com",
    "washingtonpost.com",
    "cnn.com",
    "politico.com",
    "axios.com",
    "bloomberg.com",
    "wsj.com",
    "ft.com",
    "economist.com",
    "theatlantic.com",
    "newyorker.com",
  ],

  groqApiKey: process.env.GROQ_API_KEY || "",
  groqModelName: process.env.GROQ_MODEL_NAME || "llama-3.3-70b-versatile",

  mongodbUri: process.env.MONGODB_URI || "mongodb://localhost:27017",
  mongodbName: process.env.MONGODB_DB_NAME || "newspulse",

  categories: [
    "Politics",
    "Sports",
    "Technology",
    "Business",
    "Health",
    "World",
  ] as NewsCategory[],

  maxArticlesPerFetch: 50,
  jwtSecret: process.env.JWT_SECRET || "newspulse-secret-key-change-in-production",
};
