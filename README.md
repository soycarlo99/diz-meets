# DizMeets

![DizMeets Screenshot](screenshot.png)

A self-hosted meeting recording and transcription app with AI-powered summaries. Record meetings directly in your browser, get accurate transcriptions via LemonFox AI, and let GPT-4o-mini extract key points and summaries automatically.

## Features

- **Browser-Based Recording** - No downloads needed. Record meetings directly from your browser with real-time audio level monitoring and multi-device support.
- **AI Transcription** - Automatic transcription powered by LemonFox AI (Whisper large-v3), supporting 50+ languages with auto-detection.
- **Smart Summaries** - AI-generated summaries with extracted key points using OpenAI GPT-4o-mini.
- **Async Processing Pipeline** - Upload completes instantly; transcription and summarization run in the background with live status updates.
- **Dark Mode** - Full dark/light theme support with system-aware switching.
- **Self-Hosted** - Your data stays on your server. Local file storage and your own database.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, Turbopack) |
| Language | TypeScript 5 |
| Database | PostgreSQL + Prisma ORM |
| Auth | NextAuth.js v5 (credentials + JWT) |
| UI | Tailwind CSS 4 + shadcn/ui (Radix) |
| Forms | react-hook-form + Zod |
| Transcription | LemonFox AI |
| Summarization | OpenAI GPT-4o-mini |

## Prerequisites

- Node.js 18+
- PostgreSQL
- [LemonFox AI](https://www.lemonfox.ai) API key (transcription)
- [OpenAI](https://platform.openai.com) API key (summarization)

## Quick Start

```bash
# Clone the repo
git clone https://github.com/your-username/DizMeets.git
cd DizMeets

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Set up the database
npx prisma generate
npx prisma migrate dev --name init

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | JWT secret (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | App URL (`http://localhost:3000` for dev) |
| `LEMONFOX_API_KEY` | LemonFox AI API key |
| `OPENAI_API_KEY` | OpenAI API key |

## How It Works

```
Record in browser
    │
    ▼
Upload audio ──► Save to disk
    │
    ▼
Transcribe (async) ──► LemonFox AI (Whisper large-v3)
    │
    ▼
Summarize (async) ──► OpenAI GPT-4o-mini
    │
    ▼
Meeting COMPLETED ──► View summary + transcript
```

The upload endpoint returns immediately. Transcription and summarization run as fire-and-forget async operations, with the frontend polling for status updates.

## Project Structure

```
app/
├── (auth)/                  # Login & signup pages
├── dashboard/               # Meeting list
├── meetings/[id]/           # Individual meeting view
└── api/
    ├── auth/[...nextauth]/  # NextAuth handlers
    ├── meetings/            # Meeting CRUD
    ├── upload/              # Audio upload + processing trigger
    ├── transcribe/          # LemonFox AI integration
    ├── summarize/           # OpenAI integration
    └── audio/[id]/          # Serve audio files

components/
├── meeting-recorder.tsx     # Audio recording logic
├── meeting-card.tsx         # Meeting list cards
├── navbar.tsx               # Navigation bar
├── new-meeting-dialog.tsx   # Create meeting form
└── ui/                      # shadcn/ui components

prisma/
└── schema.prisma            # Database schema
```

## Database Schema

Four main models with a status-based workflow:

- **User** - Authentication and profile
- **Meeting** - Core entity (`SCHEDULED → RECORDING → PROCESSING → COMPLETED`)
- **Transcription** - LemonFox AI result (1:1 with Meeting)
- **Summary** - AI summary with key points array (1:1 with Meeting)

## Available Scripts

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm start            # Start production server
npm run lint         # Run ESLint

npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run migrations
npm run db:push      # Push schema (no migration files)
npm run db:studio    # Prisma Studio GUI (localhost:5555)
```

## Deployment

See [SETUP.md](SETUP.md) for detailed deployment instructions covering:

- VPS setup with Nginx and PM2
- PostgreSQL configuration
- SSL with Certbot
- Production environment variables

**Note**: HTTPS is required in production for browser microphone access (MediaRecorder API).

## Usage

1. **Sign up** at `/signup`
2. **Create a meeting** from the dashboard
3. **Record** - Select your microphone and language, then hit record
4. **Stop recording** - Audio is uploaded and processing begins automatically
5. **View results** - Check the Summary and Transcription tabs on the meeting page

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Recording won't start | Check browser microphone permissions; use HTTPS in production |
| Transcription fails | Verify `LEMONFOX_API_KEY`; check audio is under 100MB |
| Summary fails | Verify `OPENAI_API_KEY`; ensure OpenAI account has credits |
| DB connection error | Check PostgreSQL is running and `DATABASE_URL` is correct |

## License

MIT
