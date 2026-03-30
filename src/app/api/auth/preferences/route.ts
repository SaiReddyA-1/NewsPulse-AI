import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db/mongodb";

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const users = await getUsersCollection();
  const updates: Record<string, unknown> = {};

  // Update preferences if provided
  if (body.preferences) {
    updates.preferences = body.preferences;
  }

  // Update display name — non-unique, no conflict check
  if (body.name !== undefined && typeof body.name === "string") {
    const trimmed = body.name.trim();
    if (trimmed.length < 1) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    }
    updates.name = trimmed;
  }

  // Update username (unique login ID) if provided — still requires uniqueness
  if (body.username && typeof body.username === "string") {
    const trimmed = body.username.trim();
    if (trimmed.length < 2) {
      return NextResponse.json({ error: "Username must be at least 2 characters" }, { status: 400 });
    }
    const existing = await users.findOne({ username: trimmed, email: { $ne: user.email } });
    if (existing) {
      return NextResponse.json({ error: "Username already taken" }, { status: 409 });
    }
    updates.username = trimmed;
  }

  // Update avatar (base64 data URL, max ~500KB)
  if (body.avatar !== undefined) {
    if (body.avatar === null) {
      updates.avatar = null;
    } else if (typeof body.avatar === "string" && body.avatar.startsWith("data:image/")) {
      if (body.avatar.length > 500000) {
        return NextResponse.json({ error: "Image too large. Max 500KB." }, { status: 400 });
      }
      updates.avatar = body.avatar;
    }
  }

  if (Object.keys(updates).length > 0) {
    await users.updateOne(
      { email: user.email },
      { $set: updates }
    );
  }

  return NextResponse.json({ success: true, ...updates });
}
