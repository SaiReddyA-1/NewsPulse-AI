/**
 * Shared email template for NewsPulse AI newsletters.
 * Clean, modern design with good readability.
 */

interface EmailArticle {
  title: string;
  url: string;
  sourceName: string;
  category: string;
  credibilityScore: number;
  summary?: string | null;
  imageUrl?: string | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  Politics: "#5B3E8A",
  Sports: "#2D6E3F",
  Technology: "#B85A3E",
  Business: "#8A6420",
  Health: "#8A2050",
  World: "#1A6080",
};

const CATEGORY_BG: Record<string, string> = {
  Politics: "#E8E0F0",
  Sports: "#DFF0E3",
  Technology: "#FAE5DC",
  Business: "#FDF0E0",
  Health: "#FCDEE8",
  World: "#DCEEF5",
};

function credibilityBadge(score: number): string {
  const color = score >= 70 ? "#2D6E3F" : score >= 40 ? "#8A6420" : "#D44E4E";
  const bg = score >= 70 ? "#DFF0E3" : score >= 40 ? "#FDF0E0" : "#FDE8E8";
  return `<span style="display:inline-block;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;color:${color};background:${bg};">${score}%</span>`;
}

export function buildEmailHTML(options: {
  articles: EmailArticle[];
  subject: string;
  subtitle?: string;
  footerText?: string;
}): string {
  const { articles, subject, subtitle, footerText } = options;
  const dateStr = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const articleCards = articles.map((a, i) => {
    const catColor = CATEGORY_COLORS[a.category] || "#5C5C5C";
    const catBg = CATEGORY_BG[a.category] || "#F0F0F0";
    const isEven = i % 2 === 0;

    return `
    <tr>
      <td style="padding:0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #E8E5E1;">
          <tr>
            <td style="padding:20px 24px;background:${isEven ? "#FFFFFF" : "#FAFAF8"};">
              <!-- Category + Credibility row -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;color:${catColor};background:${catBg};letter-spacing:0.3px;">${a.category}</span>
                    <span style="display:inline-block;margin-left:8px;font-size:11px;color:#9B9B9B;">${a.sourceName}</span>
                  </td>
                  <td align="right">
                    ${credibilityBadge(a.credibilityScore)}
                  </td>
                </tr>
              </table>
              <!-- Title -->
              <h3 style="margin:10px 0 6px;font-size:17px;font-weight:700;line-height:1.35;">
                <a href="${a.url}" style="color:#1A1A1A;text-decoration:none;">${a.title}</a>
              </h3>
              <!-- Summary -->
              ${a.summary ? `<p style="margin:0 0 10px;font-size:14px;color:#5C5C5C;line-height:1.5;">${a.summary}</p>` : ""}
              <!-- Read more link -->
              <a href="${a.url}" style="display:inline-block;font-size:13px;font-weight:600;color:#D46A4E;text-decoration:none;">
                Read full article &rarr;
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
  }).join("");

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F0EDEA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F0EDEA;padding:20px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#D46A4E 0%,#B85A3E 100%);padding:32px 24px;border-radius:16px 16px 0 0;text-align:center;">
              <h1 style="margin:0;font-size:28px;font-weight:800;color:#FFFFFF;letter-spacing:-0.5px;">NewsPulse AI</h1>
              <p style="margin:10px 0 0;font-size:15px;color:rgba(255,255,255,0.9);font-weight:500;">${subject}</p>
              ${subtitle ? `<p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.7);">${subtitle}</p>` : ""}
            </td>
          </tr>

          <!-- Date bar -->
          <tr>
            <td style="background:#FFFFFF;padding:12px 24px;border-bottom:1px solid #E8E5E1;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:12px;color:#9B9B9B;font-weight:500;">${dateStr}</td>
                  <td align="right" style="font-size:12px;color:#9B9B9B;">${articles.length} article${articles.length !== 1 ? "s" : ""}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Articles -->
          ${articleCards}

          <!-- Footer -->
          <tr>
            <td style="background:#FAFAF8;padding:24px;border-radius:0 0 16px 16px;border:1px solid #E8E5E1;border-top:none;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;color:#5C5C5C;font-weight:500;">
                ${footerText || "Your personalized news digest from NewsPulse AI"}
              </p>
              <p style="margin:0;font-size:11px;color:#9B9B9B;">
                You received this because you subscribed to NewsPulse AI updates.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
