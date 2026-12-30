# Panduan Deploy Production VPS - `edu.example.com`

Target server: VPS Ubuntu low-RAM (`~1.9-2 GB RAM`, Node.js v22 LTS, PM2, Nginx, tanpa Docker).
Port aplikasi: **`3140`** (mengikat ke `127.0.0.1`, tidak bentrok dengan `3000`, `3001`, `3002`, `4000`, `4001`, `5432`, `42727`).

> [!IMPORTANT]
> Jangan menjalankan `npm run build` langsung di VPS 2 GB karena berisiko OOM. Selalu build `.next/standalone` di Mac lokal lalu `rsync` ke VPS.

---

## 1. Pre-Flight Check di VPS

Login SSH ke VPS lalu cek disk, port, dan versi runtime:

```bash
df -h /
free -h
node -v        # Harus v22 LTS (mendukung --env-file di Node standalone)
pm2 -v
nginx -v
sudo ss -tulpn | grep -E ":(80|443|3140|20128)\b"
```

Pastikan direktori aplikasi dan folder log/data tersedia:

```bash
sudo mkdir -p /opt/projects/kyzamtar-edu/data /opt/projects/kyzamtar-edu/logs
sudo chown -R "$USER":"$USER" /opt/projects/kyzamtar-edu
```

---

## 2. Setting DNS Domain (`edu.example.com`)

Di panel DNS domain `example.com` (Cloudflare / registrar DNS):

| Type | Name | Content / Value | Proxy Status | TTL |
| :--- | :--- | :--- | :--- | :--- |
| `A` | `edu` | `<IP_PUBLIK_VPS>` | **DNS Only** (abu-abu dulu saat Certbot) | Auto / 300 |

Verifikasi propagasi DNS dari Mac atau VPS sebelum lanjut ke Certbot:

```bash
dig +short edu.example.com A
```

Pastikan output-nya persis `<IP_PUBLIK_VPS>`.

---

## 3. Build Standalone di Mac Lokal & Upload ke VPS

Jalankan dari root proyek di Mac lokal (`<PATH_LOKAL>/kyzamtar-edu`).
Hentikan `npm run dev` lokal dulu jika sedang berjalan, lalu build bersih dan salin aset statis ke dalam `.next/standalone`:

```bash
npm run typecheck && npm test && npm run build
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
```

Kirim paket runtime tipis ke VPS (jangan menimpa `.env` atau database produksi yang sudah ada):

```bash
rsync -avz --delete \
  .next/standalone/ \
  <USER_VPS>@<IP_PUBLIK_VPS>:/opt/projects/kyzamtar-edu/.next/standalone/

rsync -avz \
  ecosystem.config.cjs \
  deploy/nginx-edu.example.com.conf \
  prisma/ \
  <USER_VPS>@<IP_PUBLIK_VPS>:/opt/projects/kyzamtar-edu/
```

Untuk rilis perdana (saat `data/kyzamtar.db` di VPS belum ada), kirim database awal yang sudah terisi kurikulum & soal:

```bash
rsync -avz data/kyzamtar.db <USER_VPS>@<IP_PUBLIK_VPS>:/opt/projects/kyzamtar-edu/data/kyzamtar.db
```

---

## 4. Setup `.env` Production di VPS

Buat file `/opt/projects/kyzamtar-edu/.env` di VPS (jangan salin `.env` dev lokal mentah-mentah; buat secret acak baru):

```bash
openssl rand -hex 32   # pakai hasilnya untuk SESSION_SECRET dan CRON_SECRET
```

Isi `/opt/projects/kyzamtar-edu/.env`:

```ini
NODE_ENV="production"
PORT=3140
HOSTNAME="127.0.0.1"
DATABASE_URL="file:/opt/projects/kyzamtar-edu/data/kyzamtar.db"

FAMILY_ACCESS_CODE="isi-kode-keluarga-production"
PARENT_PIN="isi-pin-6-digit"
SESSION_SECRET="isi-64-hex-acak-dari-openssl"
CRON_SECRET="isi-64-hex-acak-dari-openssl"

NINEROUTER_BASE_URL="http://127.0.0.1:20128/v1"
NINEROUTER_API_KEY="isi-api-key-9router"
# Opsional: override nama model sesuai provider OpenAI-compatible / 9Router Anda
# NINEROUTER_MODEL_FAST="model-cepat"
# NINEROUTER_MODEL_REASONING="model-reasoning"
# NINEROUTER_MODEL_VISION="model-vision"

NEXT_PUBLIC_APP_URL="https://edu.example.com"
```

Amankan izin file `.env` di VPS:

```bash
chmod 600 /opt/projects/kyzamtar-edu/.env
```

---

## 5. Jalankan Aplikasi di PM2

Di VPS (`/opt/projects/kyzamtar-edu`):

```bash
cd /opt/projects/kyzamtar-edu
pm2 start ecosystem.config.cjs
pm2 save
pm2 status
pm2 logs kyzamtar-edu --lines 30
```

Pastikan merespons lokal di port `3140` (seharusnya redirect `307` ke `/login` atau `200` pada `/login`):

```bash
curl -I http://127.0.0.1:3140/login
```

---

## 6. Pasang Nginx Reverse Proxy & SSL Certbot

Di VPS:

```bash
sudo cp /opt/projects/kyzamtar-edu/deploy/nginx-edu.example.com.conf /etc/nginx/sites-available/kyzamtar-edu
sudo ln -sf /etc/nginx/sites-available/kyzamtar-edu /etc/nginx/sites-enabled/kyzamtar-edu
sudo nginx -t
sudo systemctl reload nginx
```

Pasang sertifikat SSL HTTPS dengan Certbot:

```bash
sudo certbot --nginx -d edu.example.com
sudo systemctl status certbot.timer --no-pager
```

---

## 7. Cron Misi Harian (04:30 WIB)

Pasang cron job di VPS (`crontab -e`) untuk men-generate misi harian tiap `04:30` Asia/Jakarta (`21:30 UTC` jika server UTC):

```cron
30 21 * * * curl -fsS -X POST http://127.0.0.1:3140/api/cron/daily-missions -H "Authorization: Bearer <CRON_SECRET>" >/dev/null 2>&1
```

---

## 8. Smoke Test Production Sebelum Build APK

1. Cek status service: `pm2 status` (`online`, memori `< 300 MB`).
2. Cek HTTPS & security header:
   ```bash
   curl -I https://edu.example.com/login
   ```
   Pastikan `HTTP/2 200`, `content-security-policy`, `x-frame-options: DENY`, dan `x-content-type-options: nosniff` muncul.
3. Buka `https://edu.example.com` di browser HP Android:
   - Login kode keluarga -> buka profil Lutfi/Farid/Satria.
   - Tes **Dashboard Orang Tua** (`/parent`) -> tes koneksi 9Router + **Tes Suara TTS**.
4. Setelah lancar di browser HP, lanjutkan build APK di Mac lokal:
   ```bash
   npx cap sync android
   cd android && ./gradlew assembleDebug
   ```
