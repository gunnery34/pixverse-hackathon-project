# RasaMap / Pixserve Video Gen (MVP)

Web app Next.js (App Router) + shadcn/ui + Neon Postgres (Prisma) + Gemini API + Leaflet.

## Fitur
- Landing page `/`
- App `/app`
  - Input prompt (contoh: “carikan gw ramen yang enak di jakbar”)
  - Gemini search → max 15 tempat (Indonesia only)
  - Split view: kiri list, kanan peta (Leaflet + OpenStreetMap tiles)
  - Klik list → map fly-to marker
  - Klik resto → detail: top 10 menu + rating (0–5)
  - Gambar menu: generate via **PixVerse CLI** (text-to-image), cache URL ke DB (biar gak generate ulang)

## Prasyarat
- Node.js >= 20
- Akun PixVerse (untuk CLI)

## Setup (Local)
1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy env:
   ```bash
   cp .env.example .env.local
   ```
3. Isi `.env.local`:
   - `DATABASE_URL` (Neon Postgres)
   - `GEMINI_API_KEY`
   - (opsional) setting PixVerse generator (default sudah CLI):
     - `PIXVERSE_PROVIDER="cli"`
     - `PIXVERSE_SYNC_PREVIEW_MAX_WAIT_MS` / `PIXVERSE_SYNC_PREVIEW_LIMIT` / `PIXVERSE_SYNC_PREVIEW_CONCURRENCY`

4. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

5. Push schema ke DB (buat table):
   ```bash
   npx prisma db push
   ```

6. Login PixVerse CLI (sekali aja di laptop kamu):
   ```bash
   npm install -g pixverse
   pixverse auth login
   pixverse auth status
   ```

7. Run dev (mode stabil):
   ```bash
   npm run dev
   ```

## Cara kerja gambar menu (biar UX enak)
- Saat modal detail resto dibuka, endpoint `/api/places/[placeId]/menus` akan:
  - mengembalikan menu list,
  - lalu **mencoba generate beberapa preview gambar terlebih dulu** (limit + concurrency + max wait),
  - supaya ketika skeleton selesai, beberapa gambar sudah langsung tampil.
- URL hasil PixVerse disimpan di `MenuItem.imageUrl` (Neon Postgres) → request berikutnya cukup baca DB.

## Keamanan (PENTING)
- File `.env.local` **jangan pernah** di-commit ke GitHub.
- Repo ini sudah meng-ignore semua env via `.gitignore` (`.env*`).
- Kalau kamu terlanjur pernah ke-commit, hapus dari git index (tanpa hapus file lokal):
  ```bash
  git rm --cached .env.local
  git commit -m "chore: stop tracking .env.local"
  ```

## Catatan
- Mapbox diganti ke Leaflet + OpenStreetMap biar tidak butuh CC.
- Kalau kamu butuh hot reload, pakai:
  ```bash
  npm run dev:hot
  ```
  Catatan: ada issue di Next devtools yang bisa bikin interaksi (klik tombol) terasa “nggak jalan” di mode dev pada environment tertentu. Mode `npm run dev` (build + start) paling stabil untuk demo.
- Untuk produksi: sebaiknya tambahkan caching, rate-limit, dan validasi lokasi (mis. geocoding real / Places API) supaya hasil Gemini lebih stabil.
