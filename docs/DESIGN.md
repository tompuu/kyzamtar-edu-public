# Design System Specification — Kyzamtar Edu
**Gaya Visual:** *Adaptive Soft & Editorial Neo-Brutalism*

---

## 1. Filosofi Desain

Satu DNA merek yang menyatukan seluruh aplikasi keluarga—**garis tinta tegas (`2px–2.5px`), bayangan offset padat tanpa blur (`hard offset shadow`), dan warna kertas baca yang tenang**—tetapi memiliki **dua kalibrasi antarmuka** sesuai kematangan usia pengguna:

1. **Mode Junior — *"Comic Pop Neo-Brutalism"* (Farid 3 SD & Lutfi 5 SD)**
   - Terasa seperti **buku komik cetak dan lembaran stiker fisik**. Sudut membulat ramah (`14px–18px`), tombol besar membal saat ditekan, kalimat pendek, dan tombol suara selalu mudah dijangkau ibu jari anak.
2. **Mode Scholar — *"Editorial Zine Neo-Brutalism"* (Satria 2 SMA IPS)**
   - Terasa seperti **majalah *zine* modern / buku catatan studi ala FigJam & Gumroad**. Sudut arsitektural tegas (`8px`), mendukung mode kertas terang (*Paper Zine*) dan mode malam (*Obsidian Zine*), nyaman untuk membaca wacana panjang Ekonomi, Sosiologi, Geografi, dan Sejarah.

> **Pantangan Visual:** Dilarang menggunakan warna neon menyilaukan sebagai latar belakang area baca utama, dilarang menggunakan sudut `0px` tajam pada Mode Junior, dan dilarang menggunakan warna merah menyala yang menghakimi saat anak SD salah menjawab.

---

## 2. Semantic Design Tokens

Implementasi menggunakan atribut root `[data-theme="junior"]`, `[data-theme="scholar-light"]`, dan `[data-theme="scholar-dark"]`.

### 2.1 Palet Warna

| Semantic Token | Junior ("Comic Pop" SD) | Scholar Light ("Paper Zine" SMA) | Scholar Dark ("Obsidian Zine" SMA) | Fungsi |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFDF5` *(Warm Cream Paper)* | `#F4F3EE` *(Stone Zine Paper)* | `#14151A` *(Obsidian Ink)* | Latar utama halaman yang tenang di mata |
| `--bg-card` | `#FFFFFF` *(Pure Sticker)* | `#FFFFFF` *(Clean Sheet)* | `#1E2028` *(Slate Sheet)* | Permukaan kartu bacaan & soal |
| `--ink-primary` | `#141413` *(Comic Ink)* | `#141413` *(Press Ink)* | `#F4F3EE` *(Chalk Ink)* | Teks utama |
| `--ink-muted` | `#57534E` | `#52525B` | `#94A3B8` | Teks sekunder & metadata |
| `--border-ink` | `#141413` | `#141413` | `#CBD5E1` | Garis tepi tegas komponen |
| `--shadow-ink` | `#141413` | `#141413` | `#475569` / `#A78BFA` | Warna bayangan offset padat |
| `--accent-primary` | `#69DB7C` *(Mint Pop)* | `#BEF264` *(Acid Lime)* | `#BEF264` *(Acid Lime)* | CTA utama (Mulai / Mikrofon / Kirim) |
| `--accent-secondary`| `#FFD43B` *(Sunburst Yellow)* | `#C4B5FD` *(Electric Lavender)* | `#A78BFA` *(Electric Violet)* | Header aksen, bintang, highlight topik |
| `--accent-media` | `#74C0FC` *(Sky Sticker)* | `#BAE6FD` *(Ice Cyan)* | `#0284C7` *(Deep Cyan)* | Kartu Video YouTube Aman & Suara TTS |
| `--state-correct` | `#69DB7C` *(Mint Pop)* | `#86EFAC` *(Soft Emerald)* | `#166534` *(Forest Fill)* | Umpan balik jawaban tepat |
| `--state-retry` | `#FFC078` *(Gentle Peach)* | `#FDBA74` *(Warm Amber)* | `#9A3412` *(burnt Amber)* | Umpan balik coba lagi / koreksi tanpa mempermalukan |

### 2.2 Tipografi (Google Fonts)

| Peran Teks | Mode Junior (SD) | Mode Scholar (SMA IPS) |
| :--- | :--- | :--- |
| **Display / Judul / Angka Tombol** | **`Fredoka`** (Weight 600–700) — bulat, hangat, sangat mudah dibedakan angkanya | **`Space Grotesk`** (Weight 600–700) — tegas, editorial, bergaya Gen-Z zine |
| **Body / Wacana Soal & Chat AI** | **`Nunito`** (Weight 700, ukuran **`18px–20px`**, `line-height: 1.5`) — huruf `a` satu tingkat mirip tulisan tangan buku SD | **`Plus Jakarta Sans`** (Weight 500–600, ukuran **`15px–16px`**, `line-height: 1.6`, panjang baris maks `72ch`) |

### 2.3 Geometri, Garis Tepi, & Fisika Bayangan (*Tactile Physics*)

| Properti | Mode Junior (SD) | Mode Scholar (SMA IPS) |
| :--- | :--- | :--- |
| **Border Width** | `2.5px solid var(--border-ink)` | `2px solid var(--border-ink)` |
| **Corner Radius** | Kartu: `18px` \| Tombol: `14px` \| Badge: `999px` | Kartu: `8px` \| Tombol: `7px` \| Badge: `4px–6px` |
| **Shadow Default** | `4px 4px 0px var(--shadow-ink)` | `4px 4px 0px var(--shadow-ink)` (Kartu), `3px 3px 0px` (Tombol) |
| **Pressed (`:active`)** | `transform: translate(3px, 3px); box-shadow: 1px 1px 0px var(--shadow-ink);` + getar haptik ringan `10ms` | `transform: translate(2px, 2px); box-shadow: 1px 1px 0px var(--shadow-ink);` |
| **Min Tap Target** | **`56px x 56px`** (jarak antar tombol min `12px`) | **`48px x 48px`** (jarak antar tombol min `8px`) |

---

## 3. Spesifikasi Komponen Utama

1. **`BrutalButton`:** Tombol interaktif dengan *press physics* instan (tanpa animasi lambat). Mendukung varian `primary`, `secondary`, `media`, dan `answer-option`.
2. **`BrutalProgressHeader`:** Bilah progres misi harian tebal bergaris tinta di bagian paling atas layar, didampingi *pill* Bintang (`⭐`) untuk SD atau *badge* Streak (`🔥 HARI`) untuk SMA.
3. **`SafeYouTubeCard`:**
   - Bingkai video ber-border tinta dengan rasio `16:9`.
   - Memuat iframe `youtube-nocookie.com` dengan overlay pelindung pada area logo keluar sehingga anak tetap berada di dalam aplikasi, dilengkapi tombol *"Sudah Nonton -> Lanjut Soal"* dan *"Tanya Isi Video ke Guru AI"*.
4. **`JuniorTutorBubble`:**
   - Avatar karakter komik di kiri + balon ucapan singkat (maksimal ~40 kata per giliran) + tombol kuning tegas **`🔊 Putar Suara Guru`** dan tombol mikrofon penuh di bawah layar **`🎙️ Tekan & Jawab Pakai Suara`**.
5. **`ScholarSocraticPanel`:**
   - Kartu konteks soal/materi di atas + panel diskusi Mentor Sokratik berlatar Lavender lembut + deretan *Quick Argument Chips* untuk memilih alur logika dengan cepat di HP + input teks & kamera foto LKS.
6. **`BookPhotoExtractorModal`:**
   - Memanggil kamera belakang HP Android (`capture="environment"` / Capacitor Camera), menampilkan pratinjau ukuran terkompresi (`< 250 KB`), indikator *"Guru AI sedang membaca bukumu..."*, lalu menyimpan poin materi ke bab aktif.

---

## 4. Layout Responsif (Android Portrait vs Browser PC Rumah)

- **Mobile Android (`360px – 480px`):**
  - Satu kolom vertikal penuh, menggunakan `100dvh` dan `env(safe-area-inset-bottom)` agar navigasi bawah tidak tertutup *gesture bar* Android.
  - Mode Junior memiliki maksimal **3 tab bawah** (`Misi`, `Tanya PR`, `Stiker`); Mode Scholar memiliki **4 tab bawah** (`Misi`, `Diskusi & PR`, `Flashcard`, `Progres`).
- **Desktop / PC Rumah (`>= 1024px`):**
  - **Mode Junior di PC:** Area misi berada di tengah (`max-width: 680px`) dengan panel Guru AI & kontrol suara di sisi kanan (`2-column split`) agar tombol tetap mudah dijangkau tanpa merentang terlalu lebar.
  - **Mode Scholar di PC (Satria):** Layout *2-pane study desk* — kolom kiri (`55%`) menampilkan video/ringkasan bab/wacana soal panjang & *flashcards*, kolom kanan (`45%`) menampilkan ruang diskusi Mentor Sokratik secara berdampingan.
  - **Dashboard Orang Tua di PC:** Grid 3 kolom yang menampilkan kartu Lutfi, Farid, dan Satria secara paralel beserta matriks **Pengatur Jadwal Mapel (Senin–Minggu)** dan panel pengatur Bab Aktif minggu ini.
