import { cookies } from "next/headers";
import { getDb } from "./db/mongodb";
import type { User } from "./types";

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session")?.value;
  if (!sessionId) return null;

  try {
    const db = await getDb();
    const session = await db
      .collection("sessions")
      .findOne({ sessionId, expiresAt: { $gt: new Date() } });
    if (!session) return null;

    const user = await db
      .collection<User>("users")
      .findOne({ email: session.email });
    if (!user) return null;

    return { ...user, passwordHash: "" };
  } catch {
    return null;
  }
}

export function generateSessionId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 48; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
