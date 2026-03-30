import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db/mongodb";
import nodemailer from "nodemailer";
import { buildEmailHTML } from "@/lib/email-template";

async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get("admin_session")?.value === "authenticated";
}

// GET - fetch current admin settings
export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = await getDb();
    const settings = await db.collection("admin_settings").findOne({ _id: "config" as unknown as import("mongodb").ObjectId });

    // Mask sensitive values
    const masked = settings ? {
      smtpEmail: settings.smtpEmail || "",
      smtpPassword: settings.smtpPassword ? "••••••••" : "",
      smtpConfigured: !!(settings.smtpEmail && settings.smtpPassword),
      mongodbUri: settings.mongodbUri ? maskUri(settings.mongodbUri) : (process.env.MONGODB_URI || ""),
      groqApiKey: settings.groqApiKey ? "••••••••" : (process.env.GROQ_API_KEY ? "••••••••" : ""),
      groqConfigured: !!(settings.groqApiKey || process.env.GROQ_API_KEY),
      newsApiKey: settings.newsApiKey ? "••••••••" : (process.env.NEWS_API_KEY ? "••••••••" : ""),
      newsApiConfigured: !!(settings.newsApiKey || process.env.NEWS_API_KEY),
    } : {
      smtpEmail: process.env.SMTP_EMAIL || "",
      smtpPassword: process.env.SMTP_PASSWORD ? "••••••••" : "",
      smtpConfigured: !!(process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD),
      mongodbUri: maskUri(process.env.MONGODB_URI || "mongodb://localhost:27017"),
      groqApiKey: process.env.GROQ_API_KEY ? "••••••••" : "",
      groqConfigured: !!process.env.GROQ_API_KEY,
      newsApiKey: process.env.NEWS_API_KEY ? "••••••••" : "",
      newsApiConfigured: !!process.env.NEWS_API_KEY,
    };

    // Get stats
    const emailSubs = await db.collection("email_subscriptions").countDocuments({ active: true });
    const totalArticles = await db.collection("articles").estimatedDocumentCount();
    const totalUsers = await db.collection("users").estimatedDocumentCount();

    return NextResponse.json({ settings: masked, stats: { emailSubs, totalArticles, totalUsers } });
  } catch (error) {
    console.error("[Admin] GET settings error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// POST - update admin settings
export async function POST(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    const db = await getDb();

    if (action === "update_smtp") {
      const { smtpEmail, smtpPassword } = body;
      if (!smtpEmail || !smtpPassword) {
        return NextResponse.json({ error: "Email and password required" }, { status: 400 });
      }

      // Store in DB (runtime override of env vars)
      await db.collection("admin_settings").updateOne(
        { _id: "config" as unknown as import("mongodb").ObjectId },
        { $set: { smtpEmail, smtpPassword, updatedAt: new Date() } },
        { upsert: true }
      );

      // Update process env at runtime
      process.env.SMTP_EMAIL = smtpEmail;
      process.env.SMTP_PASSWORD = smtpPassword;

      return NextResponse.json({ success: true, message: "SMTP settings updated" });
    }

    if (action === "test_smtp") {
      const smtpEmail = process.env.SMTP_EMAIL;
      const smtpPassword = process.env.SMTP_PASSWORD;

      if (!smtpEmail || !smtpPassword) {
        return NextResponse.json({ error: "SMTP not configured. Save settings first." }, { status: 400 });
      }

      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: { user: smtpEmail, pass: smtpPassword },
        });

        await transporter.verify();

        // Send test email
        await transporter.sendMail({
          from: `"NewsPulse AI Admin" <${smtpEmail}>`,
          to: smtpEmail,
          subject: "NewsPulse AI - SMTP Test Successful",
          html: `<div style="font-family:sans-serif;padding:20px;"><h2 style="color:#2563eb;">SMTP Configuration Test</h2><p>Your email integration is working correctly.</p><p style="color:#64748b;font-size:12px;">Sent at ${new Date().toLocaleString()}</p></div>`,
        });

        return NextResponse.json({ success: true, message: `Test email sent to ${smtpEmail}` });
      } catch (err) {
        return NextResponse.json({ error: `SMTP test failed: ${(err as Error).message}` }, { status: 400 });
      }
    }

    if (action === "update_keys") {
      const updates: Record<string, string> = {};
      if (body.groqApiKey && body.groqApiKey !== "••••••••") {
        updates.groqApiKey = body.groqApiKey;
        process.env.GROQ_API_KEY = body.groqApiKey;
      }
      if (body.newsApiKey && body.newsApiKey !== "••••••••") {
        updates.newsApiKey = body.newsApiKey;
        process.env.NEWS_API_KEY = body.newsApiKey;
      }

      if (Object.keys(updates).length > 0) {
        await db.collection("admin_settings").updateOne(
          { _id: "config" as unknown as import("mongodb").ObjectId },
          { $set: { ...updates, updatedAt: new Date() } },
          { upsert: true }
        );
      }

      return NextResponse.json({ success: true, message: "API keys updated" });
    }

    if (action === "send_bulk_email") {
      const { frequency = "daily" } = body;
      const subs = await db.collection("email_subscriptions").find({ active: true }).toArray();

      if (subs.length === 0) {
        return NextResponse.json({ error: "No active subscribers" }, { status: 404 });
      }

      const smtpEmail = process.env.SMTP_EMAIL;
      const smtpPassword = process.env.SMTP_PASSWORD;
      if (!smtpEmail || !smtpPassword) {
        return NextResponse.json({ error: "SMTP not configured" }, { status: 400 });
      }

      // Trigger email-summary for each subscriber
      let sent = 0;
      let failed = 0;
      for (const sub of subs) {
        try {
          const res = await fetch(new URL("/api/email-summary", request.url).toString(), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: sub.email, frequency, action: "send" }),
          });
          if (res.ok) sent++;
          else failed++;
        } catch {
          failed++;
        }
      }

      return NextResponse.json({ success: true, message: `Sent: ${sent}, Failed: ${failed}` });
    }

    if (action === "send_newsletter") {
      const { articleIds } = body as { articleIds: string[] };
      if (!articleIds || articleIds.length === 0) {
        return NextResponse.json({ error: "No articles selected" }, { status: 400 });
      }

      const smtpEmail = process.env.SMTP_EMAIL;
      const smtpPassword = process.env.SMTP_PASSWORD;
      if (!smtpEmail || !smtpPassword) {
        return NextResponse.json({ error: "SMTP not configured" }, { status: 400 });
      }

      const subs = await db.collection("email_subscriptions").find({ active: true }).toArray();
      if (subs.length === 0) {
        return NextResponse.json({ error: "No active subscribers" }, { status: 404 });
      }

      // Fetch selected articles
      const articles = await db.collection("articles")
        .find({ articleId: { $in: articleIds } })
        .toArray();

      // Build HTML using shared template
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
        subject: "Curated News For You",
        subtitle: `${articles.length} hand-picked stories from our editors`,
        footerText: "Curated and sent by the NewsPulse AI team",
      });

      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: smtpEmail, pass: smtpPassword },
      });

      let sent = 0;
      let failed = 0;
      for (const sub of subs) {
        try {
          await transporter.sendMail({
            from: `"NewsPulse AI" <${smtpEmail}>`,
            to: sub.email,
            subject: `NewsPulse AI - ${articles.length} Curated Stories for You`,
            html: htmlBody,
          });
          sent++;
        } catch {
          failed++;
        }
      }

      return NextResponse.json({ success: true, message: `Newsletter sent! ${sent} delivered, ${failed} failed` });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("[Admin] POST settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}

function maskUri(uri: string): string {
  try {
    const url = new URL(uri);
    if (url.password) {
      url.password = "••••";
    }
    return url.toString();
  } catch {
    return uri;
  }
}
