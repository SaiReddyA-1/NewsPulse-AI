import { MongoClient, Db, Collection } from "mongodb";
import { config } from "../config";
import type { Article, User } from "../types";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function getMongoClient(): Promise<MongoClient> {
  if (client) return client;
  client = new MongoClient(config.mongodbUri);
  await client.connect();
  console.log("[MongoDB] Connected to", config.mongodbUri);
  return client;
}

export async function getDb(): Promise<Db> {
  if (db) return db;
  const mongoClient = await getMongoClient();
  db = mongoClient.db(config.mongodbName);
  await ensureIndexes(db);
  return db;
}

async function ensureIndexes(database: Db): Promise<void> {
  const articles = database.collection("articles");
  await articles.createIndex({ articleId: 1 }, { unique: true });
  await articles.createIndex({ url: 1 }, { unique: true });
  await articles.createIndex({ category: 1 });
  await articles.createIndex({ publishedAt: -1 });
  await articles.createIndex({ credibilityScore: 1 });
  await articles.createIndex(
    { title: "text", cleanedContent: "text", summary: "text" },
    { name: "text_search_index" }
  );
  // TTL: auto-delete articles older than 10 days based on ingestedAt
  // Drop old 5-day index if it exists, then create 10-day index
  try { await articles.dropIndex("ttl_5_days"); } catch {}
  await articles.createIndex(
    { ingestedAt: 1 },
    { expireAfterSeconds: 10 * 24 * 60 * 60, name: "ttl_10_days" }
  );

  const users = database.collection("users");
  await users.createIndex({ email: 1 }, { unique: true });
  await users.createIndex({ username: 1 }, { unique: true });

  const sessions = database.collection("sessions");
  await sessions.createIndex({ sessionId: 1 }, { unique: true });
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  console.log("[MongoDB] Indexes ensured");
}

export async function getArticlesCollection(): Promise<Collection<Article>> {
  const database = await getDb();
  return database.collection<Article>("articles");
}

export async function getUsersCollection(): Promise<Collection<User>> {
  const database = await getDb();
  return database.collection<User>("users");
}
