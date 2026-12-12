<div align="center">

<img src="./media-showcase/images/landscape/woodguard-showcase-landscape-16x9.png" alt="WoodGuard 2.0 Showcase Banner bersama Maskot Wogu" width="100%" />

<br />
<br />

# WoodGuard 2.0

**Robot Patroli Otomatis Monitoring Kondisi Tanaman, Penyiraman Berinterlock, & Deteksi Hama Real-Time**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FKingVolveyRAY%2FWoodGuard2.0&env=DATABASE_URL,DEVICE_KEY&envDescription=Hubungkan%20Neon%20Postgres%20Integration%20di%20Vercel%20agar%20DATABASE_URL%20terisi%20otomatis&project-name=woodguard-2)

<p>
  <img src="https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=000000" alt="Neon Lakebase Postgres" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>
<p>
  <img src="https://img.shields.io/badge/GSAP_+_ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=000000" alt="GSAP" />
  <img src="https://img.shields.io/badge/Motion-FFF312?style=for-the-badge&logo=framer&logoColor=000000" alt="Motion" />
  <img src="https://img.shields.io/badge/Lenis_Smooth_Scroll-059669?style=for-the-badge&logo=javascript&logoColor=white" alt="Lenis" />
  <img src="https://img.shields.io/badge/Recharts-B45309?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Recharts" />
  <img src="https://img.shields.io/badge/ESP32_%26_ESP32--CAM-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32" />
  <img src="https://img.shields.io/badge/YOLOv8_FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI YOLOv8" />
</p>

</div>

---

## Ringkasan Produk

**WoodGuard 2.0** adalah sistem **robot patroli tanaman otomatis** (ESP32 line-follower + DHT11 + capacitive soil probe + relay pompa air + ESP32-CAM) yang kini dibangun ulang secara menyeluruh menjadi aplikasi **full-stack Next.js 15 + Neon Lakebase Postgres** yang siap langsung di-deploy ke **Vercel** dalam satu repositori terpadu.

Ditemani maskot **Wogu** (rover penjaga kebun berbalut kayu jati dan zirah hijau hutan), operator cukup menekan satu tombol **Mulai Patroli** (atau mengaktifkan **Mode Simulasi** bawaan tanpa hardware) untuk memantau seluruh tanaman secara real-time.

---

## Fitur Unggulan

| Kategori | Kemampuan Utama |
|---|---|
| **Patroli Otomatis & Rute** | Visualisasi lintasan real-time (`HOME -> P01 -> P02 -> P03`), kontrol **Mulai / Jeda / Lanjut / Kembali ke Home**, urutan rute dinamis, serta riwayat misi lengkap di `/patroli`. |
| **Telemetri & Grafik Live** | Kartu Suhu & Kelembapan Udara (DHT11) + sparkline 30 menit, Kelembapan Tanah (`Kering / Lembap / Basah`), grafik **1 Jam / 24 Jam / 7 Hari**, SSE real-time + fallback polling, serta **Ekspor CSV**. |
| **Pompa Relay + Interlock** | Mode **Auto & Manual** dengan proteksi fail-safe: pompa otomatis mati saat robot bergerak/offline, batas durasi maksimal, serta cooldown anti-banjir. |
| **Deteksi Hama & Alarm** | Proxy live **ESP32-CAM**, uji **Webcam Browser** dengan overlay bounding box, status hama + **Buzzer** dengan tombol **Bisukan 60 dtk**, arsip galeri `/hama`, dan peringatan **Telegram**. |
| **Kalibrasi & Pengaturan** | Kalibrasi probe tanah satu klik (`Set sebagai KERING / BASAH` dari `soil_raw` terkini), kelola daftar tanaman CRUD, jadwal patroli WIB, serta uji kirim Telegram di `/pengaturan`. |
| **UI Progressive Glassmorphism** | Desain kaca progresif adaptif, navbar menyusut saat di-scroll, reveal judul per kata (**GSAP + ScrollTrigger**), animasi kartu & hover (**Motion**), smooth scroll (**Lenis**), serta toggle **Dark / Light Mode**. |

---

## Tech Stack Lengkap

| Lapisan | Teknologi | Peran |
|---|---|---|
| **Framework Full-Stack** | **Next.js 15 (App Router)** + **React 19** + **TypeScript** | UI SSR/CSR + 27 REST & SSE API Route Handlers dalam satu proyek Vercel-ready. |
| **Database Cloud** | **Neon Lakebase Postgres** (`pg` + `@vercel/functions` + `neon.ts`) | Penyimpanan relasional permanen untuk tanaman, telemetri, misi, deteksi, log, notifikasi, dan state runtime. |
| **Styling & Sistem Desain** | **Tailwind CSS v4** + Custom Glassmorphism Tokens | Tema *Botanical Mist* (Light) & *Nocturnal Conservatory* (Dark) dengan kontras WCAG AA. |
| **Animasi & Interaksi** | **GSAP + ScrollTrigger**, **Motion (`motion/react`)**, **Lenis** | Word-by-word scroll heading reveals, physics card entrances & hover glint, smooth scroll frame-locked. |
| **Visualisasi & Ikon** | **Recharts** + **Phosphor Icons (`@phosphor-icons/react`)** | Sparkline 30 menit, grafik lingkungan multi-rentang, dan ikon industrial-botanical konsisten. |
| **Validasi & Hardware** | **Zod**, **ESP32 + ESP32-CAM**, **FastAPI + YOLOv8** | Validasi payload `X-Device-Key` + layanan pendamping hardware opsional di `hardware-services/`. |

---

## Arsitektur Sistem

```mermaid
flowchart LR
  ESP32["ESP32 Robot Patroli\n(DHT11, Soil, Relay, Buzzer)"] -->|POST /api/telemetry\nX-Device-Key| NEXT["Next.js 15 Full-Stack\n(UI + 27 API Routes + SSE)"]
  CAM["ESP32-CAM / Webcam"] -->|/api/camera/stream & detect| NEXT
  NEXT <-->|pg Pool + attachDatabasePool| NEON[("Neon Lakebase Postgres\n(Branch: production)")]
  NEXT -->|Opsional YOLOv8| YOLO["FastAPI Detector\n(hardware-services/detector-yolov8)"]
  NEXT -->|Bot API / Dry-Run| TG["Notifikasi Telegram"]
  USER["Browser Desktop & Mobile"] <-->|Glassmorphism UI + SSE| NEXT
```

---

## Struktur Folder (Tertata Rapi)

```text
WoodGuard/
├── src/
│   ├── app/                      # Halaman Next.js App Router & 27 API Route Handlers
│   │   ├── page.tsx              # Dashboard Utama (Patroli, Telemetri, Tanaman, Kamera, Grafik)
│   │   ├── tanaman/[code]/       # Detail & riwayat per tanaman
│   │   ├── patroli/              # Riwayat misi & laporan pemeriksaan stasiun
│   │   ├── hama/                 # Galeri deteksi hama + SVG bounding box
│   │   ├── pengaturan/           # Kalibrasi sensor, ambang batas, CRUD tanaman, rute, Telegram
│   │   └── api/                  # Seluruh endpoint REST, SSE (/api/stream/events), & Simulator
│   ├── components/               # Komponen modular (layout, motion, dashboard)
│   └── lib/                      # Koneksi Neon Postgres, skema DDL otomatis, domain engine, format WIB
├── public/brand/                 # Aset maskot Wogu untuk aplikasi web
├── media-showcase/               # Seluruh hasil generate kreatif tersimpan rapi di sini!
│   ├── mascot/                   # Maskot Wogu (hero studio & 3 pose transparan PNG)
│   ├── images/
│   │   ├── landscape/            # Banner showcase 16:9 (1920x1080)
│   │   ├── portrait/             # Poster showcase 9:16 (1080x1920)
│   │   └── social-ig-tiktok/     # 4 kartu fitur vertikal siap upload IG Reels / TikTok
│   └── videos/                   # 3 video promosi Brag (MP4 + poster.jpg + share-copy.txt + brag-plan.md)
│       ├── 01-kenalan-woodguard-landscape/
│       ├── 02-fitur-patroli-hama-vertical/
│       └── 03-dashboard-glassmorphism-vertical/
├── hardware-services/
│   ├── detector-yolov8/          # Layanan FastAPI + YOLOv8 opsional
│   └── robot-simulator/          # Simulator CLI Node.js untuk uji perangkat lokal
├── docs/
│   ├── PRD-WOODGUARD-v1.2.md     # Dokumen spesifikasi produk
│   └── DESIGN.md                 # Arah desain & catatan keputusan UI/UX
├── neon.ts                       # Konfigurasi Infrastructure-as-Code Neon
├── vercel.json                   # Konfigurasi auto-detect Next.js & region sin1 di Vercel
└── .env.example                  # Template variabel environment
```

---

## Cara Menjalankan di Lokal (Windows PowerShell)

### 1. Instal dependensi & tarik environment Neon
```powershell
npm install
neon deploy
```
Perintah `neon deploy` menyinkronkan `neon.ts` dan mengisi `DATABASE_URL` secara otomatis ke `.env.local` (file `.env.local` otomatis diabaikan oleh Git agar kredensial database tetap aman).

### 2. Jalankan aplikasi Next.js
```powershell
npm run dev
```
Buka `http://localhost:3000`. Skema tabel Postgres beserta data awal tanaman `P01`, `P02`, `P03` dan 33 pengaturan default akan otomatis dibuat pada permintaan pertama.

### 3. Uji penuh tanpa hardware
- **Langsung di Browser:** Klik tombol **Aktifkan Simulasi** lalu **Mulai Patroli** pada halaman Dashboard.
- **Atau via CLI Simulator:**
```powershell
npm run simulator
```

---

## Deploy Instan ke Vercel + Neon

Repositori ini sudah dikonfigurasi dengan Next.js di root dan `vercel.json` (`framework: "nextjs"`, `regions: ["sin1"]` bersebelahan dengan Neon `ap-southeast-1`):

1. Import repositori `KingVolveyRAY/WoodGuard2.0` di [Vercel Dashboard](https://vercel.com/new) — Vercel langsung mendeteksi Next.js otomatis.
2. Tambahkan **Neon Integration** dari Vercel Marketplace (atau hubungkan proyek Neon `WoodGuard` sekali klik) agar `DATABASE_URL` dan `POSTGRES_URL` otomatis tersuntik ke setiap Preview & Production deployment tanpa perlu mengetik manual.
3. Klik **Deploy**.

---

## Galeri Showcase & Media Promosi (`media-showcase/`)

| Asset | Lokasi Folder | Format |
|---|---|---|
| **Maskot Wogu (Hero & 3 Pose PNG Transparan)** | `media-showcase/mascot/` | JPG & PNG RGBA |
| **Showcase Website Landscape** | `media-showcase/images/landscape/` | `1920x1080` (16:9) |
| **Showcase Website Portrait** | `media-showcase/images/portrait/` | `1080x1920` (9:16) |
| **4 Kartu Fitur IG / TikTok** | `media-showcase/images/social-ig-tiktok/` | `1080x1920` (9:16) |
| **Video 01: Kenalan WoodGuard 2.0 + Wogu** | `media-showcase/videos/01-kenalan-woodguard-landscape/` | MP4 16:9 + VO Indonesia |
| **Video 02: Fitur Patroli, Siram & Deteksi Hama** | `media-showcase/videos/02-fitur-patroli-hama-vertical/` | MP4 9:16 + VO Indonesia |
| **Video 03: UI Glassmorphism, Dark Mode & Neon** | `media-showcase/videos/03-dashboard-glassmorphism-vertical/` | MP4 9:16 + VO Indonesia |

<div align="center">
  <table>
    <tr>
      <td><img src="./media-showcase/images/social-ig-tiktok/01-patroli-otomatis.png" width="200" alt="Fitur 01 Patroli Otomatis" /></td>
      <td><img src="./media-showcase/images/social-ig-tiktok/02-deteksi-hama-kamera.png" width="200" alt="Fitur 02 Deteksi Hama" /></td>
      <td><img src="./media-showcase/images/social-ig-tiktok/03-penyiraman-otomatis-interlock.png" width="200" alt="Fitur 03 Penyiraman Interlock" /></td>
      <td><img src="./media-showcase/images/social-ig-tiktok/04-dashboard-glassmorphism-neon.png" width="200" alt="Fitur 04 Glassmorphism & Neon" /></td>
    </tr>
  </table>
</div>
