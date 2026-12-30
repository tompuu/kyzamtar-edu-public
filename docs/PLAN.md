# Kyzamtar Edu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun aplikasi belajar keluarga lintas perangkat (3 HP Android via Capacitor `.apk` + 1 PC Web) dengan Adaptive Neo-Brutalism UI, lintas sumber belajar (Buku Kurikulum Merdeka + Safe YouTube + Foto LKS), Misi Harian pra-racik, dan AI Guru Privat berbasis 9Router yang ringan untuk VPS 2 GB RAM.

**Architecture:** Aplikasi full-stack monolitik ramping menggunakan Next.js 15 (`output: 'standalone'`) + SQLite (`WAL` mode via Prisma) yang berjalan dalam satu proses PM2 di VPS (`< 250 MB` RAM). Seluruh audio TTS/STT dan kompresi foto kamera diproses di sisi klien (Android/Browser), sedangkan backend mengelola sesi keluarga, katalog Kurikulum Merdeka, pra-racik misi harian terjadwal, ekstraksi teks foto LKS, dan guardrails Sokratik ke gateway OpenAI-compatible **9Router**.

**Tech Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Prisma ORM + SQLite, Vitest + Testing Library, Capacitor 7 (`@capacitor/android`, `@capacitor/camera`, `@capacitor/haptics`, `@capacitor-community/text-to-speech`, `@capacitor-community/speech-recognition`), 9Router OpenAI-compatible REST API.

**Spec:** `docs/PRD.md` dan `docs/DESIGN.md`

## Global Constraints

- Port aplikasi wajib `3140`, di-serve di balik Nginx HTTPS **`https://edu.example.com`**; konfigurasi Next.js wajib mengaktifkan `output: 'standalone'`.
- Cookie sesi wajib menyetel `httpOnly: true`, `sameSite: 'lax'`, dan `secure: process.env.NODE_ENV === 'production'`. Capacitor `server.url` menunjuk ke `https://edu.example.com` (tanpa cleartext HTTP di produksi).
- Database wajib SQLite (`WAL` mode) tanpa ketergantungan Docker atau daemon DB eksternal.
- Gambar upload dari kamera wajib ditolak oleh API jika payload melebihi `400 KB` (klien wajib mengompres ke WebP `<= 1024px`, target `< 250 KB`) dan dilarang ditulis permanen ke disk VPS.
- Video YouTube hanya boleh dirender melalui `https://www.youtube-nocookie.com/embed/<11-char-id>` dengan validasi ketat ID 11 karakter; link non-YouTube atau *Shorts* tanpa flag persetujuan orang tua wajib ditolak.
- Prompt AI Guru Privat wajib menerapkan aturan *Anti-Joki*: dilarang mengeluarkan kunci jawaban eksplisit pada soal misi yang belum dijawab tuntas oleh anak.
- Seluruh UI wajib menerapkan token `[data-theme="junior"]`, `[data-theme="scholar-light"]`, dan `[data-theme="scholar-dark"]` sesuai `docs/DESIGN.md`.

## Review Focus

1. **9Router Timeout / Provider Fallback Lambat:** Saat 9Router gagal merespons dalam `20 detik` atau mengembalikan HTTP 5xx, aplikasi tidak boleh crash atau meninggalkan layar kosong—Misi Harian harus memiliki generator soal *fallback* deterministik dari konsep inti bab SQLite, dan chat AI menampilkan pesan ramah untuk mencoba lagi.
2. **Anak Meminta Kunci Jawaban Langsung ("Kasih tahu aja jawabannya A, B, C, atau D"):** Validator prompt & filter respons pada `src/lib/ai/tutor.ts` harus menahan bocoran jawaban langsung saat status `QuestionAttempt` masih belum selesai, menggantinya dengan *scaffolding hint*.
3. **URL YouTube Kotor / Berbahaya / Shorts:** Input URL seperti `youtube.com/shorts/...`, URL phishing mirip YouTube, atau parameter autoplay liar harus dibersihkan/ditolak oleh `parseSafeYouTubeUrl()`.
4. **Brute-Force PIN Dashboard Orang Tua & Akses Silang Anak SD:** Endpoint mutasi Bab Aktif SD dan pengaturan orang tua wajib memverifikasi sesi `parent_unlocked` dan menerapkan *rate-limit* maksimal 5 kegagalan PIN per 5 menit.
5. **Foto LKS Resolusi Tinggi (12 MP / 8 MB) dari HP Android:** Kompresor klien wajib mengecilkan dimensi sebelum request, dan endpoint `/api/materials/photo` wajib menolak payload mentah `> 400 KB` dengan HTTP `413` agar RAM VPS 2 GB tidak melonjak.

---

## Pemetaan File Utama

- `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.example` — Konfigurasi dasar proyek & build standalone.
- `prisma/schema.prisma`, `src/lib/db.ts`, `src/lib/curriculum/seed-data.ts`, `prisma/seed.ts` — Skema SQLite (`WAL`), koneksi singleton, dan benih Kurikulum Merdeka (Lutfi 2 SD, Farid 3 SD, Satria 11 SMA IPS).
- `src/lib/auth/session.ts`, `src/lib/auth/pin-limiter.ts`, `src/app/api/auth/family/route.ts`, `src/app/api/auth/parent-pin/route.ts` — Cookie sesi keluarga (90 hari) & proteksi PIN Orang Tua ber-*rate-limit*.
- `src/lib/youtube/safe-youtube.ts` — Validator & ekstraktor ID YouTube aman + blokir Shorts tanpa izin.
- `src/lib/ai/ninerouter.ts`, `src/lib/ai/personas.ts`, `src/lib/ai/mission-generator.ts`, `src/lib/ai/tutor.ts`, `src/lib/ai/vision-extractor.ts` — Integrasi 9Router (chat, JSON mission builder + fallback lokal, Socratic guardrails, ekstraksi teks foto buku).
- `src/app/globals.css`, `src/components/brutal/*` — Token CSS Adaptive Neo-Brutalism & primitif komponen taktil.
- `src/components/media/SafeYouTubePlayer.tsx`, `src/components/media/VoiceControls.tsx`, `src/components/media/BookPhotoUploader.tsx` — Komponen multimodal bebas beban VPS.
- `src/app/page.tsx`, `src/app/junior/[slug]/page.tsx`, `src/app/scholar/page.tsx`, `src/app/parent/page.tsx` — Antarmuka Pemilihan Profil, Ruang Belajar SD, Ruang Belajar SMA IPS, dan Dashboard Bapak.
- `capacitor.config.ts`, `scripts/pm2.config.cjs` — Konfigurasi pembungkus Android `.apk` & deployment PM2 hemat RAM (`max_memory_restart: "350M"`).

---

### Task 1: Fondasi Proyek Next.js Standalone, Vitest, & Skema SQLite Kurikulum Merdeka

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `prisma/schema.prisma`, `src/lib/db.ts`, `src/lib/curriculum/seed-data.ts`, `prisma/seed.ts`
- Test: `src/lib/curriculum/__tests__/seed-data.test.ts`

**Interfaces:**
- Produces:
  - Prisma models: `ChildProfile` (`slug: "lutfi" | "farid" | "satria"`, `gradeLabel`, `uiMode: "JUNIOR" | "SCHOLAR"`, `weakConceptsJson`), `Subject`, `Chapter` (`isActiveThisWeek`, `coreConceptsMd`), `WeeklySchedule` (`childId`, `dayOfWeek: 0..6`, `subjectId`, unique `(childId, dayOfWeek)`), `MaterialSource` (`type: "KEMENDIKBUD" | "YOUTUBE" | "PHOTO_EXTRACT"`, `youtubeId`, `extractedText`), `DailyMission` (`childId`, `chapterId`, `missionDate`, `status`, unique `(childId, chapterId, missionDate)`), `MissionQuestion`, `QuestionAttempt`, `TutorMessage`.
  - `SEED_PROFILES` dan `seedDatabase(prisma)` yang mengisi katalog lengkap Kelas 2 SD, Kelas 3 SD (termasuk IPAS), Kelas 11 SMA IPS (Ekonomi, Sosiologi, Geografi, Sejarah, Matematika, Literasi), beserta **jadwal mapel default Senin–Minggu (`WeeklySchedule`)** untuk ketiga anak.

- [ ] **Step 1: Inisialisasi proyek Next.js 15 + TypeScript + Tailwind + Prisma SQLite + Vitest dan tulis tes gagal untuk struktur kurikulum**
  Buat `src/lib/curriculum/__tests__/seed-data.test.ts` yang memverifikasi ketiga profil (`lutfi` -> `JUNIOR`, `farid` -> `JUNIOR`, `satria` -> `SCHOLAR`), keberadaan mapel IPAS di Kelas 3 SD, serta Ekonomi/Sosiologi/Geografi/Sejarah di Kelas 11 SMA IPS, masing-masing minimal memiliki bab awal beserta ringkasan konsep inti.
- [ ] **Step 2: Jalankan Vitest dan pastikan tes gagal**
  Run: `npm test -- src/lib/curriculum/__tests__/seed-data.test.ts`
  Expected: FAIL karena modul `seed-data.ts` belum dibuat.
- [ ] **Step 3: Implementasikan `prisma/schema.prisma`, `src/lib/db.ts` (mengaktifkan `PRAGMA journal_mode = WAL;`), `src/lib/curriculum/seed-data.ts`, dan `prisma/seed.ts`**
  Pastikan `next.config.ts` menyetel `output: 'standalone'` dan `.gitignore` mengecualikan `.env*`, `data/*.db*`, `node_modules`, `.next`, dan build artifact Android.
- [ ] **Step 4: Jalankan migrasi SQLite, seed database, dan jalankan tes**
  Run: `npx prisma db push && npm run db:seed && npm test -- src/lib/curriculum/__tests__/seed-data.test.ts`
  Expected: PASS dengan 3 profil anak dan seluruh mapel Kurikulum Merdeka terisi.

---

### Task 2: Autentikasi Privat Keluarga, PIN Orang Tua (Rate-Limited), & Validator YouTube Aman

**Files:**
- Create: `src/lib/auth/session.ts`, `src/lib/auth/pin-limiter.ts`, `src/lib/youtube/safe-youtube.ts`
- Create: `src/app/api/auth/family/route.ts`, `src/app/api/auth/parent-pin/route.ts`
- Test: `src/lib/auth/__tests__/auth-and-youtube.test.ts`

**Interfaces:**
- Produces:
  - `createFamilySessionToken()`, `verifyFamilySessionToken(token)`, `createParentSessionToken()`, `verifyParentSessionToken(token)` (HMAC SHA-256 cookie tokens).
  - `checkAndRecordPinAttempt(ipKey: string, isValid: boolean): { allowed: boolean; retryAfterSec: number }` (maks 5 gagal / 5 menit).
  - `parseSafeYouTubeUrl(url: string, options?: { allowShorts?: boolean }): { ok: true; videoId: string; embedUrl: string } | { ok: false; reason: string }`.

- [ ] **Step 1: Tulis tes gagal di `src/lib/auth/__tests__/auth-and-youtube.test.ts`**
  Uji: (1) token sesi keluarga valid vs dimanipulasi, (2) percobaan PIN salah ke-6 dikunci dengan `allowed: false`, (3) URL `youtu.be/dQw4w9WgXcQ` menghasilkan `https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&playsinline=1`, sedangkan URL `youtube.com/shorts/abc12345678` (tanpa `allowShorts`) dan domain non-YouTube ditolak.
- [ ] **Step 2: Jalankan tes untuk memastikan gagal**
  Run: `npm test -- src/lib/auth/__tests__/auth-and-youtube.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implementasikan modul sesi, rate-limiter PIN, parser YouTube aman, dan API route `/api/auth/family` serta `/api/auth/parent-pin`**
- [ ] **Step 4: Jalankan tes dan verifikasi lulus**
  Run: `npm test -- src/lib/auth/__tests__/auth-and-youtube.test.ts`
  Expected: PASS.

---

### Task 3: Engine AI 9Router — 3 Persona Usia, Anti-Joki Socratic Guardrails, Pra-Racik Misi, & Ekstraktor Foto LKS

**Files:**
- Create: `src/lib/ai/ninerouter.ts`, `src/lib/ai/personas.ts`, `src/lib/ai/tutor.ts`, `src/lib/ai/mission-generator.ts`, `src/lib/ai/vision-extractor.ts`
- Create: `src/app/api/missions/today/route.ts`, `src/app/api/cron/daily-missions/route.ts`, `src/app/api/tutor/chat/route.ts`, `src/app/api/materials/photo/route.ts`, `src/app/api/admin/ninerouter/route.ts`
- Test: `src/lib/ai/__tests__/ai-engine.test.ts`

**Interfaces:**
- Consumes: Prisma models (`ChildProfile`, `Chapter`, `MaterialSource`, `DailyMission`, `QuestionAttempt`).
- Produces:
  - `callNineRouter({ modelTier: "fast" | "reasoning" | "vision", messages, timeoutMs }): Promise<string>`
  - `buildTutorSystemPrompt(profile, chapter, activeQuestion, attemptCount): string` + `sanitizeAntiJokiResponse(reply, activeQuestion, isSolved): string`
  - `getOrGenerateTodayMission(childSlug: string, overrideChapterId?: string): Promise<DailyMissionWithQuestions>` (secara default membaca mapel jadwal hari ini dari `WeeklySchedule` di zona waktu `Asia/Jakarta`, atau `overrideChapterId` jika anak memilih belajar mapel ekstra untuk ulangan; dilengkapi *fallback* soal lokal jika 9Router timeout/down)
  - `extractLessonFromImageDataUrl(dataUrl: string, gradeLabel: string): Promise<{ summaryMd: string; sampleQuestionsJson: string }>` (menolak payload `> 400 KB` dengan error `PAYLOAD_TOO_LARGE`).

- [ ] **Step 1: Tulis tes gagal di `src/lib/ai/__tests__/ai-engine.test.ts`**
  Uji 5 perilaku kritis dari *Review Focus*:
  1. Persona `lutfi` (2 SD) membatasi panjang kalimat & ramah TTS, sedangkan persona `satria` (11 SMA IPS) memuat instruksi Sokratik kausalitas IPS.
  2. Ketika `isSolved === false` dan anak meminta jawaban langsung, `sanitizeAntiJokiResponse` menahan bocoran opsi jawaban benar eksplisit.
  3. Ketika `callNineRouter` melempar timeout/500, `getOrGenerateTodayMission` tetap mengembalikan paket Misi Harian *fallback* yang valid dari `coreConceptsMd` bab aktif.
  4. `extractLessonFromImageDataUrl` menolak payload gambar `> 400 KB` dan tidak menulis file apa pun ke disk.
  5. Endpoint `/api/cron/daily-missions` menolak panggilan tanpa header `Authorization: Bearer ${CRON_SECRET}`.
- [ ] **Step 2: Jalankan tes untuk memastikan gagal**
  Run: `npm test -- src/lib/ai/__tests__/ai-engine.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implementasikan client 9Router, 3 persona, anti-joki sanitizer, mission generator + fallback, vision extractor, dan ke-4 API routes**
- [ ] **Step 4: Jalankan tes dan pastikan seluruh kasus lulus**
  Run: `npm test -- src/lib/ai/__tests__/ai-engine.test.ts`
  Expected: PASS.

---

### Task 4: Adaptive Neo-Brutalism Design System & Komponen Multimodal (Suara, YouTube Aman, Kamera WebP)

**Files:**
- Modify: `src/app/layout.tsx`, `src/app/globals.css`
- Create: `src/components/brutal/BrutalCard.tsx`, `src/components/brutal/BrutalButton.tsx`, `src/components/brutal/BrutalProgress.tsx`, `src/components/brutal/ThemeContainer.tsx`
- Create: `src/components/media/SafeYouTubePlayer.tsx`, `src/components/media/VoiceControls.tsx`, `src/components/media/BookPhotoUploader.tsx`
- Test: `src/components/media/__tests__/multimodal-components.test.tsx`

**Interfaces:**
- Consumes: `parseSafeYouTubeUrl` dari Task 2.
- Produces:
  - Token CSS lengkap di `globals.css` untuk `[data-theme="junior"]`, `[data-theme="scholar-light"]`, `[data-theme="scholar-dark"]` + font Google (`Fredoka`, `Nunito`, `Space Grotesk`, `Plus Jakarta Sans`).
  - `VoiceControls` (mendeteksi `Capacitor.isNativePlatform()` untuk memakai `@capacitor-community/text-to-speech` & `@capacitor-community/speech-recognition` `id-ID` di Android `.apk`, serta *fallback* ke `window.speechSynthesis` / `SpeechRecognition` di browser PC rumah).
  - `BookPhotoUploader` (mengompres file gambar via HTML5 `<canvas>` ke `image/webp` maks lebar `1024px` `< 250 KB`, mendukung `mode="homework-chat"` untuk bimbingan `Tanya PR` sementara dan `mode="chapter-material"` untuk suplemen bab permanen di Dashboard Orang Tua / Satria).

- [ ] **Step 1: Tulis tes komponen gagal di `src/components/media/__tests__/multimodal-components.test.tsx`**
  Uji: `SafeYouTubePlayer` hanya merender iframe `youtube-nocookie.com/embed/...` untuk URL valid dan menampilkan pesan aman untuk URL ditolak; `ThemeContainer` menerapkan atribut `data-theme` yang tepat untuk `junior`, `scholar-light`, dan `scholar-dark`.
- [ ] **Step 2: Jalankan tes untuk memastikan gagal**
  Run: `npm test -- src/components/media/__tests__/multimodal-components.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implementasikan `globals.css`, primitif `Brutal*`, `SafeYouTubePlayer`, `VoiceControls`, dan `BookPhotoUploader`**
- [ ] **Step 4: Jalankan tes komponen dan pastikan lulus**
  Run: `npm test -- src/components/media/__tests__/multimodal-components.test.tsx`
  Expected: PASS.

---

### Task 5: Halaman Utama Aplikasi — Pilih Profil, Ruang Junior (Lutfi & Farid), Ruang Scholar (Satria), & Dashboard Bapak

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/login/page.tsx`, `src/app/junior/[slug]/page.tsx`, `src/app/scholar/page.tsx`, `src/app/parent/page.tsx`
- Create: `src/app/api/schedule/route.ts`, `src/app/api/chapters/toggle/route.ts`, `src/app/api/materials/youtube/route.ts`, `src/app/api/missions/attempt/route.ts`
- Test: `src/app/__tests__/mission-flow.test.ts`

**Interfaces:**
- Consumes: API routes & komponen dari Task 1–4.
- Produces:
  - Alur lengkap pemilihan profil (dengan opsi *"Ingat HP ini untuk Lutfi / Farid / Satria"* via cookie profil perangkat).
  - Ruang belajar Junior (`/junior/lutfi` & `/junior/farid`): Langsung menampilkan **1 Misi Fokus Utama** sesuai jadwal mapel hari ini (`WeeklySchedule`), tombol opsional *"Belajar Mapel Lain"*, Video YouTube Aman, kartu soal visual 3D Neo-Brutalism, umpan balik *Gentle Peach*, balon Guru AI bersuara + mikrofon, tab `Tanya PR` kamera sementara, dan pengingat istirahat mata 25 menit.
  - Ruang belajar Scholar (`/scholar` untuk Satria): Toggle *Paper Zine / Obsidian Dark*, Misi Fokus Jadwal Hari Ini + pemilih mapel/bab aktif & pengatur jadwal pribadi, soal HOTS + *Flashcards*, diskusi Mentor Sokratik dengan *argument chips*, upload foto LKS.
  - Dashboard Orang Tua (`/parent` ber-PIN): Ringkasan progres 3 anak, matriks **Setting Jadwal Mapel (Senin–Minggu)**, pengatur Bab Aktif minggu ini, form tambah video YouTube per bab, upload foto buku paket permanen, tombol racik ulang misi, dan riwayat chat AI.

- [ ] **Step 1: Tulis tes integrasi alur pengerjaan misi & kontrol bab di `src/app/__tests__/mission-flow.test.ts`**
  Uji: pencatatan jawaban salah vs benar pada `/api/missions/attempt` memperbarui bintang/streak dan catatan `weakConceptsJson`, serta mutasi Bab Aktif SD melalui `/api/chapters/toggle` wajib menolak request tanpa sesi PIN Orang Tua (sementara profil `satria` diizinkan mengatur bab SMA-nya sendiri).
- [ ] **Step 2: Jalankan tes untuk memastikan gagal**
  Run: `npm test -- src/app/__tests__/mission-flow.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implementasikan seluruh API pendukung dan ke-4 halaman antarmuka responsif (Mobile Android & Desktop PC)**
- [ ] **Step 4: Jalankan seluruh test suite dan typecheck**
  Run: `npm run typecheck && npm test`
  Expected: PASS seluruh test suite.

---

### Task 6: Pembungkus Android Capacitor (`.apk`), Konfigurasi PM2 Low-RAM VPS, & Verifikasi Build Akhir

**Files:**
- Create: `capacitor.config.ts`, `public/manifest.json`, `public/offline-shell/index.html`, `scripts/pm2.config.cjs`
- Modify: `package.json`

**Interfaces:**
- Produces:
  - Konfigurasi Capacitor Android (`appId: "id.kyzamtartech.edu"`, `appName: "Kyzamtar Edu"`, `server.url: "https://edu.example.com"`) dengan layar penghubung ramah anak (`public/offline-shell/index.html`) serta plugin kamera, haptik, TTS, dan STT native Android.
  - Konfigurasi PM2 `scripts/pm2.config.cjs` (`instances: 1`, `exec_mode: "fork"`, `node_args: "--max-old-space-size=256"`, `max_memory_restart: "320M"`, `PORT: 3140`) agar hemat RAM saat berbagi VPS 2 GB dengan proses **9Router**.

- [ ] **Step 1: Konfigurasikan PWA Manifest, `capacitor.config.ts`, fallback shell Android, serta `scripts/pm2.config.cjs`**
- [ ] **Step 2: Inisialisasi platform Android Capacitor (`npx cap add android` / `npx cap sync android`) dan pastikan struktur project Android terbentuk rapi**
- [ ] **Step 3: Jalankan verifikasi kualitas menyeluruh (`typecheck`, `lint`, `test`, `build` standalone) + uji smoke visual di browser lokal**
  Run: `npm run typecheck && npm run lint && npm test && npm run build`
  Expected: Exit code `0`, folder `.next/standalone` terbentuk bersih dan siap di-deploy ke VPS maupun dibungkus menjadi `.apk` setelah URL VPS dikunci.
