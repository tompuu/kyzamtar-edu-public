# AGENTS.md — Kyzamtar Edu

Platform belajar keluarga pribadi lintas perangkat (**3 HP Android + 1 PC Rumah**) dengan **AI Guru Les Privat** untuk **Farid (Kelas 3 SD)**, **Lutfi (Kelas 5 SD)**, dan **Satria (Kelas 11 / 2 SMA IPS)**, dioptimalkan untuk **VPS Low-RAM (2 GB RAM, sisa disk ~20 GB)** tanpa Docker.

---

## 1. Tech Stack & Arsitektur Ringkas

- **Framework Full-Stack:** Next.js 15 (App Router, TypeScript, `output: 'standalone'`)
- **Styling & Design System:** Tailwind CSS v4 + CSS Variables (**Adaptive Soft & Editorial Neo-Brutalism**: `junior` Comic Pop vs `scholar` Editorial Zine Light/Dark)
- **Database:** SQLite (`WAL` mode) via Prisma ORM (`prisma/schema.prisma` -> `data/kyzamtar.db`) — *0 MB overhead daemon database terpisah di VPS*
- **AI Gateway:** **9Router** (`OpenAI-compatible` endpoint `/v1/chat/completions`) untuk:
  - Peracik Misi Latihan Harian (terjadwal/ter-cache di SQLite)
  - Dialog Bimbingan AI Guru Privat (3 persona usia + *Anti-Joki Socratic Guardrails*)
  - Ekstraksi Materi dari Foto Buku Paket / LKS (Vision model via 9Router, gambar dikompres `< 250 KB` di klien dan tidak ditimbun di disk VPS)
- **Audio / Voice (Khusus SD):** Native Capacitor Plugins (`@capacitor-community/text-to-speech` & `@capacitor-community/speech-recognition` Bahasa Indonesia `id-ID`, izin Android `RECORD_AUDIO`) di dalam `.apk` Android + *fallback* otomatis ke Browser Web Speech API di PC Rumah — *0 beban CPU/RAM di VPS*
- **Video Pembelajaran:** Safe In-App YouTube Embed (`youtube-nocookie.com`, parameter anti-distraksi, tanpa komentar/Shorts, kanal terkurasi)
- **Android Client:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/camera`, `@capacitor/haptics`, `@capacitor-community/text-to-speech`, `@capacitor-community/speech-recognition`) menghasilkan `.apk` ringan yang memuat aplikasi VPS secara layar penuh dengan jembatan fitur native Android
- **Testing:** Vitest + Testing Library (unit & integration), Playwright (smoke E2E)
- **Deployment VPS:** Node.js v22 LTS + PM2 + Nginx Reverse Proxy (tanpa Docker)

---

## 2. Struktur Folder Proyek

```text
kyzamtar-edu/
├── AGENTS.md                 # Panduan arsitektur, command, env, & gotchas
├── docs/
│   ├── PRD.md                # Spesifikasi produk, kurikulum, AI guardrails, & acceptance criteria
│   ├── DESIGN.md             # Adaptive Neo-Brutalism Design System (Comic Pop SD vs Editorial Zine SMA)
│   └── PLAN.md               # Rencana implementasi bertahap & checklist verifikasi TDD
├── prisma/
│   ├── schema.prisma         # Skema SQLite (ChildProfile, Subject, Chapter, WeeklySchedule, MaterialSource, DailyMission, MissionQuestion, QuestionAttempt, TutorMessage)
│   └── seed.ts               # Pre-seed Kurikulum Merdeka (3 SD, 5 SD, 11 SMA IPS), jadwal mapel mingguan awal, & video kurasi
├── src/
│   ├── app/
│   │   ├── (auth)/           # Gate Kode Keluarga & Layar Pilih Profil (Netflix-style di PC / Auto-redirect di HP)
│   │   ├── junior/           # Ruang Belajar Mode Junior ("Comic Pop" — Farid 3 SD & Lutfi 5 SD)
│   │   ├── scholar/          # Ruang Belajar Mode Scholar ("Editorial Zine" — Satria 11 SMA IPS)
│   │   ├── parent/           # Dashboard Orang Tua (dilindungi PIN: Jadwal Mapel Mingguan, Bab Aktif, YouTube, Foto Buku, Analitik)
│   │   └── api/              # Route handlers (auth, schedule, chapters, missions, tutor/chat, materials, cron/daily)
│   ├── components/
│   │   ├── brutal/           # Primitif UI Neo-Brutalism (BrutalCard, BrutalButton, BrutalProgress, BrutalBadge)
│   │   ├── media/            # SafeYouTubePlayer, BookPhotoUploader (client WebP compressor), VoiceControls
│   │   ├── mission/          # Komponen soal interaktif SD (visual/suara) & SMA (HOTS/flashcard)
│   │   └── tutor/            # Panel diskusi AI Guru Privat (Junior Bubble vs Scholar Socratic Thread)
│   └── lib/
│       ├── ai/               # Client 9Router, prompt Sokratik 3 persona, generator misi harian, vision parser
│       ├── auth/             # Session cookie keluarga & verifikasi PIN Orang Tua (rate-limited)
│       ├── curriculum/       # Data benih Kurikulum Merdeka Fase B, Fase C, dan Fase F IPS
│       └── youtube/          # Parser & validator URL YouTube aman (tolak Shorts acak/link non-YouTube)
├── android/                  # Proyek Capacitor Android untuk kompilasi file .apk
└── scripts/
    └── extract-design-ref.ts # Skrip bantu riset/ekstraksi referensi publik bila diperlukan
```

---

## 3. Command Utama

```bash
# Development lokal
npm run dev                   # Menjalankan Next.js di port 3140

# Database (SQLite)
npx prisma migrate dev        # Jalankan migrasi skema SQLite
npm run db:seed               # Isi katalog awal Kurikulum Merdeka (3 SD, 5 SD, 11 SMA IPS)

# Kualitas Kode & Verifikasi Wajib Sebelum Commit / Deploy
npm run typecheck             # tsc --noEmit
npm run lint                  # ESLint check
npm test                      # Vitest unit & API tests
npm run build                 # Build Next.js standalone (selalu jalankan di Mac lokal, BUKAN di VPS 2GB!)

# Build APK Android (Capacitor - dijalankan di Mac lokal)
npx cap sync android          # Sinkronisasi konfigurasi Capacitor ke folder android/
cd android && ./gradlew assembleDebug   # Menghasilkan file APK siap instal ke 3 HP anak
```

---

## 4. Port & Environment Variables (`.env`)

- **Port Default Aplikasi:** `3140` (dipilih khusus agar tidak bentrok dengan port `3000`/`3001`/`8080` service lain di VPS)

```ini
PORT=3140
DATABASE_URL="file:../data/kyzamtar.db"

# Autentikasi Privat Keluarga
FAMILY_ACCESS_CODE="isi-kode-keluarga"
PARENT_PIN="123456"
SESSION_SECRET="minimal-32-karakter-acak-aman"

# Konfigurasi 9Router (OpenAI-Compatible Gateway)
NINEROUTER_BASE_URL="http://127.0.0.1:20128/v1"
NINEROUTER_API_KEY="isi-api-key-9router"
# Opsional: override nama model sesuai provider OpenAI-compatible / 9Router Anda
# NINEROUTER_MODEL_FAST="model-cepat"
# NINEROUTER_MODEL_REASONING="model-reasoning"
# NINEROUTER_MODEL_VISION="model-vision"

# Keamanan Trigger Cron Lokal di VPS & Domain Produksi HTTPS
CRON_SECRET="token-internal-cron-harian"
NEXT_PUBLIC_APP_URL="https://edu.example.com"
```

---

## 5. Gotchas & Aturan Ketat VPS Low-RAM (2 GB RAM / ~20 GB Sisa Disk)

1. **DILARANG `npm run build` langsung di VPS 2 GB:** Kompilasi TypeScript/Next.js memakan `> 1.2 GB` RAM dan berisiko memicu OOM Killer. Selalu *build* `.next/standalone` di Mac lokal lalu *rsync* artifact tipis ke VPS.
2. **Jangan Simpan File Gambar/Video Mentah di Disk VPS:**
   - Video pembelajaran **wajib** via *Safe YouTube Embed* (`0 MB` disk).
   - Foto buku/LKS **wajib** dikompres di browser/HP (`canvas` WebP maks lebar `1024px`, `< 250 KB`), dikirim ke model Vision 9Router untuk diekstrak menjadi teks ringkasan/konsep di SQLite, lalu payload gambar dibuang dari memori.
3. **SQLite WAL & Koeksistensi RAM dengan 9Router di VPS 2 GB yang Sama:** Karena **9Router** berjalan di VPS 2 GB yang sama (`http://127.0.0.1:20128/v1`), jalankan PM2 dalam mode `fork` (`instances: 1`, `NODE_OPTIONS="--max-old-space-size=256"`, `max_memory_restart: "320M"`) agar `kyzamtar-edu` dan `9Router` hidup berdampingan dengan lega tanpa berebut RAM.
4. **Anti-Joki Guardrail:** Sistem prompt Guru AI tidak boleh pernah langsung memberikan huruf/angka kunci jawaban saat soal masih berstatus *belum selesai dicoba* oleh anak.
