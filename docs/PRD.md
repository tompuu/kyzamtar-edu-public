# Product Requirements Document (PRD) — Kyzamtar Edu

## 1. Tujuan & Latar Belakang (*Intent & The Why*)

**Kyzamtar Edu** adalah platform belajar mandiri keluarga yang dirancang khusus untuk tiga kakak-beradik dengan jenjang sekolah yang jauh berbeda:
1. **Farid** — Kelas 3 SD (~8–9 tahun, Fase B Kurikulum Merdeka)
2. **Lutfi** — Kelas 5 SD (~10–11 tahun, Fase C Kurikulum Merdeka)
3. **Satria** — Kelas 11 / Kelas 2 SMA Rumpun IPS (~16–17 tahun, Fase F Kurikulum Merdeka & persiapan SNBT Soshum)

Ketiganya masing-masing memegang **HP Android pribadi**, ditambah **1 PC di rumah** yang dipakai bergantian. Tujuan utama produk ini adalah menghadirkan **rutinitas latihan harian mandiri (10–15 menit/hari)** yang selalu selaras dengan materi yang sedang diajarkan di sekolah saat ini, dilengkapi **AI Agent sebagai guru les privat** tanpa gangguan iklan, tanpa *YouTube Shorts*, dan tanpa tampilan yang salah sasaran usia.

---

## 2. Goals, Non-Goals, & Anti-Goals

### Goals (Sasaran Utama)
- Menyediakan **Misi Latihan Harian** yang langsung terbuka cepat (`< 1 detik`) karena sudah dipra-racik ke database SQLite dari bab sekolah yang sedang aktif.
- Menghadirkan **Adaptive Dual-Mode UI** dalam satu aplikasi: *Comic Pop Neo-Brutalism* yang ramah suara untuk SD (Lutfi & Farid) dan *Editorial Zine Neo-Brutalism* (Light & Dark) yang dewasa untuk SMA (Satria).
- Menggabungkan **4 sumber belajar lintas platform** di tiap bab tanpa membebani disk VPS:
  1. Katalog Bab & Konsep Inti **Buku Teks Resmi Kurikulum Merdeka Kemendikbud**.
  2. **Video YouTube Edukasi Terkurasi** yang diputar aman di dalam aplikasi (*in-app distraction-free player*).
  3. **Suplemen Foto Buku Paket / LKS Sekolah** lewat kamera HP Android.
  4. **AI Guru Privat (via 9Router)** untuk bimbingan bertahap & diskusi Sokratik.
- Memungkinkan orang tua memantau progres ketiganya dan mengatur bab aktif mingguan melalui **Dashboard Orang Tua**.

### Non-Goals (Di Luar Ruang Lingkup Saat Ini)
- Registrasi publik multi-keluarga, *payment gateway*, atau fitur sosial/*leaderboard* dengan orang luar.
- Penyimpanan/hosting file video MP4 sendiri di VPS.
- *Scraping* ilegal yang menembus *paywall* login, DRM, atau proteksi anti-bot/CAPTCHA milik bimbel komersial berbayar.
- Mode pengerjaan AI *offline* tanpa internet (karena sinkronisasi PC-HP dan 9Router memerlukan jaringan).

### Anti-Goals (Kegagalan Produk Meski Secara Teknis Jalan)
- **Menjadi Mesin Contekan / Joki PR:** AI langsung membocorkan kunci jawaban tanpa memancing anak berpikir terlebih dahulu.
- **Bocor ke Distraksi YouTube:** Anak mengeklik area video lalu terlempar keluar ke aplikasi YouTube reguler dan menonton *YouTube Shorts* / video game.
- **Salah Nuansa Usia:** Satria (2 SMA) disuguhi maskot kekanak-kanakan, atau Farid (3 SD) dipaksa mengetik kalimat panjang di layar kecil.
- **VPS Tumbang (OOM / Disk Penuh):** Layanan memakan RAM berlebihan atau menimbun foto beresolusi besar di sisa disk VPS ~20 GB.

---

## 3. Batasan Lingkungan (*Constraints*)

- **Kapasitas VPS & Domain Produksi:** RAM total 2 GB (~1 GB tersedia), Disk 40 GB (~20 GB tersedia). Tanpa Docker; wajib ringan di bawah PM2 + Nginx (`< 250 MB` RAM runtime) dan diakses melalui domain HTTPS resmi **`https://edu.example.com`** (SSL Let's Encrypt) sehingga *Secure Cookie*, *YouTube Embed Origin*, mikrofon browser PC, dan jembatan native Capacitor Android berjalan aman tanpa mode *cleartext*.
- **AI Gateway:** Menggunakan **9Router** (`OpenAI-compatible` endpoint `/v1/chat/completions`) dengan dukungan *multi-model routing* (teks cepat, *reasoning*, dan *vision*).
- **Perangkat Klien:** 3 HP Android (via `.apk` Capacitor yang terhubung ke `https://edu.example.com`) + 1 Browser Desktop PC Rumah.

---

## 4. Evaluasi Pendekatan Teknis (*Approaches Considered*)

| Pendekatan | Ringkasan | Trade-off | Keputusan |
| :--- | :--- | :--- | :--- |
| **1. Next.js Standalone + SQLite + Capacitor `.apk`** | Satu aplikasi full-stack TypeScript di VPS + pembungkus `.apk` Android native (Kamera, Suara, Haptic). | (+) Paling irit RAM VPS (1 proses PM2), tampilan PC & HP sinkron, update fitur di VPS otomatis masuk ke 3 HP tanpa kirim ulang `.apk`. (-) Butuh koneksi ke VPS saat dipakai. | **DIPILIH** |
| **2. React Native (Expo) + API Terpisah** | Klien native Expo Android & Expo Web + backend REST tipis di VPS. | (+) Komponen UI native OS Android. (-) Perubahan UI butuh *rebuild/OTA* `.apk`, layout teks panjang IPS di PC Web kurang optimal. | Ditolak |
| **3. Flutter (Android + Web) + API Terpisah** | Engine grafis Flutter untuk Android & Web. | (+) Kuat untuk animasi menyerupai *game*. (-) Flutter Web berat untuk baca/salin wacana IPS panjang di PC & keluar dari ekosistem TypeScript proyek Bapak. | Ditolak |

---

## 5. Spesifikasi Fitur Inti

### 5.1 Pemilihan Profil & Sesi Perangkat
- **Kode Akses Keluarga:** Saat pertama kali membuka aplikasi di HP baru atau PC rumah, pengguna memasukkan `FAMILY_ACCESS_CODE` satu kali (tersimpan 90 hari lewat *httpOnly cookie*).
- **Mode Perangkat Pribadi vs Bersama:**
  - Di HP pribadi masing-masing anak, pengguna mencentang *"Ini HP milik Lutfi / Farid / Satria"* sehingga aplikasi selalu langsung terbuka ke ruang belajar anak tersebut.
  - Di PC rumah, aplikasi membuka **Layar Pilih Profil Keluarga** (kartu Lutfi, Farid, Satria, dan tombol Dashboard Orang Tua ber-PIN).

### 5.2 Katalog Kurikulum Merdeka Hybrid (Lapisan 1)
Database sudah di-*seed* sejak awal dengan struktur mata pelajaran, bab semester 1 & 2, tujuan pembelajaran, dan ringkasan konsep inti:
- **Lutfi (Kelas 5 SD — Fase C):** Matematika (KPK/FPB & Pecahan, Desimal, Sudut & Bangun Datar), IPAS (Ekosistem & Rantai Makanan, Cahaya, Bunyi, Pernapasan Manusia), Bahasa Indonesia (Ide Pokok, Fakta vs Opini), Pendidikan Pancasila (Norma), Bahasa Inggris.
- **Farid (Kelas 3 SD — Fase B):** IPAS (Makhluk Hidup, Wujud Zat & Perubahannya, Energi, Denah & Lingkungan Sekitar), Matematika (Bilangan Ratusan/Ribuan, Perkalian & Pembagian, Pecahan Sederhana), Bahasa Indonesia, Pendidikan Pancasila, Bahasa Inggris.
- **Satria (Kelas 11 SMA IPS — Fase F):** Ekonomi (Badan Usaha, Pendapatan Nasional, Ketenagakerjaan, Indeks Harga & Inflasi, Kebijakan Moneter & Fiskal), Sosiologi (Kelompok Sosial, Permasalahan Sosial, Konflik & Integrasi), Geografi (Posisi Strategis Indonesia, Flora Fauna, Kependudukan, Mitigasi Bencana), Sejarah, Matematika Umum, Literasi Bahasa Indonesia & Bahasa Inggris (format HOTS/SNBT).
- Setiap mapel dapat diaktifkan/dinonaktifkan dan dipilih **"Bab Aktif Minggu Ini"** (oleh Bapak untuk Lutfi/Farid, dan bisa oleh Satria sendiri atau Bapak untuk profil Satria).

### 5.3 Lintas Sumber Belajar per Bab (Buku + YouTube Aman + Foto LKS)
- **Ringkasan Konsep Bab:** Kartu bacaan poin inti (dilengkapi tombol **Putar Suara Guru** di Mode Junior).
- **Safe In-App YouTube Video:**
  - Setiap bab dapat menyimpan 1–3 video YouTube edukasi terkurasi (hanya menerima ID video YouTube valid; menolak URL *YouTube Shorts* acak bila tidak disetujui orang tua).
  - Diputar melalui `youtube-nocookie.com/embed` dengan kontrol bersih di dalam halaman bab, tanpa komentar, tanpa rekomendasi keluar, ditambah kolom catatan/poin video yang ikut menjadi konteks AI Guru Privat.
- **Suplemen Foto Buku / LKS Sekolah vs Tanya PR:**
  - **Suplemen Materi Bab Permanen (Dashboard Orang Tua & Pengaturan Bab Satria):** Kamera memotret halaman buku paket/LKS -> dikompres otomatis di klien ke WebP (`<= 1024px`, `< 250 KB`) -> diekstrak oleh model Vision **9Router** menjadi ringkasan materi & contoh soal di tabel `MaterialSource` bab tersebut.
  - **Tab `Tanya PR` lewat Kamera (Lutfi, Farid, & Satria — *Ephemeral Homework Help*):** Anak dapat memfoto soal PR harian untuk langsung dibimbing secara Sokratik/Suara oleh Guru AI pada sesi percakapan saat itu **tanpa mengubah atau mengotori kurikulum permanen bab** (mencegah foto tidak sengaja dari anak SD merusak bank soal bab).

### 5.4 Jadwal Mapel Mingguan & Pra-Racik Misi Latihan Harian (Lapisan 2)
- **Setting Jadwal Mapel Mingguan (`WeeklySchedule`):**
  - Setiap anak memiliki jadwal fokus mata pelajaran harian dari **Senin s/d Minggu** (misal: Senin = Matematika, Selasa = IPAS / Ekonomi, Rabu = B. Indonesia / Sosiologi, dst.) yang sudah terisi *default* awal dan **bisa diubah kapan saja** melalui menu **Pengaturan Jadwal Mapel** (di Dashboard Orang Tua untuk ketiganya, serta dapat diakses Satria untuk jadwal SMA-nya).
  - Saat anak membuka aplikasi sepulang sekolah, layar langsung menampilkan **1 Misi Fokus Utama Hari Ini** sesuai jadwal hari tersebut agar anak (khususnya Lutfi & Farid) tidak bingung memilih dan tuntas dalam 20–25 menit.
  - Di bawah Misi Fokus Utama, tetap tersedia pemilih **"Belajar Mapel Lain (Persiapan Ulangan)"** apabila anak ingin mengerjakan misi bab aktif di luar jadwal hari itu.
- **Isi Paket Misi Harian:**
  - **Lutfi & Farid (SD):** Minimal **10 soal** bervariasi (pilihan kartu visual, cerita kontekstual, bank soal Kurikulum Merdeka Semester 2) dengan estimasi ~20 menit + pengingat istirahat mata setelah 25 menit.
  - **Satria (SMA IPS):** Minimal **10 soal** pemahaman konsep, studi kasus kausalitas IPS, & latihan tipe HOTS/SNBT beserta *Flashcard* istilah penting bab tersebut (~25 menit).
- **Mekanisme Pra-Racik Hemat Token:**
  - Cron pukul `04:30 WIB` (`/api/cron/daily-missions`) hanya mempra-racik paket misi untuk **mapel yang terjadwal pada hari tersebut** per anak (`unique(childId, chapterId, missionDate)`), sehingga hemat ~5× pemakaian token 9Router sekaligus siap tampil `< 1 detik` saat HP dibuka. Mapel tambahan di luar jadwal diracik *on-demand* saat diklik.

### 5.5 AI Guru Les Privat Multimodal (Lapisan 3)
- **3 Persona Terkalibrasi:**
  - **Farid (3 SD):** Kalimat sangat pendek (maks 2–3 kalimat pendek), kosakata konkret sehari-hari, antusias, otomatis siap dibacakan *Text-to-Speech* Bahasa Indonesia, mendukung input mikrofon suara anak.
  - **Lutfi (5 SD):** Gaya kakak mentor yang ramah dan memancing logika soal cerita & IPAS, mendukung suara & *hint chips*.
  - **Satria (11 SMA IPS):** Gaya mentor privat Sokratik dewasa; mengaitkan teori Ekonomi/Sosiologi/Geografi dengan berita/fenomena nyata Indonesia; menantang argumen secara konstruktif.
- **Aturan Ketat Anti-Joki (*3-Step Scaffolding*):**
  1. *Hint 1:* Pancingan konsep dasar / pertanyaan balik Sokratik.
  2. *Hint 2:* Analogi atau contoh serupa dengan angka/kasus berbeda.
  3. *Pembahasan Penuh:* Hanya terbuka setelah anak mencoba menjawab atau menyelesaikan langkah bimbingan.
- **Personal Mastery Memory:** Sistem menyimpan ringkasan singkat topik yang sering keliru per anak (`WeakConceptNote`) dan menyuntikkannya ke prompt sesi berikutnya agar guru AI ingat perkembangan belajar tiap anak.

### 5.6 Dashboard Orang Tua (Ber-PIN)
- Dilindungi `PARENT_PIN` (dengan *rate-limit* 5 percobaan gagal -> kunci sementara 5 menit).
- Menampilkan kartu ringkasan harian Lutfi, Farid, dan Satria (status misi hari ini, durasi/streak, konsep yang sudah kuat vs perlu diulang).
- Mengatur **Jadwal Mapel Mingguan (Senin–Minggu)** per anak, mengatur **Bab Aktif Minggu Ini**, menambah/menghapus link video YouTube per bab, mengunggah foto buku paket/LKS, memicu tombol **"Racik Ulang Misi Hari Ini"**, mengecek status koneksi & daftar model aktif **9Router (`/v1/models`)**, serta meninjau log percakapan AI.

---

## 6. Keputusan Teknis Builder (*Sensible Defaults*)

Keputusan detail berikut ditetapkan untuk menjaga kesederhanaan dan keawetan VPS 2 GB (dapat diubah Bapak bila perlu):
1. **Penamaan Proyek:** Direktori & aplikasi dinamai **`kyzamtar-edu` ("Kyzamtar Edu")** mengikuti pola penamaan proyek keluarga Bapak (`Satria + Lutfi + Farid`).
2. **Satria diizinkan mengganti Bab Aktif & menambah Foto Catatan sendiri** di profil SMA-nya (karena kelas 2 SMA sudah mandiri), sedangkan untuk Lutfi & Farid pergantian Bab Aktif dan penambahan link YouTube dikendalikan dari Dashboard Orang Tua.
3. **Penyimpanan Gambar Sementara = 0 Byte Permanen di Disk:** Foto soal/LKS diproses *in-memory* ke 9Router Vision lalu disimpan sebagai teks Markdown/JSON terstruktur di SQLite agar disk 20 GB tidak pernah penuh.
4. **Pemisahan `Tanya PR` Anak vs `Suplemen Bab` Permanen:** Tab foto di ruang belajar Lutfi & Farid (`Tanya PR`) hanya membuka sesi bimbingan PR sementara, bukan mengubah materi kurikulum bab permanen.
5. **Plugin Suara Native Android di Capacitor `.apk`:** Karena Android System WebView bawaan OS sering tidak mendukung `webkitSpeechRecognition`, `.apk` membundel `@capacitor-community/text-to-speech` dan `@capacitor-community/speech-recognition` (memakai layanan suara bawaan HP Android, tetap `0 MB` beban VPS) dengan *fallback* Web Speech API saat dibuka di browser PC rumah.

---

## 7. Acceptance Criteria

1. Membuka aplikasi di PC menampilkan layar pilih profil (Lutfi, Farid, Satria, Orang Tua); di HP yang sudah memilih profil *default*, langsung masuk ke ruang belajar anak tersebut.
2. Ruang belajar Lutfi & Farid menampilkan tema *Comic Pop Neo-Brutalism*, fitur **Putar Suara Guru (TTS `id-ID`)**, input suara (STT), pemutar YouTube bersih tanpa keluar aplikasi, dan Misi Harian sesuai bab aktif.
3. Ruang belajar Satria menampilkan tema *Editorial Zine Neo-Brutalism* dengan *toggle* Paper Light & Obsidian Dark, soal HOTS IPS, *flashcard* bab, dan diskusi Mentor Sokratik.
4. Ketika anak bertanya jawaban soal aktif ke Guru AI, AI terbukti menolak memberi kunci jawaban langsung dan memberikan bimbingan bertahap.
5. Foto halaman buku/LKS dari HP berhasil dikompres `< 250 KB`, diekstrak oleh 9Router menjadi materi suplemen bab, dan dapat dijadikan sumber Misi Harian tanpa meninggalkan file gambar sampah di disk server.
6. Seluruh pengujian otomatis (`typecheck`, `lint`, `test`, `build` standalone) lulus bersih, dan konsumsi RAM proses Node.js runtime berada di bawah `250 MB`.
