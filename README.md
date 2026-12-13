# NewsPulse AI

### Personalized News Recommendation and Summarization using Machine Learning

<!-- Add your screenshots here in a 2x2 grid -->
<!--
<p align="center">
  <img src="screenshots/dashboard-light.png" width="49%" />
  <img src="screenshots/dashboard-dark.png" width="49%" />
  <img src="screenshots/chatbot.png" width="49%" />
  <img src="screenshots/email.png" width="49%" />
</p>
-->

---

## What is NewsPulse AI?

NewsPulse AI is an intelligent news aggregation platform that collects, analyzes, and organizes news from multiple online sources using NLP and Machine Learning. It solves three core problems:

1. **Information Overload** - Hundreds of news sources publish thousands of articles daily. NewsPulse AI fetches, deduplicates, categorizes, and summarizes them so you only see what matters.

2. **Misinformation** - Fake news spreads faster than real news. Our credibility scoring engine analyzes each article using linguistic features and source reputation, flagging suspicious content with clear explanations.

3. **Lack of Personalization** - Generic news feeds show the same content to everyone. NewsPulse AI learns your interests and delivers preference-sorted recommendations with category filter tabs.

---

## Features

### Core AI Pipeline
- **Multi-Source Ingestion** - Fetches articles from NewsAPI + 14 RSS feeds (BBC, CNN, TechCrunch, ESPN, Al Jazeera, etc.) with web scraping fallback
- **Smart Deduplication** - URL-based + content hashing to eliminate duplicate articles
- **AI Classification** - Zero-shot categorization into 6 categories (Politics, Sports, Technology, Business, Health, World) using Groq LLM with keyword fallback
- **AI Summarization** - Generates concise 3-4 sentence summaries using Groq (Llama 3.1 8B); missing summaries are generated on-demand during RAG queries and persisted back to MongoDB
- **Credibility Scoring** - Heuristic analysis (source reputation, clickbait detection, emotional language, author verification) producing a 0-95% trust score
- **Fake News Detection** - Articles below 40% credibility are flagged with human-readable explanations

### AI Chatbot (RAG)
- **Conversational News Assistant** - Ask questions like "What happened in politics today?" or "Show me tech news from March 25"
- **Date-Filtered Queries** - Supports natural language dates: "trending topics on Jan 20 2026", "yesterday's headlines", "news this week"
- **Article Cards in Chat** - Chatbot responds with news cards (image, category badge, credibility score, source)
- **Visual Ask AI** - Clicking the chat bubble on any article card sends the full card (with image) into chat as context — no copy-pasting
- **Date Brief Card** - When a date query returns results, an "Explore" button opens the Date Explorer drawer for that date
- **Source Citations** - Every response cites the articles it used
- **On-Demand Summary Generation** - If retrieved articles lack summaries, the RAG pipeline generates and stores them during the query (max 4 per request to stay within rate limits)

### Date Explorer
- **Browse by Date** - Slide-in drawer to navigate news by any date (prev/next arrows + native date picker)
- **AI Daily Brief** - Auto-generated summary of the day's top stories using Groq
- **Stats Bar** - Article count, average credibility, and category count for the selected date
- **Category Filter Tabs** - Filter the date's articles by category within the explorer
- **Accessible from Dashboard** - "Browse by Date" button in the feed header, or triggered by date queries in chat

### Voice Reader (Google Cloud TTS)
- **High-Quality AI Voice** - Powered by Google Cloud Text-to-Speech Neural2 voices (replaces browser Web Speech API)
- **10-Language Support** - English, Hindi, Telugu, Tamil, Spanish, French, German, Japanese, Chinese, Arabic — each with a dedicated Neural2 or WaveNet voice
- **Translation-Aware Playback** - When an article is translated, the voice button speaks in the translated language (e.g. Hindi TTS for translated Hindi content)
- **Session-Level Audio Cache** - Blob URLs cached in memory for the browser session — replaying the same article is instant with zero extra network calls
- **Pause / Resume / Stop** - Full playback controls using HTML5 Audio API
- **Browser TTS Fallback** - Falls back to browser SpeechSynthesis if the Google TTS API is unavailable

### Translation
- **Full Article Translation** - Translates the article title, summary, and article body (up to 3000 characters) simultaneously when you switch languages
- **AI Summary Translation** - The generated AI summary is also translated; if AI summary is generated after translation is active, it auto-translates
- **Translated Audio** - Voice playback uses the translated text and the matching language's TTS voice
- **10 Languages** - Powered by Groq LLM translation via `/api/translate`
- **Article Cards** - Translation also applies to article cards on the dashboard; voice playback on cards uses the translated language

### Personalized Feed ("Recommended For You")
- **Preference-Sorted** - Articles in your preferred categories (set in Profile) float to the top of the feed
- **Category Filter Tabs** - Filter the feed by any of your preferred categories (All / Politics / Technology / etc.)
- **Unified Section** - "Recommended For You" and "All Articles" merged into one smart section — no more separate disconnected lists
- **Falls Back Gracefully** - Shows "All Articles" with no tabs if user has no preferences set

### User Experience
- **Dark/Light Mode** - Full theme system with warm coral palette (light) and dark mode, persisted in localStorage
- **Scroll Position Preservation** - Navigating to an article and pressing "Back to Feed" returns you exactly where you were — no re-scrolling
- **Real-Time Ingestion** - Server-Sent Events (SSE) stream articles to the dashboard as they are processed, with live progress bar
- **Client-Side Caching** - Articles cached in localStorage for instant page loads; delta sync fetches only new articles
- **Infinite Scroll** - Smooth pagination with intersection observer
- **Reading Time Estimator** - Shows estimated read time on every article card
- **Scroll-to-Top Button** - Quick navigation when browsing deep

### Article Detail Page
- **Translate Button** - Translates title, summary, body, and AI summary in one click
- **Bookmark Button** - Save/unsave articles, synced to MongoDB and localStorage
- **Voice Reader** - Play/Pause/Stop controls with translation-aware language selection
- **Share Menu** - Share via WhatsApp, Twitter/X, Email, or copy link
- **AI Summary** - On-demand Groq-powered summary; auto-translates if translation is active

### Bookmarks & Sharing
- **Save for Later** - Bookmark articles with one click, synced to MongoDB if logged in
- **Share Anywhere** - Share via WhatsApp, Email, X (Twitter), Facebook, or copy link (fixed: share links now open correctly in new tabs)
- **Bookmarks Page** - Dedicated page to view all saved articles with Ask AI support

### Email Notifications
- **Daily/Weekly Digests** - Users subscribe to email summaries from the Settings page
- **Admin Newsletter** - Admin can hand-pick articles and send curated newsletters to all subscribers
- **Beautiful HTML Emails** - Category-colored badges, credibility scores, summaries, and "Read full article" links
- **Gmail SMTP** - Simple setup with Gmail App Password

### Admin Panel (`/admin`)
- **System Status Dashboard** - Monitor MongoDB, Groq, NewsAPI, and SMTP connection status
- **Gmail Integration** - Configure/change SMTP email and test the connection
- **API Key Management** - Update Groq and NewsAPI keys at runtime (no restart needed)
- **Newsletter Sender** - Pick articles from a list and send to all subscribers instantly
- **Stats Overview** - Total articles, registered users, email subscribers

### Profile & Authentication
- **User Registration/Login** - Email + password with bcrypt hashing and HTTP-only session cookies
- **Editable Profile** - Change username, upload profile picture (stored as base64)
- **Category Preferences** - Select preferred news categories — drives the "Recommended For You" feed ordering and filter tabs
- **Profile Picture** - Uploaded avatar shown in navbar, profile page, and emails

### Data Management
- **TTL Auto-Cleanup** - Articles automatically deleted after **10 days** via MongoDB TTL index
- **MongoDB Atlas Support** - Cloud database for shared access across devices
- **Docker Deployment** - Single command to run the entire application

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| **Backend** | Next.js API Routes (serverless) |
| **Database** | MongoDB 7 (Atlas cloud or local) |
| **AI/LLM** | Groq API (Llama 3.3 70B for classify/summarize, Llama 3.1 8B for chat/translate) |
| **TTS** | Google Cloud Text-to-Speech API (Neural2/WaveNet voices, 10 languages) |
| **NLP** | Zero-shot classification, extractive + abstractive summarization, credibility heuristics |
| **News Sources** | NewsAPI (India + US), 25+ RSS feeds (Indian-first), Cheerio web scraping |
| **Email** | Nodemailer + Gmail SMTP |
| **Auth** | bcrypt, HTTP-only cookies, MongoDB sessions |
| **Deployment** | Docker, Docker Compose, Vercel |
| **Icons** | Lucide React |

---

## Phase-by-Phase: Sources & Technologies Used

### Phase 1 — Data Collection & Ingestion

**What it does:** Fetches news from multiple sources, scrapes full article content, deduplicates, and stores in MongoDB.

**News Sources (Indian-priority):**

| Source | Type | Coverage |
|--------|------|----------|
| NDTV | RSS | India — top stories, breaking news |
| Times of India | RSS | India — top stories + sports |
| The Hindu | RSS | India — national, politics, world |
| Indian Express | RSS | India — national, politics |
| Hindustan Times | RSS | India — national news |
| News18 | RSS | India — national |
| The Print | RSS | India — politics, policy |
| The Wire | RSS | India — investigations, politics |
| India Today | RSS | India — general |
| Economic Times | RSS | India — business, economy, markets |
| Business Standard | RSS | India — business, finance |
| Gadgets360 | RSS | India — technology, gadgets |
| BBC News | RSS | International — world, tech, health, business, sport |
| Al Jazeera | RSS | International — world news |
| The Guardian | RSS | International — world news |
| NBC News | RSS | International — US top stories |
| ABC News | RSS | International — top stories |
| TechCrunch | RSS | International — technology startups |
| ESPN | RSS | International — sports |
| Sky News | RSS | International — world |
| NewsAPI | REST API | India (`country=in`, 20 articles) + US (`country=us`, 10 articles) |

**Technologies:**
- `rss-parser` — RSS/Atom feed parsing
- `axios` — HTTP client for NewsAPI + scraping
- `cheerio` — HTML scraping (Open Graph image, article body)
- `crypto` (Node.js built-in) — SHA-256 URL hashing for deduplication
- `MongoDB` — article storage with URL unique index for dedup
- **Server-Sent Events (SSE)** — streams newly ingested articles live to the dashboard

---

### Phase 2 — AI Processing Pipeline

**What it does:** Classifies each article into a category, generates a summary, and scores credibility. Runs in two phases: fast insert first, AI upgrade in background.

**Technologies:**
- **Groq API** — ultra-fast LLM inference (sub-second response times)
  - Model: `llama-3.3-70b-versatile` — used for batch classification + summarization
  - Batch size: 10 articles/call for classification, 5 articles/call for summarization
  - Keyword fallback classifier for when Groq is unavailable
- **Credibility Heuristics** — custom scoring engine:
  - Source reputation whitelist/blacklist
  - Clickbait headline detection (ALL CAPS ratio, excessive punctuation, sensational words)
  - Emotional language detection
  - Author presence check
  - Content length score
  - Known satire/fake news domain list

---

### Phase 3 — AI Chatbot (RAG)

**What it does:** Answers natural language questions about news using Retrieval-Augmented Generation. Supports date filtering, trending queries, and on-demand summary generation.

**Technologies:**
- **MongoDB full-text search** — `$text` index on title + summary + content for keyword retrieval
- **Regex fallback** — when text search returns no results
- **Groq API** — `llama-3.1-8b-instant` model for fast chat responses (600 token output)
- **Date parser** — custom regex engine recognizing 10+ date formats (natural language + ISO + relative)
- **On-demand summarization** — if retrieved articles lack summaries, generates and persists up to 4 per query

**RAG Flow:**
```
User query → parse date → MongoDB search → (generate missing summaries) → build context → Groq LLM → response + article cards
```

---

### Phase 4 — Multi-Language Support

**What it does:** Translates articles, UI text, and voice playback into 10 languages.

**Supported Languages:**

| Language | Code | TTS Voice |
|----------|------|-----------|
| English | en-US | Neural2-D (Male) |
| Hindi | hi-IN | Neural2-B (Male) |
| Telugu | te-IN | Standard-B (Male) |
| Tamil | ta-IN | Neural2-B (Male) |
| Spanish | es-ES | Neural2-A (Female) |
| French | fr-FR | Neural2-A (Female) |
| German | de-DE | Neural2-B (Male) |
| Japanese | ja-JP | Neural2-B (Male) |
| Chinese | zh-CN | Neural2-B (Male) |
| Arabic | ar-SA | WaveNet-B (Male) |

**Technologies:**
- **Groq API** (`llama-3.1-8b-instant`) — translation via structured prompt
- **Google Cloud Text-to-Speech API** — Neural2/WaveNet voices, returns base64 MP3
- **HTML5 Audio API** — playback with play/pause/stop
- **Session audio cache** — `Map<cacheKey, blobURL>` prevents re-fetching same audio
- **Web Speech API** — browser TTS fallback if Google API fails

---

### Phase 5 — Personalization & Recommendations

**What it does:** Learns user category preferences and reorders the news feed accordingly.

**Technologies:**
- **MongoDB** — stores `preferences: NewsCategory[]` per user
- **Client-side sorting** — preferred-category articles float to top of "Recommended For You" section
- **React state** — category filter tabs generated dynamically from user's saved preferences
- **localStorage** — bookmarks cached locally for instant access

---

### Phase 6 — Authentication & User Management

**What it does:** Handles registration, login, sessions, profile management.

**Technologies:**
- **bcryptjs** — password hashing (salt rounds: 10)
- **HTTP-only session cookies** — session token stored in cookie, looked up in MongoDB
- **MongoDB sessions collection** — TTL index auto-expires sessions after 7 days
- **base64 avatar** — profile pictures stored as base64-encoded JPEG (resized to 200×200 on client)

---

### Phase 7 — Email Notifications

**What it does:** Sends daily/weekly news digests and admin newsletters to subscribers.

**Technologies:**
- **Nodemailer** — SMTP email sending
- **Gmail App Password** — SMTP authentication (no OAuth required)
- **Custom HTML email template** — inline CSS, category badge colors, credibility scores

---

### Phase 8 — Deployment

**What it does:** Packages and serves the application.

**Technologies:**
- **Docker + Docker Compose** — single-command local deployment (`docker compose up --build`)
- **Next.js standalone output** — optimized production build
- **Vercel** — recommended cloud deployment (automatic Next.js optimization, CDN, permanent URL)
- **Cloudflare Tunnel** — expose local dev server to the internet for demos (named tunnel = fixed URL)

---

## Architecture

```
                        ┌─────────────────┐
                        │   News Sources   │
                        │  NewsAPI + RSS   │
                        └────────┬────────┘
                                 │
                        ┌────────▼────────┐
                        │  Data Ingestion  │
                        │  Fetch + Scrape  │
                        └────────┬────────┘
                                 │
                        ┌────────▼────────┐
                        │  Deduplication   │
                        │  URL + Hash      │
                        └────────┬────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              │                  │                   │
    ┌─────────▼───────┐ ┌───────▼────────┐ ┌───────▼──────────┐
    │  Classification  │ │ Summarization  │ │   Credibility    │
    │  Groq LLM +     │ │ Groq LLM +     │ │   Heuristic      │
    │  Keyword Fallback│ │ On-Demand Gen  │ │   Analysis       │
    └─────────┬───────┘ └───────┬────────┘ └───────┬──────────┘
              │                  │                   │
              └──────────────────┼──────────────────┘
                                 │
                        ┌────────▼────────┐
                        │    MongoDB       │
                        │  Store Articles  │
                        │  TTL: 10 days   │
                        └────────┬────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌────────▼──────┐  ┌─────────────▼──────────┐  ┌────────▼────────┐
│   Dashboard    │  │    RAG Chatbot         │  │  Email Digest   │
│ Recommended    │  │    Query → Retrieve    │  │  Nodemailer     │
│ For You + Date │  │  → Generate → Persist  │  │  Gmail SMTP     │
└───────────────┘  └────────────────────────┘  └─────────────────┘
         │
┌────────▼──────────────────────┐
│  Google Cloud TTS             │
│  Neural2 voices · 10 langs   │
│  Session audio cache          │
└───────────────────────────────┘
```

---

## Setup Guide

### Prerequisites

You need **one thing** installed:

- **Docker Desktop** (includes Docker + Docker Compose)
  - **Mac**: Download from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) or run `brew install --cask docker`
  - **Windows**: Download from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/). Enable WSL 2 when prompted during installation.
  - **Linux**: `sudo apt install docker.io docker-compose-v2`

After installing, **open Docker Desktop** and make sure it's running (you'll see the whale icon in your system tray/menu bar).

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/newspulse-ai.git
cd newspulse-ai
```

### Step 2: Get Your API Keys (Free)

You need **3 free API keys** and **1 database connection**:

#### A) Groq API Key (for AI features)
1. Go to [console.groq.com/keys](https://console.groq.com/keys)
2. Sign up / Log in (free)
3. Click **"Create API Key"**
4. Copy the key (starts with `gsk_...`)

#### B) NewsAPI Key (for fetching news)
1. Go to [newsapi.org/register](https://newsapi.org/register)
2. Sign up (free - 100 requests/day)
3. Copy your API key from the dashboard

#### C) Google Cloud TTS Key (for AI voice reader)
1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a project (or select an existing one)
3. Enable the **"Cloud Text-to-Speech API"**
4. Go to **APIs & Services → Credentials → Create API Key**
5. Copy the key (starts with `AIza...`)
6. Free tier: 1 million Neural2 characters/month — plenty for a demo

#### D) MongoDB Atlas (free cloud database)
1. Go to [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register) and sign up
2. Click **"Build a Database"** → Select **M0 Free** tier → Choose a region → Click **Create**
3. Create a database user:
   - Go to **Database Access** → **Add New Database User**
   - Username: `newspulse`, Password: generate one (save it!)
   - Role: **Read and write to any database** → Click **Add User**
4. Allow network access:
   - Go to **Network Access** → **Add IP Address** → **Allow Access from Anywhere** → Confirm
5. Get your connection string:
   - Go to **Database** → Click **Connect** → **Drivers**
   - Copy the connection string: `mongodb+srv://newspulse:<password>@cluster0.xxxxx.mongodb.net/...`
   - Replace `<password>` with your actual password

### Step 3: Configure Environment

```bash
cp .env.example .env
```

Open `.env` in any text editor and fill in your keys:

```env
NEWS_API_KEY=paste_your_newsapi_key_here
GROQ_API_KEY=paste_your_groq_key_here
GROQ_MODEL_NAME=llama-3.3-70b-versatile
GOOGLE_TTS_API_KEY=paste_your_google_tts_key_here
MONGODB_URI=mongodb+srv://newspulse:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=newspulse
```

The email and admin settings are **optional** - you can configure them later from the admin panel (`/admin`).

### Step 4: Run the Application

**One command:**

```bash
docker compose up --build
```

> First run takes 2-3 minutes (downloads Node.js, installs packages, builds the app).
> Subsequent runs take ~10 seconds.

When you see this, the app is ready:

```
newspulse-app  | ▲ Next.js 16.x
newspulse-app  | - Local: http://localhost:3000
newspulse-app  | ✓ Ready
```

### Step 5: Open the App

Open your browser and go to:

```
http://localhost:3000
```

**First things to do:**
1. Click **Sign Up** to create an account
2. Go to **Profile** and set your category preferences (drives the "Recommended For You" section)
3. Click **Fetch News** to ingest articles (watch them appear in real-time!)
4. Try the **AI Chatbot** (bottom-right bubble) - ask "What are today's trending topics?"
5. Try asking the chatbot a date like "news from March 25" — article cards appear with an Explore button
6. Click the globe icon in the navbar to switch language — articles and voice both change
7. Toggle **Dark Mode** (moon icon in navbar)
8. Visit **`/admin`** (login: `admin` / `admin`) to configure email notifications

---

### Running Without Docker (Development Mode)

If you prefer to run without Docker:

```bash
# 1. Install Node.js 20+ from https://nodejs.org
# 2. Install dependencies
npm install

# 3. Copy and configure .env (same as Step 2-3 above)
cp .env.example .env

# 4. Start the dev server
npm run dev
```

The app runs at `http://localhost:3000` with hot-reload enabled.

---

## Email Setup (Optional)

To enable email newsletters:

1. Go to `/admin` → login with `admin` / `admin`
2. Click **"Email Setup"** tab
3. Enter your Gmail address and [App Password](https://myaccount.google.com/apppasswords)
4. Click **"Send Test Email"** to verify

Or set the env variables:
```env
SMTP_EMAIL=your.email@gmail.com
SMTP_PASSWORD=xxxx xxxx xxxx xxxx
```

Users can subscribe to daily/weekly digests from the **Settings** page.
Admins can send curated newsletters from the **Admin → Send Newsletter** tab.

---

## Exposing to the Internet (Demo/Presentation)

Make your locally running app accessible to anyone on the internet using Cloudflare Tunnel. No account needed, completely free.

### Mac

```bash
# Step 1: Install cloudflared
brew install cloudflared

# Step 2: Make sure your app is running
docker compose up --build
# (or npm run dev)

# Step 3: Expose to the internet (run in a new terminal tab)
cloudflared tunnel --url http://localhost:3000
```

You'll see output like:
```
Your quick Tunnel has been created! Visit it at:
https://random-word-random-word.trycloudflare.com
```

Share that URL with anyone - they can access your app from their phone, laptop, anywhere.

### Windows

```powershell
# Step 1: Download cloudflared
# Go to: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
# Download the Windows installer (.msi) and run it

# OR install via winget (Windows 11):
winget install Cloudflare.cloudflared

# Step 2: Make sure your app is running (in one terminal)
docker compose up --build

# Step 3: Expose to the internet (open a new terminal/PowerShell)
cloudflared tunnel --url http://localhost:3000
```

### Linux

```bash
# Step 1: Install cloudflared
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb

# Step 2: Expose (app must be running)
cloudflared tunnel --url http://localhost:3000
```

### Notes
- The public URL changes each time you restart the tunnel. For a permanent URL, create a free Cloudflare account and set up a named tunnel.
- The tunnel stays active as long as the terminal is open. Close the terminal (or press `Ctrl+C`) to stop sharing.
- Everyone accessing the URL sees the same app connected to your MongoDB Atlas database.
- Works perfectly for college demos and presentations - just share the URL on the projector.

---

## Project Structure

```
newspulse-ai/
├── src/
│   ├── app/                    # Next.js pages & API routes
│   │   ├── page.tsx            # Dashboard (home) — preference-sorted feed
│   │   ├── layout.tsx          # Root layout with providers
│   │   ├── globals.css         # Design system (light/dark themes)
│   │   ├── admin/              # Admin panel
│   │   ├── analytics/          # Analytics dashboard
│   │   ├── article/[id]/       # Full article detail page
│   │   ├── bookmarks/          # Saved articles
│   │   ├── login/              # Authentication
│   │   ├── register/           # User registration
│   │   ├── profile/            # User profile & avatar
│   │   ├── search/             # Article search
│   │   ├── settings/           # User settings & email subscription
│   │   ├── notifications/      # News alerts
│   │   └── api/                # Backend API routes
│   │       ├── articles/       # Article CRUD (supports ?date= filter)
│   │       ├── auth/           # Authentication (login/register/me/logout)
│   │       ├── admin/          # Admin settings & newsletter
│   │       ├── bookmarks/      # Bookmark management
│   │       ├── chat/           # RAG chatbot with date + dateMeta
│   │       ├── daily-brief/    # AI daily brief for date explorer
│   │       ├── email-summary/  # Email digest
│   │       ├── ingest/         # News ingestion + SSE streaming
│   │       ├── search/         # Full-text search
│   │       ├── summarize/      # On-demand article summarization
│   │       ├── tags/           # Trending topics
│   │       ├── translate/      # Multi-language translation
│   │       ├── tts/            # Google Cloud TTS proxy (audio/mpeg)
│   │       ├── analytics/      # Stats aggregation
│   │       └── recommendations/# Content recommendations
│   ├── components/             # React components
│   │   ├── ui/                 # Navbar, Sidebar, Logo
│   │   ├── dashboard/          # ArticleCard, TrendingTopics, FakeNewsAlerts, DateExplorer
│   │   ├── chat/               # ChatWidget (visual article cards, date brief)
│   │   ├── ThemeProvider.tsx   # Dark/Light mode
│   │   └── LanguageProvider.tsx# Multi-language context + translation
│   └── lib/                    # Shared utilities
│       ├── services/           # AI pipeline services
│       │   ├── pipeline.ts     # Two-phase ingestion (fast + AI upgrade)
│       │   ├── ingestion.ts    # NewsAPI + RSS + web scraping
│       │   ├── classifier.ts   # Batch AI classification
│       │   ├── summarizer.ts   # Batch AI summarization
│       │   ├── fake-detector.ts# Credibility heuristics
│       │   ├── rag.ts          # RAG chatbot (date filter + on-demand summaries)
│       │   ├── search.ts       # Full-text + regex search
│       │   └── recommendation.ts
│       ├── db/mongodb.ts       # Database connection + indexes (TTL: 10 days)
│       ├── types.ts            # TypeScript interfaces
│       ├── config.ts           # App configuration
│       ├── cache.ts            # Client-side article cache
│       ├── useTTS.ts           # Google Cloud TTS hook + session audio cache
│       ├── email-template.ts   # HTML email builder
│       └── auth.ts             # Session authentication
├── public/                     # Static assets
│   └── favicon.svg             # App icon
├── docker-compose.yml          # One-command deployment
├── Dockerfile                  # Container build
├── .env.example                # Environment template
├── package.json                # Dependencies
└── tsconfig.json               # TypeScript config
```

---

## API Rate Limits

| Service | Free Tier Limit | How We Handle It |
|---------|----------------|-----------------|
| **Groq** | 30 requests/min | Batch processing (10 articles/call for classify, 5/call for summarize); max 4 on-demand summaries per RAG query |
| **NewsAPI** | 100 requests/day | Single daily fetch, RSS feeds as supplement |
| **Google Cloud TTS** | 1M Neural2 chars/month | Session-level blob URL cache — repeated plays hit zero API calls |
| **MongoDB Atlas** | 512 MB storage | TTL auto-deletes articles older than 10 days |
| **Gmail SMTP** | ~500 emails/day | More than enough for a demo |

---

## Team

| Name | Roll Number |
|------|-------------|
| Chodavarapu Bala Sridevi | 22P31A4428 |
| Pallela Divya Nandini | 23P35A4408 |
| Annamreddi Jyothi Saireddy | 23P35A4402 |
| Muthyam Venkata Ramana | 22P31A4444 |

**Guide:** K. Rupa Sravanthi
**Department:** CSE-DS, AY 2025-26, Batch 12

---

## License

This project was built as a final year capstone project for academic purposes.

---

## Tests

The client-side article cache (`src/lib/cache.ts`) has unit tests that run on Node's built-in test runner, so no extra dependencies are needed:

```bash
npm test
```

They cover ordering and category filtering, overwrite on the same `articleId`, TTL staleness, recovery from corrupt `localStorage` data, delta sync (the `since` parameter and merge), network failure handling, and deletion sync (throttled by the 5 minute interval, removes articles the server no longer has). `localStorage` and `fetch` are replaced with small in-memory fakes. The same suite runs in GitHub Actions on every push and pull request. Node 22.18 or newer is required, because the tests are TypeScript files run directly.
