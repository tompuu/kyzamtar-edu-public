# Kyzamtar Edu

Cross-device AI learning platform for Indonesian elementary and high school students (Grades 3, 5, and 11 IPS), built with **Next.js 15**, **Prisma + SQLite (WAL)**, **Tailwind CSS v4**, and **Capacitor Android**, optimized to run on a low-RAM VPS (2 GB RAM) without Docker.

> **Note:** This public repository contains anonymized sample student profiles (`Farid`, `Lutfi`, and `Satria`) and placeholder environment configuration.

## Screenshots

| Profile Picker | Junior Mode (Grade 3 SD) |
| :---: | :---: |
| ![Profile Picker](docs/screenshots/01-home-profiles.png) | ![Junior Mode](docs/screenshots/02-junior-mode.png) |

| Scholar Mode (Grade 11 SMA IPS) | Parent Dashboard (PIN-protected) |
| :---: | :---: |
| ![Scholar Mode](docs/screenshots/03-scholar-mode.png) | ![Parent Dashboard](docs/screenshots/04-parent-dashboard.png) |

## Features

- **Adaptive Age-Based UI (`JUNIOR` vs `SCHOLAR`):**
  - **Junior Mode** (*Comic Pop*): Simplified interface for elementary students (Grades 3 & 5) with voice read-aloud and speech input.
  - **Scholar Mode** (*Editorial Zine* Light/Dark): Two-pane study desk for Grade 11 IPS students with flashcards, reading passages, and a Socratic AI mentor.
- **Socratic AI Tutor with Anti-Joki Guardrails:**
  - Connects to any OpenAI-compatible gateway (`9Router` by default).
  - Three age-tuned personas that guide students step-by-step instead of leaking final answers before the student finishes attempting a question.
  - Includes a pre-quiz **Comprehension Gate** before unlocking daily practice sets.
- **Daily Mission Generator & Curated Curriculum:**
  - Seeded with Indonesia's *Kurikulum Merdeka* across Grades 3, 5, and 11 IPS (`prisma/seed.ts` + question banks in `imports/`).
  - Fallback question generator ensures daily missions still work when the AI gateway is unavailable.
- **Multimodal Learning & Voice Support:**
  - Client-side WebP compression (`< 250 KB`) for textbook/homework photo extraction via Vision models without storing raw images on disk.
  - Distraction-free YouTube embeds via `youtube-nocookie.com` with strict URL validation.
  - Text-to-Speech (optional Google Cloud TTS with monthly quota cap, `msedge-tts` fallback, and native Capacitor/Web Speech API).
- **Parent Dashboard (`/parent`):**
  - Protected by a rate-limited PIN and signed `httpOnly` session cookies.
  - Manage weekly subject schedules, active chapters, curated YouTube links, TTS voice settings, and student progress resets.
- **Android Client (`android/`):**
  - Lightweight Capacitor wrapper with camera, haptics, TTS, and speech recognition plugins.

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, `output: 'standalone'`)
- **UI:** React 19, Tailwind CSS v4, Lucide Icons
- **Database:** SQLite (`WAL` mode) via Prisma ORM (`prisma/schema.prisma`)
- **Validation:** Zod
- **Testing:** Vitest + React Testing Library
- **Mobile:** Capacitor 7 (Android)
- **Deployment:** Node.js v22 LTS, PM2 (`fork` mode, capped heap), Nginx

## Sample Profiles

| Name | Grade | Curriculum Phase | UI Mode |
| :--- | :--- | :--- | :--- |
| `Farid` | Grade 3 (SD) | Fase B | `JUNIOR` |
| `Lutfi` | Grade 5 (SD) | Fase C | `JUNIOR` |
| `Satria` | Grade 11 IPS (SMA) | Fase F | `SCHOLAR` |

## Project Structure

```text
.
├── AGENTS.md                 # Architecture notes, commands, and low-RAM VPS constraints
├── android/                  # Capacitor Android project
├── deploy/                   # VPS deployment guide and Nginx config
├── docs/                     # PRD, design system, plan, and curriculum index
├── imports/                  # Anonymized question banks (JSON)
├── prisma/                   # SQLite schema and curriculum seed script
├── public/                   # Icons, manifest, and offline shell
├── scripts/                  # Import, sync, PM2, and Caddy helper scripts
└── src/
    ├── app/                  # App Router pages and API route handlers
    ├── components/           # UI primitives, media controls, and workspaces
    └── lib/                  # AI engine, auth/sessions, TTS, curriculum, and security helpers
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and replace the placeholder secrets:

```bash
cp .env.example .env
```

Key environment variables:
- `DATABASE_URL` — SQLite path (default `file:../data/kyzamtar.db`)
- `FAMILY_ACCESS_CODE` — family login gate code
- `PARENT_PIN` — PIN for `/parent` dashboard
- `SESSION_SECRET` — random string (32+ chars; required in production)
- `CRON_SECRET` — bearer token for `POST /api/cron/daily-missions`
- `NINEROUTER_BASE_URL` / `NINEROUTER_API_KEY` — OpenAI-compatible AI gateway endpoint and key

### 3. Initialize Database & Seed Sample Curriculum

```bash
npm run db:push
npm run db:seed
```

### 4. Run Development Server

```bash
npm run dev
```

Open `http://localhost:3140`.

## Scripts

```bash
npm run dev         # Start Next.js dev server on port 3140
npm run typecheck   # TypeScript type checking (tsc --noEmit)
npm test            # Run Vitest unit and component tests
npm run build       # Build Next.js standalone bundle
npm run db:push     # Push Prisma schema to SQLite
npm run db:seed     # Seed sample profiles, subjects, chapters, and schedules
```

### Android APK (Optional)

```bash
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Deployment Notes

For low-RAM VPS environments (2 GB RAM):
- Build `.next/standalone` locally rather than on the VPS to avoid OOM errors.
- Run PM2 in `fork` mode with `instances: 1` and a capped Node heap (see `ecosystem.config.cjs`).
- Detailed steps are available in [deploy/VPS_DEPLOY.md](deploy/VPS_DEPLOY.md).

## License

This project is licensed under the [MIT License](LICENSE).
