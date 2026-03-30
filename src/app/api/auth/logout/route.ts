import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/mongodb";

export async function POST() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("session")?.value;

  if (sessionId) {
    const db = await getDb();
    await db.collection("sessions").deleteOne({ sessionId });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("session", "", { maxAge: 0, path: "/" });
  return response;
}
