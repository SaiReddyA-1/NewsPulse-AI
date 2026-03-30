import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getUsersCollection, getDb } from "@/lib/db/mongodb";
import { generateSessionId } from "@/lib/auth";
import type { NewsCategory } from "@/lib/config";

export async function POST(request: NextRequest) {
  try {
    const { email, username, password, preferences } = await request.json();

    if (!email || !username || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    const users = await getUsersCollection();

    const existing = await users.findOne({
      $or: [{ email }, { username }],
    });
    if (existing) {
      return NextResponse.json(
        { error: existing.email === email ? "Email already registered" : "Username taken" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await users.insertOne({
      email,
      username,
      passwordHash,
      preferences: (preferences as NewsCategory[]) || [],
      createdAt: new Date(),
    });

    // Create session
    const sessionId = generateSessionId();
    const db = await getDb();
    await db.collection("sessions").insertOne({
      sessionId,
      email,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const response = NextResponse.json({ success: true, username });
    response.cookies.set("session", sessionId, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("[Auth] Register error:", error);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
