import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db/mongodb";
import nodemailer from "nodemailer";
import { buildEmailHTML } from "@/lib/email-template";

// Configure SMTP transporter
function getTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_EMAIL || "",
      pass: process.env.SMTP_PASSWORD || "", // Gmail App Password
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const { email, frequency = "daily", action = "send" } = await request.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const db = await getDb();

    // Handle subscribe/unsubscribe
    if (action === "subscribe") {
      await db.collection("email_subscriptions").updateOne(
        { email },
        {
          $set: { email, frequency, active: true, updatedAt: new Date() },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
      return NextResponse.json({ success: true, message: `Subscribed to ${frequency} digest` });
    }

    if (action === "unsubscribe") {
      await db.collection("email_subscriptions").updateOne(
        { email },
        { $set: { active: false, updatedAt: new Date() } }
      );
      return NextResponse.json({ success: true, message: "Unsubscribed from digest" });
    }

    // Send summary email
    const since = frequency === "weekly"
      ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      : new Date(Date.now() - 24 * 60 * 60 * 1000);

    const articles = await db.collection("articles")
      .find({
        publishedAt: { $gte: since },
        credibilityScore: { $gte: 50 },
      })
      .sort({ credibilityScore: -1, publishedAt: -1 })
      .limit(10)
      .toArray();

    if (articles.length === 0) {
      return NextResponse.json({ error: "No articles found for the selected period" }, { status: 404 });
    }

    const periodLabel = frequency === "weekly" ? "Weekly" : "Daily";
    const htmlBody = buildEmailHTML({
      articles: articles.map((a) => ({
        title: a.title as string,
        url: a.url as string,
        sourceName: a.sourceName as string,
        category: a.category as string,
        credibilityScore: a.credibilityScore as number,
        summary: a.summary as string | null,
        imageUrl: a.imageUrl as string | null,
      })),
      subject: `${periodLabel} News Summary`,
      subtitle: `Top ${articles.length} stories curated for you`,
    });

    // Send email if SMTP is configured
    if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
      const transporter = getTransporter();
      await transporter.sendMail({
        from: `"NewsPulse AI" <${process.env.SMTP_EMAIL}>`,
        to: email,
        subject: `NewsPulse AI - ${periodLabel} News Summary (${articles.length} articles)`,
        html: htmlBody,
      });

      // Update subscription record
      await db.collection("email_subscriptions").updateOne(
        { email },
        {
          $set: { lastSentAt: new Date(), lastArticleCount: articles.length },
        }
      );

      return NextResponse.json({
        success: true,
        message: `${periodLabel} summary sent to ${email} with ${articles.length} articles`,
        articleCount: articles.length,
      });
    }

    // If SMTP not configured, return the HTML for preview/mailto fallback
    return NextResponse.json({
      success: true,
      message: `${periodLabel} summary prepared (SMTP not configured - showing preview)`,
      htmlBody,
      articleCount: articles.length,
      smtpConfigured: false,
    });
  } catch (error) {
    console.error("[Email Summary] Error:", error);
    return NextResponse.json({ error: "Failed to send summary" }, { status: 500 });
  }
}

// GET - check subscription status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json({ subscribed: false });
    }

    const db = await getDb();
    const sub = await db.collection("email_subscriptions").findOne({ email, active: true });

    return NextResponse.json({
      subscribed: !!sub,
      frequency: sub?.frequency || null,
    });
  } catch {
    return NextResponse.json({ subscribed: false });
  }
}
