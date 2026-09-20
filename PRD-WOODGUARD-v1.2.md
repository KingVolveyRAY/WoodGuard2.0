# PRD — WOODGUARD: Robot Patroli Otomatis Monitoring Kondisi Tanaman (IoT + Deteksi Hama)

**Versi:** 1.2  **Bahasa UI:** Indonesia  **Target builder:** Antigravity (AI coding agent)
**Menggantikan:** PRD v1.0 dan v1.1 (dokumen ini adalah versi lengkap, bukan tambalan)

---

## 0. Instruksi untuk Agent (WAJIB DIBACA DULU)

1. Bangun **seluruh komponen** dalam satu monorepo sesuai struktur di §13.
2. Semua output berupa **file lengkap yang siap dijalankan**. Dilarang menghasilkan potongan kode, patch parsial, pseudo-code, atau placeholder seperti `// TODO`, `...`, `// implement later`.
3. Semua teks yang tampil di UI dan di notifikasi memakai **Bahasa Indonesia**. Zona waktu tampilan: **Asia/Jakarta (WIB)**, locale `id-ID`.
4. Sistem harus bisa **didemokan penuh tanpa hardware** lewat simulator (§12.2). Simulator harus meniru **seluruh perilaku robot otomatis** (patroli, berhenti di tanaman, menahan diri, putar balik, kembali ke Home).
5. Untuk hal yang tidak dijelaskan di dokumen ini, ambil keputusan paling sederhana yang masuk akal, lalu catat di `README.md` bagian **"Asumsi"**.
6. Kerjakan berurutan sesuai milestone di §15. Setelah tiap milestone, jalankan test/verifikasi sebelum lanjut.
7. Sertakan `.env.example` di setiap service dan `README.md` di root berisi langkah menjalankan di **Windows (PowerShell)**.
8. Dashboard dan seluruh alur inti harus berjalan di **jaringan lokal tanpa internet** (tanpa CDN). Hanya notifikasi Telegram yang membutuhkan internet, dan kegagalannya tidak boleh mengganggu fitur lain.
9. **Keselamatan aktuator adalah prioritas:** motor dan pompa harus fail-safe (berhenti bila ada bahaya, koneksi hilang, atau sinyal jalur hilang) dan saling terkunci sesuai §7.3 dan §11.
10. Semua parameter navigasi (kecepatan, gain PID, ambang sensor, waktu) berada di `config.h` firmware dengan nilai awal yang masuk akal dan komentar penjelasan, karena **wajib di-tuning di lapangan**.

### Riwayat Revisi (v1.1 → v1.2)
- Robot kini **otomatis (patroli mandiri)**. Kontrol RC/remote **dihapus dari MVP**.
- Navigasi default: **line follower** (5 sensor IR) dengan **penanda (bar) melintang di tiap tanaman**. `plant_code` ditentukan dari **urutan penanda + rute di backend**, sehingga operator tidak perlu memilih tanaman lagi.
- **Misi patroli:** Mulai / Jeda / Lanjut / Kembali ke Home dari dashboard, plus jadwal otomatis opsional.
- Robot **menahan diri (hold)** di tanaman sampai backend menyatakan pemeriksaan selesai (sensor, deteksi hama, penyiraman).
- Pengaman baru: sensor rintangan (HC-SR04), deteksi kehilangan jalur, tombol E-stop fisik, fail-safe saat jaringan putus.
- Notifikasi tambahan: robot terhalang, robot kehilangan jalur, patroli selesai.
- Pin, model data, API, simulator, milestone, dan acceptance criteria diperbarui.

---

## 1. Ringkasan Produk

**WOODGUARD** adalah robot beroda yang **berpatroli otomatis** mengikuti jalur di lantai, berhenti di depan tiap tanaman (P01, P02, …), membaca sensor (suhu/kelembapan udara DHT11, kelembapan tanah capacitive), mendeteksi hama lewat ESP32-CAM, menyiram bila tanah kering, lalu melanjutkan ke tanaman berikutnya. Semua hasil tampil di **satu web dashboard** dan dikirim sebagai **notifikasi Telegram** bila ada masalah.

**Alur kerja MVP**

```
Robot di Home. Operator menekan "Mulai Patroli" (atau jadwal otomatis berjalan)
  → robot mengikuti garis menuju tanaman berikutnya → berhenti di penanda (mis. P01)
  → robot membaca sensor (tanah, suhu, kelembapan udara)
  → kamera mengambil gambar → deteksi hama (terdeteksi / tidak)
  → ESP32 mengirim data → data muncul di web dashboard
  → tanah kering → relay aktif → pompa menyiram → tanah cukup → pompa mati
  → hama terdeteksi → buzzer menyala + notifikasi Telegram
  → backend menyatakan pemeriksaan selesai → robot lanjut ke tanaman berikutnya
  → setelah tanaman terakhir: putar balik → kembali ke Home → patroli selesai (+ ringkasan Telegram)
```

### 1.1 Tujuan
- Memeriksa semua tanaman di rute secara otomatis tanpa operator mengendalikan robot.
- Menampilkan suhu, kelembapan udara, kelembapan tanah, status pompa, dan live camera dalam satu halaman.
- Mendeteksi hama; saat terdeteksi, **buzzer menyala**, status di web berubah, dan notifikasi Telegram terkirim.
- Menampilkan **ringkasan kondisi per tanaman** (kelembapan tanah, suhu, hama, status).
- Menyiram otomatis bila tanah di bawah batas, dengan pengaman.
- Menyimpan riwayat data, riwayat deteksi hama, dan riwayat patroli.

### 1.2 Di Luar Lingkup (Out of Scope)
- Navigasi lanjutan (SLAM, GPS, navigasi berbasis kamera/visi, penghindaran rintangan dinamis dengan perencanaan ulang rute).
- Kontrol manual RC/remote (boleh ditambahkan kemudian sebagai modul override; tidak ada alokasi pin di MVP).
- Multi-robot, pengisian daya otomatis, dan kalibrasi probe otomatis.
- Pelatihan model deteksi hama (PRD hanya mendefinisikan antarmuka, mode mock, dan cara memasang model).
- Notifikasi WhatsApp (ditunda; lihat §7.8 untuk titik perluasan).
- Akses dari internet publik, multi-user, dan manajemen akun (login opsional, P2).

---

## 2. Persona & User Stories

**Persona:** Pengelola kebun kecil atau mahasiswa yang mendemokan prototype; memantau dari laptop/HP di jaringan Wi-Fi yang sama dan tidak ingin mengendalikan robot secara manual.

| ID | Sebagai | Saya ingin | Agar |
|----|---------|-----------|------|
| US-01 | Pengelola | melihat suhu, kelembapan udara, dan kelembapan tanah terkini | tahu kondisi lingkungan tanaman |
| US-02 | Pengelola | memulai patroli dengan satu tombol atau menjadwalkannya | tanaman terperiksa tanpa saya mengemudikan robot |
| US-03 | Pengelola | melihat progres patroli dan posisi robot (Home, P01, P02, …) | tahu robot sedang apa |
| US-04 | Pengelola | menjeda patroli atau menyuruh robot kembali ke Home | menghentikan robot bila perlu |
| US-05 | Pengelola | pompa menyiram otomatis saat tanah kering dan bisa saya kendalikan manual | tanaman tidak kekeringan |
| US-06 | Pengelola | melihat kamera live dan status hama | tahu ada hama atau tidak tanpa mendekat |
| US-07 | Pengelola | buzzer berbunyi dan notifikasi Telegram masuk saat hama terdeteksi | segera tahu walau tidak menatap layar |
| US-08 | Pengelola | melihat kartu kondisi tiap tanaman | tahu tanaman mana yang perlu perhatian |
| US-09 | Pengelola | diberi tahu bila robot terhalang atau kehilangan jalur | bisa membantu robot yang macet |
| US-10 | Pengelola | melihat riwayat patroli, deteksi hama, dan foto | menelusuri kejadian sebelumnya |
| US-11 | Pengelola | mengatur ambang batas, kalibrasi sensor, rute, dan jadwal | menyesuaikan dengan kondisi nyata |

---

## 3. Fitur Utama (ringkas)

1. Kartu **Suhu & Kelembapan Udara (DHT11)**
2. Kartu **Kelembapan Tanah (soil capacitive)**
3. Kartu **Status Pompa (relay + pompa)** dengan mode Auto/Manual
4. Panel **Kamera Live (ESP32-CAM)** + status **Terdeteksi / Tidak Terdeteksi**
5. **Buzzer menyala** jika hama terdeteksi
6. Panel **Patroli**: status robot, progres rute, tombol Mulai / Jeda / Lanjut / Kembali ke Home, jadwal
7. Bagian **Monitoring Kondisi Tanaman** (kartu per tanaman)
8. **Notifikasi Telegram** (hama, tanah terlalu kering, robot bermasalah, patroli selesai)

Format kartu tanaman (wajib):

```
Tanaman 01                      (P01)
Kelembapan tanah: 42%
Suhu sekitar: 28°C
Hama: Tidak terdeteksi
Status: Normal

Tanaman 02                      (P02)
Kelembapan tanah: 21%
Suhu sekitar: 30°C
Hama: Terdeteksi
Status: Perlu perhatian
```

Format notifikasi Telegram (wajib untuk dua jenis pertama):

```
⚠️ Hama terdeteksi pada Tanaman P03
⚠️ Kelembapan tanah terlalu rendah pada Tanaman P02 (21%)
```

---

## 4. Arsitektur Sistem

```
 ┌────────────────────────────┐  POST /api/telemetry (tiap 2 dtk)  ┌───────────────────────────┐
 │ ESP32 Pusat Pengendali     │ ─────────────────────────────────▶ │ Backend (NestJS)          │
 │ - Navigasi (line follower) │ ◀── respons: commands (pompa,      │ REST + SSE + SQLite       │
 │ - Driver + Motor DC        │       buzzer, hold, misi) ───────── │                           │
 │ - DHT11, Soil capacitive   │                                    │  - Telemetry & Status     │
 │ - Relay + Pompa, Buzzer    │                                    │  - Mission engine, Rute,  │
 │ - Sensor rintangan         │                                    │    Jadwal, Inspection hold│
 └────────────────────────────┘                                    │  - Camera proxy (MJPEG)   │
                                                                   │  - Detection loop         │
 ┌────────────────────────────┐  :81/stream (di-proxy backend)     │  - Pump & Buzzer logic    │
 │ ESP32-CAM                  │ ◀───────────────────────────────── │  - Notifikasi Telegram    │
 │ /capture  /stream          │  :80/capture (tiap 2 dtk)          └──────┬───────────┬────────┘
 └────────────────────────────┘                                           │ POST      │ REST/SSE/
                                                                   ┌──────▼──────┐  ┌─▼──────────────┐
        Telegram ◀── Bot API (internet) ── Backend                 │ Detector    │  │ Web (React)    │
                                                                   │ (FastAPI)   │  │ Dashboard      │
                                                                   └─────────────┘  └────────────────┘
```

**Prinsip desain**
- Perangkat hanya mengirim **data mentah** (`soil_raw`, `temp_c`, dst.). Konversi ke persen dan penentuan status dilakukan **backend**, sehingga kalibrasi/threshold bisa diubah dari web tanpa flash ulang firmware.
- **Navigasi dan keselamatan dieksekusi lokal di ESP32** (line following, deteksi rintangan, berhenti saat bahaya) dan **tidak bergantung pada jaringan**. Backend hanya memberi *niat* tingkat tinggi: mulai, jeda, lanjut, kembali ke Home, dan "tahan di tanaman".
- Backend adalah pemilik **rute, misi, dan keputusan "pemeriksaan selesai"**. Robot hanya tahu "sudah sampai di penanda ke-N" dan "boleh jalan / harus tahan".
- Perintah dikirim backend **lewat respons telemetry** (tidak perlu port masuk di ESP32). Perintah misi bersifat idempoten dan di-ack (§7.6).
- Browser menonton kamera lewat **proxy backend** agar banyak klien bisa menonton tanpa membebani ESP32-CAM.
- Semua perangkat berada di **satu jaringan Wi-Fi/LAN**; backend berjalan di laptop/PC dengan IP tetap.

---

## 5. Hardware, Jalur, & Wiring

### 5.1 ESP32 Pusat Pengendali (ESP32 DevKit V1, 30/38 pin)

| Komponen | Pin modul | Pin ESP32 | Catatan |
|----------|-----------|-----------|---------|
| DHT11 | DATA | GPIO 4 | Pull-up 10 kΩ bila sensor tanpa breakout board |
| Soil capacitive | AO (analog) | GPIO 34 (ADC1) | **Wajib pin ADC1**; ADC2 tidak bisa dipakai saat Wi-Fi aktif |
| Relay | IN | GPIO 26 | Default **active-LOW** (`RELAY_ACTIVE_LOW` di `config.h`) |
| Pompa DC | via kontak relay COM/NO | — | Catu daya pompa terpisah dari logika; dioda flyback (mis. 1N4007) paralel di pompa |
| Buzzer (aktif) | + | GPIO 27 | Bila arus > 20 mA gunakan transistor (BC547/2N2222) |
| LED status | — | GPIO 2 | Berkedip saat mengirim data, mati saat Wi-Fi putus |
| Driver motor (TB6612 disarankan; L298N boleh) ENA | PWM kiri | GPIO 25 | Kanal LEDC 0 |
| Driver motor IN1 / IN2 | arah kiri | GPIO 16 / GPIO 17 | |
| Driver motor ENB | PWM kanan | GPIO 33 | Kanal LEDC 1 |
| Driver motor IN3 / IN4 | arah kanan | GPIO 18 / GPIO 19 | |
| Line sensor L2 (paling kiri) | OUT digital | GPIO 36 | Input-only, cocok untuk sensor |
| Line sensor L1 | OUT digital | GPIO 39 | Input-only |
| Line sensor C (tengah) | OUT digital | GPIO 35 | Input-only |
| Line sensor R1 | OUT digital | GPIO 32 | |
| Line sensor R2 (paling kanan) | OUT digital | GPIO 13 | |
| Sensor rintangan HC-SR04 (P1) TRIG | TRIG | GPIO 23 | |
| Sensor rintangan HC-SR04 (P1) ECHO | ECHO | GPIO 22 | **Wajib pembagi tegangan 5 V → 3,3 V** (mis. 1 kΩ + 2 kΩ) |

> Pin cadangan bebas: GPIO 14 dan GPIO 21. Hindari GPIO 0/5/12/15 (strapping).

**Sensor jalur:** modul IR reflektif digital (mis. TCRT5000 × 5) dipasang sejajar melintang di depan robot, tinggi ± 5–10 mm dari lantai, ditenagai 3,3 V. Polaritas (garis = HIGH atau LOW) diatur `LINE_ACTIVE_HIGH` di `config.h`; sensitivitas diatur lewat potensiometer modul.

### 5.2 Catu Daya & Keselamatan Fisik (kritis)
- Motor DC menimbulkan lonjakan arus dan penurunan tegangan yang bisa mereset ESP32. **Pisahkan regulator:** baterai → (a) driver motor, (b) buck converter 5 V → ESP32 (VIN) dan ESP32-CAM.
- Semua **GND digabung (common ground)**.
- Pasang kapasitor 470–1000 µF dekat input catu driver motor dan 100 nF di terminal motor.
- Pompa boleh memakai sumber sendiri; hanya kontak relay yang dilalui arus pompa.
- ESP32-CAM butuh 5 V stabil minimal 1 A.
- **Tombol E-stop fisik (wajib pada robot nyata):** saklar yang memutus catu daya motor (dan sebaiknya pompa), mudah dijangkau. Tombol Jeda di web **bukan** pengaman darurat karena bergantung jaringan (latensi hingga beberapa detik).

### 5.3 ESP32-CAM (AI-Thinker)
- Berbasis contoh `CameraWebServer`: **`/stream` di port 81**, **`/capture` di port 80**.
- Resolusi `FRAMESIZE_VGA` (640×480), `jpeg_quality` 12, Wi-Fi power save dimatikan.
- Dipasang di robot menghadap tanaman.

### 5.4 Spesifikasi Jalur Patroli
```
 HOME(0)       P01           P02           P03
   ▬▬▬━━━━━━━━━▬▬▬━━━━━━━━━━━▬▬▬━━━━━━━━━━━▬▬▬      ← garis hitam (2–3 cm) di lantai terang
    ▲            🌱            🌱            🌱
  robot
  mulai
  di sini   ▬▬▬ = penanda (bar) hitam melintang, tebal ≥ 3 cm, panjang ≥ lebar array sensor
```
- Garis hitam lebar 2–3 cm pada lantai/alas terang, tanpa tikungan tajam (< 90°) pada MVP; jalur lurus atau lengkung landai.
- **Penanda (bar)** melintang di posisi **Home (indeks 0)** dan tiap tanaman (**indeks 1…N**). Jumlah penanda tanaman **harus sama dengan jumlah tanaman di rute** (§7.6).
- Jarak antar penanda ≥ 30 cm. Tanaman diletakkan di sisi jalur sehingga, setelah robot berhenti di penanda, probe tanah dan kamera menghadap tanaman (penyesuaian jarak berhenti lewat `STATION_ALIGN_MS`).
- Robot **selalu dinyalakan/diletakkan di Home menghadap ke arah tanaman pertama**. Ujung rute tidak butuh garis tambahan: robot **memutar balik di tanaman terakhir**.

### 5.5 Asumsi Fisik
- Probe soil capacitive terpasang di robot dan **menyentuh tanah saat robot berhenti di penanda** (mekanisme probe di luar cakupan PRD).
- Drive diferensial 2 motor DC (kiri/kanan), tanpa encoder (posisi dihitung dari penanda, bukan jarak).

---

## 6. Functional Requirements

Prioritas: **P0** = wajib (MVP), **P1** = penting, **P2** = opsional.

### 6.1 Dashboard
| ID | Pri | Requirement |
|----|-----|-------------|
| FR-01 | P0 | Kartu **Suhu & Kelembapan Udara (DHT11)**: suhu °C (1 desimal) sebagai nilai utama, kelembapan udara % sebagai info tambahan, waktu update, sparkline 30 menit. |
| FR-02 | P0 | Kartu **Kelembapan Tanah**: nilai %, label **Kering** (< `soil_dry_pct`) / **Lembap** / **Basah** (> `soil_wet_pct`). Bila robot **tidak sedang memeriksa** atau belum stabil (§7.6) tampilkan `—` dan keterangan "Menunggu robot di tanaman". |
| FR-03 | P0 | Kartu **Status Pompa**: **NYALA/MATI**, mode **Auto/Manual**, tombol nyalakan/matikan manual, sisa durasi, alasan bila ditolak (mis. "Robot tidak sedang memeriksa tanaman"). |
| FR-04 | P0 | Panel **Kamera Live**: stream MJPEG dari `/api/camera/stream`; status koneksi kamera; tombol muat ulang. |
| FR-05 | P0 | Badge **Status Hama**: **TERDETEKSI** (merah, berkedip halus) / **TIDAK TERDETEKSI** (hijau) + label, confidence, dan waktu deteksi terakhir. |
| FR-06 | P0 | Indikator **Buzzer** (Aktif/Mati). Buzzer nyala saat hama terdeteksi. |
| FR-07 | P1 | Tombol **Bisukan Buzzer** (mute N detik, default 60). |
| FR-08 | P0 | Bagian **Monitoring Kondisi Tanaman**: grid kartu per tanaman (format §3). |
| FR-09 | P0 | Update **real-time** lewat SSE; bila SSE putus, fallback polling tiap 3 detik. |
| FR-10 | P0 | Indikator koneksi: **Robot Online/Offline**, **Kamera Online/Offline**. |
| FR-11 | P0 | Panel **Patroli**: status robot (Di Home / Menuju tanaman / Memeriksa {kode} / Berputar / Kembali ke Home / Dijeda / Terhalang / Kehilangan jalur / Error / Offline), **progres rute** (Home → P01 → P02 → …, tiap titik bertanda selesai / sedang / menunggu), tombol **Mulai Patroli**, **Jeda**, **Lanjut**, **Kembali ke Home** (aktif sesuai kondisi), serta waktu patroli terakhir dan berikutnya (bila terjadwal). |
| FR-12 | P1 | Grafik suhu, kelembapan udara, dan kelembapan tanah (1 jam / 24 jam / 7 hari). |
| FR-13 | P1 | **Log Kejadian** (hama terdeteksi/hilang, pompa on/off, misi mulai/selesai/jeda, robot terhalang/kehilangan jalur, perangkat offline/online, notifikasi gagal), 50 terbaru. |
| FR-14 | P0 | Panel **Mode Demo** (tampil hanya bila detector `mock`): tombol "Simulasikan hama ON/OFF". |

### 6.2 Halaman Lain
| ID | Pri | Requirement |
|----|-----|-------------|
| FR-15 | P1 | **Detail Tanaman** `/tanaman/:code`: grafik riwayat, tabel bacaan, riwayat deteksi tanaman itu. |
| FR-16 | P1 | **Riwayat Deteksi Hama** `/hama`: galeri foto (bounding box), waktu, tanaman, label, confidence; pagination. |
| FR-17 | P0 | **Pengaturan** `/pengaturan`: threshold, kalibrasi soil ("Set sebagai KERING/BASAH" memakai `soil_raw` terkini), IP kamera, parameter pompa, **rute** (tanaman yang ikut patroli + urutan), **jadwal patroli** (interval + jam aktif), kelola tanaman (tambah/ubah nama/hapus), pengaturan notifikasi (toggle per jenis, cooldown, "Kirim pesan tes", status konfigurasi Telegram). |
| FR-18 | P1 | **Riwayat Patroli** `/patroli`: daftar misi (waktu, pemicu manual/jadwal, durasi, hasil), detail per misi (tanaman yang diperiksa dan hasilnya). |
| FR-19 | P1 | **Riwayat Notifikasi**: waktu, jenis, tanaman, status terkirim/gagal. |
| FR-20 | P2 | Ekspor CSV bacaan sensor. |
| FR-21 | P2 | PWA (installable, offline shell). |
| FR-22 | P2 | Login sederhana (password tunggal) untuk halaman web. |

### 6.3 Backend & Sistem
| ID | Pri | Requirement |
|----|-----|-------------|
| FR-23 | P0 | Endpoint telemetry menerima data robot, menghitung `soil_pct`, menyimpan bacaan, memperbarui state robot & tanaman, dan membalas dengan `commands`. |
| FR-24 | P0 | **Mission engine**: siklus hidup misi, rute, perintah idempoten dengan ack (§7.6). |
| FR-25 | P0 | **Inspection hold**: menentukan kapan pemeriksaan di tanaman selesai (§7.7). |
| FR-26 | P0 | Seed tanaman awal **P01–P03** dan rute default saat pertama jalan (`SEED_PLANTS=3`). |
| FR-27 | P0 | Loop deteksi hama + state machine debouncing (§7.4). |
| FR-28 | P0 | Logika status tanaman (§7.1). |
| FR-29 | P0 | Logika pompa auto/manual + interlock (§7.3). |
| FR-30 | P0 | **Notifikasi Telegram** (§7.8). |
| FR-31 | P0 | Autentikasi perangkat via header `X-Device-Key`. |
| FR-32 | P0 | Deteksi perangkat offline (§7.5). |
| FR-33 | P1 | **Jadwal patroli**: mulai otomatis sesuai interval dan jam aktif (§7.6). |
| FR-34 | P0 | **Simulator** robot otomatis + kamera palsu + mock deteksi + mock Telegram (§12.2). |
| FR-35 | P1 | Retensi data: hapus bacaan lebih lama dari `reading_retention_days`. |

---

## 7. Aturan Bisnis

### 7.1 Status Tanaman
Dihitung ulang setiap ada bacaan **valid** atau hasil deteksi baru untuk tanaman tersebut (definisi "valid": §7.6).

```
reasons = []
if pest_detected:            reasons.push("Hama terdeteksi")
if soil_pct < soil_dry_pct:  reasons.push("Tanah kering")
if temp_c  > temp_high_c:    reasons.push("Suhu tinggi")

status = "Perlu perhatian" if reasons non-empty else "Normal"
if tanaman belum pernah diperiksa:               status = "Belum diperiksa" (abu-abu)
if pemeriksaan terakhir > plant_stale_after_s:   status = "Data lama"      (abu-abu), nilai terakhir tetap tampil
```

- `Normal` = hijau; `Perlu perhatian` = kuning (merah bila ada hama); `Belum diperiksa` / `Data lama` = abu-abu.
- Kartu menampilkan `reasons` sebagai teks kecil dan "Diperiksa {waktu relatif}".
- Bila pemeriksaan berakhir karena batas waktu (§7.7), tambahkan catatan "Pemeriksaan tidak lengkap" pada kartu (tidak mengubah status sendiri).
- Contoh acuan: soil 42%, suhu 28°C, tanpa hama → **Normal**. Soil 21%, suhu 30°C, hama terdeteksi → **Perlu perhatian** (alasan: Hama terdeteksi; Tanah kering).

### 7.2 Konversi Kelembapan Tanah
```
soil_pct = clamp( (soil_raw_dry - soil_raw) / (soil_raw_dry - soil_raw_wet) * 100 , 0, 100 )
```
Default `soil_raw_dry = 3200`, `soil_raw_wet = 1400` (perkiraan awal sensor capacitive; **harus dikalibrasi** lewat Pengaturan). Bila `soil_raw_dry == soil_raw_wet`, kembalikan error validasi.

### 7.3 Logika Pompa (P0) + Interlock
Alur MVP: **soil di bawah batas → ESP32 mengaktifkan relay → pompa menyala → tanaman disiram → soil mencapai batas → pompa mati.**

- **Syarat mutlak menyalakan pompa** (auto maupun manual): robot berstatus **Memeriksa** (`nav_state = at_station`, diam) dan online. Bila tidak terpenuhi, perintah pompa ditolak (`409`, pesan "Robot tidak sedang memeriksa tanaman").
- **Mode Auto:**
  - Nyala bila **2 bacaan valid berturut-turut** `soil_pct < pump_on_below_pct` dan tidak sedang cooldown.
  - Mati bila `soil_pct >= pump_off_above_pct`, **atau** sudah jalan `pump_max_run_s`, **atau** robot meninggalkan penanda / dijeda / terhalang / offline.
  - Setelah mati, **cooldown** `pump_cooldown_s` sebelum boleh menyala otomatis lagi.
- **Mode Manual:** perintah dari web diteruskan selama syarat mutlak terpenuhi, tetap dibatasi `pump_max_run_s`.
- **Robot tidak boleh berangkat saat pompa menyala:** backend menahan `hold = true` sampai pompa berhenti (§7.7).
- **Firmware fail-safe:** batas keras `PUMP_HARD_MAX_MS = 60000`; pompa dimatikan bila Wi-Fi/server terputus > 30 detik; pompa **dimatikan seketika bila motor bergerak** (interlock lokal, tidak menunggu backend).
- Catat event `pump_on` / `pump_off` beserta alasannya.

### 7.4 Deteksi Hama & Buzzer
1. Tiap `detect_interval_s` (default 2 dtk) backend mengambil `GET http://{cam_host}/capture` (timeout 3 dtk).
2. JPEG dikirim ke Detector `POST /detect` (timeout 5 dtk).
3. **Debouncing:** `pest_active = true` bila **≥ 2 dari 3 frame terakhir** positif; kembali `false` bila **semua frame negatif selama `buzzer_clear_after_s`** (default 5 dtk).
4. Saat `pest_active` naik: simpan record `detections` + foto teranotasi, buat event `pest_detected`, set `commands.buzzer = true`, picu notifikasi (§7.8).
5. Selama aktif, foto baru disimpan maksimal 1 kali per 10 detik.
6. Saat `pest_active` turun: event `pest_cleared`, `commands.buzzer = false`.
7. Mute buzzer (FR-07) hanya menekan `commands.buzzer` menjadi false sementara; status hama di web tetap TERDETEKSI.
8. **Keterkaitan tanaman:** deteksi berjalan terus (badge live dan buzzer tetap bekerja saat robot berpatroli). Hasil per tanaman (`plant_state.pest_detected`) hanya dihitung dari frame yang diambil **saat robot berstatus Memeriksa dan sudah stabil** (§7.6) dengan aturan 2-dari-3 yang sama, dan **bertahan sampai tanaman diperiksa ulang**. Sebelum ada `detect_frames_required` frame valid, kartu menampilkan "Hama: Belum diperiksa".
9. Bila kamera/detector tidak bisa dijangkau: **Kamera Offline**, `pest_active` tidak diubah, catat event.
10. **Label hama fleksibel:** detector mengembalikan label kelas; kelas yang dianggap hama diatur `PEST_LABELS` (mis. `hama` atau `burung`; kosong = semua kelas). Riwayat menampilkan label apa adanya.

### 7.5 Offline
- Robot offline bila tidak ada telemetry selama `device_offline_after_s` (default 15 dtk) → event `device_offline`, command pompa & buzzer menjadi `false`, status robot **Offline**.
- Selama offline **misi tidak dianggap gagal**: robot menjalankan fail-safe jaringan sendiri (§11.1: jeda, lalu pulang bila terlalu lama). Saat telemetry kembali, backend **menyinkronkan** status dari `nav_state` + `mission_id` yang dilaporkan robot.
- Kamera offline bila 3 upaya `/capture` berturut-turut gagal.
- Robot offline **tidak** mengubah status kartu tanaman; kartu tetap menampilkan hasil pemeriksaan terakhir (menjadi "Data lama" setelah `plant_stale_after_s`).

### 7.6 Status Robot, Rute, & Misi Patroli

**Status navigasi yang dilaporkan firmware (`nav_state`):**

| nav_state | Arti | `moving` |
|-----------|------|----------|
| `idle_home` | Diam di Home (indeks 0), menunggu misi | false |
| `following` | Mengikuti garis menuju penanda berikutnya (arah pergi) | true |
| `at_station` | Berhenti di penanda tanaman, siap/sedang diperiksa | false |
| `turning` | Berputar di tempat (putar balik di tanaman terakhir, atau menghadap ke depan di Home) | true |
| `returning` | Mengikuti garis kembali ke Home (arah pulang), melewati penanda tanpa berhenti | true |
| `paused` | Dijeda (perintah web atau fail-safe jaringan) | false |
| `blocked` | Berhenti karena rintangan di depan | false |
| `lost_line` | Kehilangan jalur (semua sensor tidak melihat garis > `LINE_LOST_MS`) | false |
| `error` | Kegagalan lain (mis. putar balik gagal/timeout) | false |

Backend menambahkan `offline`. Status ini yang ditampilkan di panel Patroli (label Bahasa Indonesia di FR-11).

**Rute:**
- Rute = daftar tanaman dengan `route_order` terisi (urut naik). Penanda ke-*i* di jalur = tanaman ke-*i* di rute; **`plant_code` = `route[station_index − 1]`**. Robot hanya mengirim `station_index`.
- Perubahan rute hanya berlaku pada misi berikutnya; tidak boleh diubah saat misi berjalan (`409`).
- Rute kosong → misi tidak bisa dimulai.

**Tanaman Aktif** = `route[station_index − 1]` **hanya** ketika `nav_state = at_station`; di kondisi lain tidak ada Tanaman Aktif.

**Bacaan valid untuk tanaman** = `nav_state = at_station`, `moving = false`, dan robot sudah berada di penanda ≥ `inspect_settle_s` (default 3 dtk; dihitung backend dari transisi ke `at_station`).
- Bacaan **tidak valid** tetap disimpan di `readings` (`plant_id = NULL`, `soil_valid = 0`) untuk grafik live suhu/kelembapan udara, tetapi **tidak** memperbarui `plant_state`, **tidak** memicu pompa auto, dan **tidak** memicu notifikasi tanah kering. (Probe di udara terbaca "kering" — ini mencegah penyiraman/alarm palsu.)

**Siklus hidup misi (backend):**

```
idle ──start──▶ starting ──robot lapor following──▶ running ⇄ paused
running/paused ──return_home──▶ returning
running/returning ──robot lapor idle_home──▶ completed (semua tanaman diperiksa) | returned (dibatalkan/kembali paksa)
mana pun ──timeout / error tak terpulihkan──▶ failed
```

- **Syarat mulai:** robot online, `nav_state = idle_home`, tidak ada misi aktif, rute tidak kosong, robot tidak `error`. Bila tidak → `409` dengan alasan.
- **Perintah ke robot** dikirim di setiap respons telemetry sebagai *desired state*: `commands.mission = { id, seq, action, route }` dengan `action ∈ {start, pause, resume, return_home, none}`. `seq` naik setiap ada aksi baru. Robot mengulang `ack_seq` di telemetry setelah menerapkan aksi; backend **terus mengirim ulang** sampai `ack_seq == seq`. Robot mengabaikan `seq` yang sudah pernah diterapkan (idempoten).
- **Pause** menghentikan motor di tempat (posisi dipertahankan); **Resume** melanjutkan. Bila dijeda saat `at_station`, pemeriksaan tetap dilanjutkan sampai selesai lalu robot menunggu.
- **Return_home**: robot putar balik di posisinya lalu menyusuri garis pulang (melewati penanda tanpa berhenti sambil menghitung mundur) dan berhenti di Home.
- **Timeout misi:** bila misi berjalan > `mission_timeout_min` (default 30), backend mengirim `return_home`, mencatat event, dan misi berakhir sebagai `returned`.
- **Jadwal (P1):** bila `patrol_interval_min > 0`, robot `idle_home`, online, waktu sekarang di dalam jendela `patrol_active_from`–`patrol_active_to` (WIB), dan sudah ≥ interval sejak misi terakhir dimulai → backend memulai misi otomatis (pemicu `schedule`).
- **Sinkronisasi setelah offline:** bila robot melaporkan `idle_home` tanpa `mission_id` padahal misi `running` → tandai `returned`/`completed` sesuai jumlah tanaman yang sudah diperiksa.

### 7.7 Pemeriksaan di Tanaman & "Hold"
Saat robot tiba di penanda (`nav_state` menjadi `at_station`), backend memulai **sesi pemeriksaan** dan mengirim `commands.hold = true`. Robot **tidak boleh berangkat** selama `hold = true`.

Pemeriksaan **selesai** (backend mengirim `hold = false`) bila semua terpenuhi:
1. `inspect_min_dwell_s` (default 5 dtk) telah berlalu sejak tiba;
2. `inspect_settle_s` telah berlalu dan ada **≥ 2 bacaan valid** tanah;
3. deteksi hama: ada **≥ `detect_frames_required` (default 3) frame valid** yang dievaluasi setelah settle, **atau** kamera sedang offline;
4. pompa **tidak sedang menyala** dan tidak ada penyalaan otomatis yang tertunda (mis. soil sudah ≥ `pump_on_below_pct`, atau pompa sudah selesai satu siklus, atau sedang cooldown).

**Batas keras:** bila sesi melebihi `inspect_max_dwell_s` (default 90 dtk), backend melepas `hold` apa pun kondisinya, mematikan pompa, mencatat event, dan menandai pemeriksaan "tidak lengkap".

Setelah selesai: simpan ringkasan ke `mission_stops` (§8), naikkan progres misi, lalu robot berangkat (arah pergi atau, di tanaman terakhir, putar balik). Firmware punya batas sendiri `INSPECT_FW_MAX_DWELL_MS` (120 dtk) agar robot tidak macet selamanya bila backend keliru.

### 7.8 Notifikasi Telegram (P0)
- Channel: **Telegram Bot API** (`sendMessage`, dan `sendPhoto` untuk foto deteksi). Rahasia di `.env`: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (boleh beberapa, dipisah koma). Opsional `TELEGRAM_API_BASE` (default `https://api.telegram.org`, untuk mock saat tes) dan `NOTIFY_DRY_RUN=true` (pesan hanya dicatat di log/tabel dengan status `dry-run`, tanpa internet).
- Jenis notifikasi:

| Jenis | Pri | Pemicu | Pesan |
|-------|-----|--------|-------|
| `pest` | P0 | `pest_active` naik | `⚠️ Hama terdeteksi pada Tanaman {code}` (+ foto teranotasi sebagai caption yang sama). Bila robot sedang tidak di tanaman: `⚠️ Hama terdeteksi (robot sedang bergerak)` |
| `soil_low` | P0 | bacaan valid pertama yang membuat tanaman berstatus tanah kering (transisi tidak kering → kering) | `⚠️ Kelembapan tanah terlalu rendah pada Tanaman {code} ({soil_pct}%)` |
| `robot_blocked` | P1 | `nav_state = blocked` > 10 dtk | `⚠️ WOODGUARD terhalang rintangan ({lokasi})` |
| `line_lost` | P1 | `nav_state = lost_line` | `⚠️ WOODGUARD kehilangan jalur ({lokasi})` |
| `mission_done` | P1 | misi `completed` | `✅ Patroli selesai: {n} tanaman diperiksa, {m} perlu perhatian ({daftar kode})` |
| `device_offline` | P1 (default mati) | robot offline | `⚠️ WOODGUARD offline` |

  `{lokasi}` = "di Tanaman {code}", "di Home", atau "antara {kode} dan {kode}" berdasarkan `station_index` dan arah.
- **Anti-spam:** kunci `(jenis, kode tanaman/lokasi)` dengan cooldown `notify_cooldown_s` (default 300 dtk).
- Pengiriman **asinkron** lewat antrean dengan retry 3× (backoff 2/5/10 dtk); **tidak boleh menghambat** telemetry, deteksi, misi, atau UI.
- Semua percobaan dicatat di tabel `notifications` (status `sent` / `failed` / `dry-run`, error). Kegagalan menghasilkan event `notification_failed`.
- Bila token/chat id kosong: modul non-aktif dengan peringatan jelas di log dan `/api/health` (`telegram: "not_configured"`); aplikasi tetap normal.
- Rancang antarmuka `NotificationChannel { send(message, photo?) }` sehingga WhatsApp bisa ditambah tanpa mengubah logika pemicu.
- Toggle per jenis dan cooldown dapat diubah dari Pengaturan (`notify_*`).

---

## 8. Model Data (SQLite)

Gunakan **TypeORM + SQLite** (`synchronize: true` boleh untuk prototype). Timestamp disimpan UTC (ISO 8601), ditampilkan WIB.

```sql
plants(
  id INTEGER PK, code TEXT UNIQUE,        -- 'P01' (regex ^P\d{2,3}$, disimpan huruf besar)
  name TEXT,                               -- 'Tanaman 01' (default dari kode)
  location TEXT NULL,
  route_order INTEGER NULL,                -- NULL = tidak ikut rute; 1..N = urutan penanda
  created_at DATETIME
)

missions(
  id INTEGER PK, state TEXT,               -- starting|running|paused|returning|completed|returned|failed
  trigger TEXT,                            -- manual|schedule
  route_json TEXT,                         -- snapshot rute saat mulai, mis. ["P01","P02","P03"]
  stations_total INTEGER, stations_done INTEGER,
  started_at DATETIME, ended_at DATETIME NULL, result_note TEXT NULL
)

mission_stops(
  id INTEGER PK, mission_id INTEGER FK->missions.id, plant_id INTEGER FK->plants.id,
  arrived_at DATETIME, left_at DATETIME NULL,
  temp_c REAL NULL, soil_pct REAL NULL, pest_detected INTEGER NULL,
  pump_ran INTEGER DEFAULT 0, complete INTEGER DEFAULT 0,   -- complete=0 bila kena batas waktu
  status TEXT NULL
)

readings(
  id INTEGER PK, plant_id INTEGER NULL FK->plants.id,
  device_id TEXT, mission_id INTEGER NULL,
  nav_state TEXT, station_index INTEGER, moving INTEGER, soil_valid INTEGER,
  temp_c REAL NULL, air_humidity_pct REAL NULL,
  soil_raw INTEGER, soil_pct REAL,
  pump_on INTEGER, buzzer_on INTEGER, obstacle_cm REAL NULL, rssi INTEGER NULL,
  created_at DATETIME                      -- INDEX (plant_id, created_at)
)

plant_state(                               -- 1 baris per tanaman = data untuk kartu
  plant_id INTEGER PK FK->plants.id,
  temp_c REAL NULL, air_humidity_pct REAL NULL, soil_pct REAL NULL,
  soil_low INTEGER DEFAULT 0, last_reading_at DATETIME NULL,
  pest_detected INTEGER NULL,              -- NULL = belum diperiksa
  pest_label TEXT NULL, pest_confidence REAL NULL, pest_checked_at DATETIME NULL,
  incomplete INTEGER DEFAULT 0,
  status TEXT, reasons_json TEXT
)

detections(
  id INTEGER PK, plant_id INTEGER NULL FK->plants.id, mission_id INTEGER NULL,
  detected INTEGER, label TEXT NULL, confidence REAL, boxes_json TEXT,
  image_path TEXT NULL, source TEXT,       -- 'yolo' | 'mock'
  created_at DATETIME
)

events(
  id INTEGER PK, type TEXT,                -- pest_detected|pest_cleared|pump_on|pump_off|
                                           -- mission_started|mission_completed|mission_returned|mission_failed|mission_paused|mission_resumed|
                                           -- station_arrived|station_left|inspection_timeout|
                                           -- robot_blocked|robot_unblocked|line_lost|
                                           -- device_offline|device_online|camera_offline|camera_online|notification_failed
  message TEXT, plant_id INTEGER NULL, created_at DATETIME
)

notifications(
  id INTEGER PK, type TEXT,                -- pest|soil_low|robot_blocked|line_lost|mission_done|device_offline|test
  plant_id INTEGER NULL, channel TEXT,     -- 'telegram'
  message TEXT, status TEXT,               -- sent|failed|dry-run
  error TEXT NULL, created_at DATETIME
)

settings( key TEXT PK, value_json TEXT )
```

Foto deteksi disimpan di `backend/data/detections/YYYY-MM-DD/<id>.jpg`, disajikan lewat `/api/detections/:id/image`.

### 8.1 Default Settings
```json
{
  "soil_dry_pct": 30,
  "soil_wet_pct": 60,
  "temp_high_c": 35,
  "soil_raw_dry": 3200,
  "soil_raw_wet": 1400,
  "pump_mode": "auto",
  "pump_on_below_pct": 30,
  "pump_off_above_pct": 45,
  "pump_max_run_s": 30,
  "pump_cooldown_s": 300,
  "inspect_settle_s": 3,
  "inspect_min_dwell_s": 5,
  "inspect_max_dwell_s": 90,
  "detect_frames_required": 3,
  "patrol_interval_min": 0,
  "patrol_active_from": "06:00",
  "patrol_active_to": "18:00",
  "mission_timeout_min": 30,
  "buzzer_clear_after_s": 5,
  "buzzer_mute_default_s": 60,
  "detect_interval_s": 2,
  "detect_conf_threshold": 0.5,
  "cam_host": "192.168.1.50",
  "device_offline_after_s": 15,
  "plant_stale_after_s": 1800,
  "reading_retention_days": 30,
  "notify_enabled": true,
  "notify_pest": true,
  "notify_soil_low": true,
  "notify_robot_issue": true,
  "notify_mission_done": true,
  "notify_device_offline": false,
  "notify_cooldown_s": 300
}
```
`patrol_interval_min = 0` berarti jadwal mati (hanya manual). Rahasia (`DEVICE_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) **hanya** di `.env`, tidak pernah dikembalikan oleh `GET /api/settings`.

---

## 9. Spesifikasi API

Semua endpoint diawali `/api`. Format JSON. Error: `{ "statusCode": 400, "message": "...", "error": "Bad Request" }`. Validasi input dengan `class-validator`.

### 9.1 Perangkat (butuh header `X-Device-Key`)

**`POST /api/telemetry`**
```json
// request
{
  "device_id": "woodguard-01",
  "nav_state": "at_station",     // lihat tabel §7.6
  "station_index": 2,            // 0 = Home; 1..N = penanda terakhir yang dicapai/dilewati
  "mission_id": 12,              // null bila tidak sedang misi
  "ack_seq": 5,                  // seq perintah misi terakhir yang sudah diterapkan
  "moving": false,
  "temp_c": 28.0,                // null jika DHT11 gagal baca
  "air_humidity_pct": 65,        // null jika gagal baca
  "soil_raw": 2300,
  "pump_on": false,
  "buzzer_on": false,
  "obstacle_cm": null,           // jarak rintangan bila sensor ada, selain itu null
  "uptime_s": 1234,
  "rssi": -60
}
// response 200
{
  "ok": true,
  "server_time": "2026-09-19T03:00:00Z",
  "active_plant": "P02",         // null bila tidak sedang memeriksa
  "commands": {
    "pump": false,
    "buzzer": false,
    "hold": true,                // true = robot harus tetap di penanda
    "mission": { "id": 12, "seq": 5, "action": "none", "route": ["P01","P02","P03"] }
                                 // null bila tidak ada misi/perintah
  }
}
```
Tanpa/salah key → `401`.

### 9.2 Web

| Method | Path | Fungsi |
|--------|------|--------|
| GET | `/api/health` | Cek layanan: backend, detector (+ `detector_mode`), kamera, robot, `telegram: configured\|not_configured` |
| GET | `/api/overview` | Nilai terbaru: suhu, kelembapan udara, `soil_pct` (+`soil_valid`), pompa, `pest_active`, buzzer, koneksi robot/kamera |
| GET | `/api/robot/state` | `{state, station_index, active_plant, mission_id, since}` |
| GET | `/api/mission` | Misi aktif + progres (`stations_done/total`, daftar titik rute beserta statusnya) atau `null` |
| POST | `/api/mission/start` | Mulai patroli (`409` bila syarat §7.6 tidak terpenuhi) |
| POST | `/api/mission/pause` | Jeda |
| POST | `/api/mission/resume` | Lanjut |
| POST | `/api/mission/return-home` | Kembali ke Home |
| GET | `/api/missions?limit=&offset=` | Riwayat misi; `GET /api/missions/:id` = detail + `mission_stops` |
| GET / PUT | `/api/route` | Baca/ubah rute `{plants: ["P01","P02","P03"]}` (`409` saat misi berjalan) |
| GET | `/api/plants` | Daftar tanaman **beserta `plant_state`** (untuk kartu) |
| POST | `/api/plants` | Tambah tanaman `{code, name, location?}` |
| PATCH | `/api/plants/:code` | Ubah nama/lokasi |
| DELETE | `/api/plants/:code` | Hapus tanaman (`409` bila ada di rute misi aktif) |
| GET | `/api/plants/:code/readings?from=&to=&limit=` | Riwayat bacaan (downsample bila > 1000 titik) |
| GET | `/api/readings?range=1h\|24h\|7d` | Riwayat gabungan untuk grafik dashboard |
| GET | `/api/detections?limit=&offset=&plant=` | Riwayat deteksi |
| GET | `/api/detections/:id/image` | Foto deteksi (JPEG) |
| POST | `/api/detections/mock` | `{ "detected": true\|false }` — paksa hasil deteksi (hanya mode mock; selain itu `409`) |
| GET | `/api/events?limit=50` | Log kejadian |
| GET | `/api/camera/stream` | Proxy MJPEG (`multipart/x-mixed-replace`) |
| GET | `/api/camera/snapshot` | Satu frame JPEG |
| GET | `/api/pump` | `{mode, on, remaining_s, cooldown_s, blocked_reason}` |
| POST | `/api/pump` | `{mode: "auto"\|"manual", on?: boolean}` — `409` bila syarat mutlak §7.3 tidak terpenuhi |
| POST | `/api/buzzer/mute` | `{seconds?: number}` |
| GET / PUT | `/api/settings` | Baca/ubah pengaturan (§8.1) |
| POST | `/api/calibration/soil` | `{point: "dry"\|"wet"}` — pakai `soil_raw` terkini |
| POST | `/api/notifications/test` | Kirim pesan tes Telegram |
| GET | `/api/notifications?limit=` | Riwayat notifikasi |
| GET | `/api/stream/events` | **SSE** |

### 9.3 SSE `/api/stream/events`
| Event | Isi |
|-------|-----|
| `overview` | Sama dengan `/api/overview` (tiap ada telemetry baru) |
| `robot` | Status robot / posisi / Tanaman Aktif berubah |
| `mission` | Misi berubah (state, progres, titik rute) |
| `plant` | `plant_state` satu tanaman yang berubah |
| `detection` | `{pest_active, label, confidence, plant_code, at}` tiap perubahan status hama |
| `pump` | Status pompa berubah |
| `connection` | `{robot: "online"\|"offline", camera: "online"\|"offline"}` |
| `event` | Entri log kejadian baru |

Kirim `: ping` tiap 15 detik agar koneksi tetap hidup.

### 9.4 Proxy Kamera
- Backend menjaga **satu koneksi upstream** ke `http://{cam_host}:81/stream` dan meneruskan (fan-out) ke semua klien. Upstream ditutup saat tidak ada klien, dibuka lagi saat ada klien baru.
- Content-Type diteruskan apa adanya beserta boundary.

---

## 10. Spesifikasi UI (React)

**Stack:** React 18 + Vite + TypeScript + Tailwind CSS + Recharts + React Router. Tanpa CDN. **Mobile-first**. Mode terang/gelap (ikuti sistem + tombol toggle).

### 10.1 Layout Dashboard `/`

```
┌────────────────────────────────────────────────────────────────────┐
│ 🌲 WOODGUARD                         ● Robot Online  ● Kamera Online │
├────────────────────────────────────────────────────────────────────┤
│ Patroli: ● Memeriksa P02 (2 dari 3)                                 │
│ Rute:  HOME ✓ ─ P01 ✓ ─ P02 ● ─ P03 ○        Berikutnya: 14:30      │
│ [Mulai Patroli] [Jeda] [Lanjut] [Kembali ke Home]                   │
├───────────────┬───────────────┬───────────────┬────────────────────┤
│ Suhu (DHT11)  │ Kelembapan    │ Status Pompa  │ Status Hama        │
│ 28.0 °C       │ Tanah  42 %   │ MATI  [Auto]  │ TIDAK              │
│ Udara: 65 %   │ Lembap        │ [Nyalakan]    │ TERDETEKSI         │
├───────────────┴───────────────┴───────────────┴────────────────────┤
│ Kamera Live                          │ Grafik (1j | 24j | 7h)      │
│ ┌──────────────────────────────┐     │  Suhu, Kelembapan Udara &   │
│ │        stream MJPEG          │     │  Kelembapan Tanah           │
│ └──────────────────────────────┘     │                             │
│ [TIDAK TERDETEKSI]  Buzzer: MATI [Bisukan]   Mode Demo: [Simulasi hama] │
├────────────────────────────────────────────────────────────────────┤
│ Monitoring Kondisi Tanaman                                         │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐                       │
│ │ Tanaman 01 │ │ Tanaman 02 │ │ Tanaman 03 │                       │
│ └────────────┘ └────────────┘ └────────────┘                       │
├────────────────────────────────────────────────────────────────────┤
│ Log Kejadian                                                       │
└────────────────────────────────────────────────────────────────────┘
```

### 10.2 Panel Patroli
- Status robot ditampilkan sebagai chip berwarna + teks (Bahasa Indonesia), mis. "Memeriksa P02", "Dijeda", "Terhalang", "Kehilangan jalur".
- Progres rute berupa deretan titik: **✓ selesai**, **● sedang**, **○ menunggu**, **⚠ tidak lengkap**; klik titik → detail tanaman.
- Aktivasi tombol:
  - **Mulai Patroli**: aktif bila robot di Home, online, tidak ada misi aktif.
  - **Jeda**: aktif bila misi berjalan. **Lanjut**: aktif bila `paused`.
  - **Kembali ke Home**: aktif bila misi aktif dan robot tidak di Home; minta konfirmasi.
- Tombol yang dinonaktifkan menampilkan alasan singkat (tooltip/teks kecil).
- Setelah perintah dikirim, tampilkan status "Menunggu robot…" sampai `ack` diterima; timeout 10 dtk → toast "Robot belum merespons".
- Catatan di UI dekat tombol Jeda: "Bukan tombol darurat — gunakan E-stop pada robot."

### 10.3 Kartu Tanaman
Isi per kartu (tepat sesuai §3):
- Judul: `plant.name` + kode kecil di kanan (mis. `P01`)
- `Kelembapan tanah: {soil_pct}%` (bulat)
- `Suhu sekitar: {temp_c}°C` (bulat)
- `Hama: Terdeteksi | Tidak terdeteksi | Belum diperiksa` (+ label bila ada)
- `Status: Normal | Perlu perhatian | Belum diperiksa | Data lama` sebagai badge berwarna
- Baris kecil: alasan (`reasons`), catatan "Pemeriksaan tidak lengkap" bila ada, dan "Diperiksa {waktu relatif}"
- Kartu tanaman yang sedang diperiksa diberi highlight/ikon "sedang diperiksa".
- Klik kartu → `/tanaman/:code`
- Urutan: "Perlu perhatian" di atas, sisanya urut rute.

### 10.4 Perilaku Umum UI
- Data belum ada: skeleton/"Menunggu data dari robot…", bukan angka 0. Nilai `null` tampil `—`.
- Kartu pompa menampilkan alasan bila kontrol dinonaktifkan ("Robot tidak sedang memeriksa tanaman").
- Saat hama terdeteksi: badge merah berkedip halus, kartu tanaman terkait berubah, dan (bila izin diberikan) notifikasi browser.
- Semua aksi menampilkan toast sukses/gagal berbahasa Indonesia.
- Halaman Pengaturan → bagian **Rute**: daftar tanaman dengan toggle "Ikut patroli" dan tombol naik/turun; peringatan "Jumlah tanaman di rute harus sama dengan jumlah penanda di jalur."
- Aksesibilitas: kontras cukup; status tidak hanya dibedakan warna (sertakan teks/ikon); target sentuh ≥ 44 px.

---

## 11. Spesifikasi Firmware

### 11.1 ESP32 Pusat Pengendali (`firmware/main-controller/`)
- Framework Arduino, kompatibel **Arduino IDE 2.x** (dan bisa dibuka di VS Code). Library: `WiFi`, `HTTPClient`, `ArduinoJson`, `DHT sensor library` (Adafruit) + `Adafruit Unified Sensor`.
- File: `main-controller.ino`, `config.h`, `navigation.h/.cpp`, `drive.h/.cpp`, `obstacle.h/.cpp`, `sensors.h/.cpp`, `actuators.h/.cpp`, `network.h/.cpp`.
- `config.h` (semua dengan nilai awal dan komentar):
  - Jaringan: `WIFI_SSID`, `WIFI_PASS`, `SERVER_URL` (mis. `http://192.168.1.10:3000`), `DEVICE_KEY`, `DEVICE_ID` (`woodguard-01`), `TELEMETRY_INTERVAL_MS` (2000).
  - Pin (§5.1), `RELAY_ACTIVE_LOW`, `LINE_ACTIVE_HIGH`.
  - Navigasi: `NAV_BASE_DUTY` (40), `NAV_MAX_DUTY` (60), `NAV_KP` (20), `NAV_KI` (0), `NAV_KD` (60), `STATION_BAR_MIN_SENSORS` (4), `STATION_BAR_MIN_MS` (40), `STATION_ALIGN_MS` (150), `TURN_DUTY` (45), `TURN_TIMEOUT_MS` (4000), `LINE_LOST_MS` (1500).
  - Keselamatan: `OBSTACLE_CM` (15), `OBSTACLE_HOLD_MS` (500), `BLOCKED_RESUME_MS` (2000), `PUMP_HARD_MAX_MS` (60000), `NETWORK_LOSS_PAUSE_MS` (30000), `NETWORK_LOSS_RETURN_MS` (300000), `INSPECT_FW_MAX_DWELL_MS` (120000), `MOTOR_PWM_FREQ` (1000).
- **Dua tugas FreeRTOS (wajib):**
  - **Core 1 — kontrol (loop ≥ 100 Hz):** baca sensor jalur → navigasi/PID → motor; sensor rintangan; interlock pompa; pola buzzer; state machine navigasi. **Tidak boleh ada panggilan blocking.**
  - **Core 0 — jaringan:** baca DHT11/soil tiap 2 dtk, `POST /api/telemetry` (timeout 4 dtk), parse `commands`, reconnect Wi-Fi. Status bersama (`hold`, perintah misi, pompa/buzzer, `nav_state`) dilindungi mutex.
  - Alasannya: HTTP yang menggantung tidak boleh membekukan kendali motor.
- **Sensor:** DHT11 dibaca tiap 2 dtk (jangan lebih cepat dari 1 Hz); gagal baca → kirim `null`. Soil: rata-rata 10 sampel (jeda 5 ms) → `soil_raw`.
- **Navigasi line follower:**
  - Lima sensor diberi bobot posisi `[-2, -1, 0, +1, +2]`. `error` = rata-rata berbobot sensor yang melihat garis. PID: `steer = KP·error + KI·∫error + KD·Δerror`; `kiri = base + steer`, `kanan = base − steer`, dibatasi `NAV_MAX_DUTY`, tidak negatif saat mengikuti garis.
  - **Deteksi penanda:** ≥ `STATION_BAR_MIN_SENSORS` sensor melihat garis selama ≥ `STATION_BAR_MIN_MS` — dihitung pada **tepi naik** (dari "bukan bar" ke "bar"), sehingga robot yang baru meninggalkan atau sedang berada di atas bar tidak memicu ulang.
  - **Arah pergi (`following`):** tiap bar → `station_index++`, maju `STATION_ALIGN_MS` pelan, berhenti, `nav_state = at_station`. Robot **menahan diri selama `hold = true`** (batas `INSPECT_FW_MAX_DWELL_MS`). Bila `hold = false` dan bukan tanaman terakhir → lanjut `following`.
  - **Tanaman terakhir** (`station_index == N`, N = panjang `route`): setelah `hold = false` → `turning` (putar di tempat sampai garis hilang lalu tengah menangkap garis lagi, batas `TURN_TIMEOUT_MS`; gagal → `error`) → `returning`.
  - **Arah pulang (`returning`):** tiap bar → `station_index--` **tanpa berhenti**; saat `station_index == 0` → maju `STATION_ALIGN_MS`, berhenti, `turning` (menghadap kembali ke arah tanaman pertama) → `idle_home`, `mission_id = null`.
  - **Aksi misi:** `start` (hanya dari `idle_home`, simpan `route`, mulai `following`), `pause` (motor berhenti, `paused`), `resume`, `return_home` (`turning` di tempat lalu `returning`). Aksi diterapkan sekali per `seq`, lalu `ack_seq = seq`.
- **Keselamatan navigasi:**
  - **Kehilangan jalur:** tidak ada sensor melihat garis > `LINE_LOST_MS` (di luar proses `turning`) → motor berhenti, `lost_line`; tetap berhenti sampai ada perintah baru (`return_home`/`resume` mencoba lagi bila garis ditemukan) atau di-reset.
  - **Rintangan (P1):** jarak < `OBSTACLE_CM` selama ≥ `OBSTACLE_HOLD_MS` → berhenti, `blocked`; lanjut otomatis bila bebas ≥ `BLOCKED_RESUME_MS`. Pengukuran mengabaikan pembacaan `0`/timeout HC-SR04 yang tidak valid.
  - **Jaringan putus:** tanpa respons sukses > `NETWORK_LOSS_PAUSE_MS` (30 dtk) → jeda otomatis (`paused`), pompa OFF, buzzer OFF; lanjut otomatis saat jaringan pulih (kecuali sudah ada perintah `pause` dari web). Bila putus > `NETWORK_LOSS_RETURN_MS` (5 menit) → `return_home`.
  - **Boot:** motor tidak aktif sampai `nav_state = idle_home` dan Wi-Fi/server pernah terhubung sekali (atau mode uji lokal lewat Serial). Firmware **mengasumsikan berada di Home** saat boot.
- **Pompa/Relay:** ikuti `commands.pump`, **kecuali**: motor bergerak → paksa OFF; melewati `PUMP_HARD_MAX_MS` → OFF; tidak ada respons sukses > 30 dtk → OFF; `nav_state` bukan `at_station` → OFF.
- **Buzzer:** pola bip (200 ms on / 200 ms off) selama `commands.buzzer == true`, memakai `millis()`; tidak ada respons sukses > 30 dtk → OFF.
- **Tuning (P1):** perintah Serial `TEST:LINE` (cetak status 5 sensor), `SET:KP=..`, `SET:KD=..`, `SET:SPEED=..` (sementara, tidak disimpan) agar bisa di-tuning tanpa flash ulang.
- Log Serial (115200): `nav_state`, `station_index`, status sensor jalur, `hold`, kode HTTP, perintah diterima.

### 11.2 ESP32-CAM (`firmware/cam/`)
- Berdasarkan `CameraWebServer` (pin map AI-Thinker), hanya endpoint `/stream` (81) dan `/capture` (80); UI bawaan boleh dihapus.
- `config.h`: Wi-Fi, resolusi, kualitas. Reconnect otomatis. **IP statis** (atau reservasi DHCP) dijelaskan di `docs/wiring.md`.

### 11.3 Dokumentasi
- `docs/wiring.md`: tabel/diagram wiring lengkap (sensor, relay-pompa, driver motor, sensor jalur, HC-SR04), distribusi catu daya (§5.2), E-stop, langkah flash firmware, cara membuat bot Telegram + mengambil `chat_id`.
- `docs/track-and-tuning.md`: spesifikasi jalur & penanda (§5.4), prosedur kalibrasi sensor IR, tuning PID langkah demi langkah (mulai `KD = 0`, naikkan `KP` sampai berosilasi lalu turunkan, tambahkan `KD`), kalibrasi `STATION_ALIGN_MS`, dan **checklist keselamatan uji pertama** (roda diangkat, pompa tanpa air, jalur bebas rintangan, satu orang memegang E-stop).

---

## 12. Detector & Simulator

### 12.1 Detector (`detector/`, Python 3.10+, FastAPI)
- `POST /detect` (multipart, field `file` = JPEG) →
```json
{
  "detected": true,
  "label": "hama",
  "confidence": 0.82,
  "boxes": [{ "label": "hama", "confidence": 0.82, "x": 120, "y": 80, "w": 60, "h": 45 }],
  "annotated_jpeg_b64": "<base64>",
  "mode": "mock"
}
```
- `GET /health` (menyertakan `mode`). Konfigurasi `.env`: `DETECTOR_MODE=mock|yolo` (**default `mock`**), `MODEL_PATH=models/pest.pt`, `CONF_THRESHOLD=0.5`, `PEST_LABELS=hama`, `PORT=8001`.
- **Mode `mock` (default MVP):** hasil ditentukan flag internal yang diubah lewat `POST /mock {"detected": bool}` (diteruskan dari `POST /api/detections/mock` / tombol Mode Demo). Saat `true` kembalikan satu box dummy di tengah frame dengan label pertama dari `PEST_LABELS`. Gambar dari ESP32-CAM tetap diambil dan dianotasi.
- **Mode `yolo`:** memakai `ultralytics` (YOLOv8) dengan bobot buatan pengguna di `MODEL_PATH`. `detected = true` bila ada box berlabel di `PEST_LABELS` (atau kelas apa pun bila kosong) dengan confidence ≥ threshold. Cocok untuk satu kelas umum "hama" maupun objek spesifik seperti "burung".
- Bila `MODEL_PATH` tidak ada saat mode `yolo`, otomatis turun ke `mock` dengan peringatan jelas di log dan `/health`.
- README detector menjelaskan cara menaruh model dan mengatur `PEST_LABELS`.

### 12.2 Simulator & Alat Uji (`tools/`)
**`tools/simulator/`** (Node.js atau Python — pilih satu): CLI yang meniru **firmware robot otomatis** secara utuh dengan `POST /api/telemetry` tiap 2 detik + `X-Device-Key`:
- State machine sama seperti §7.6/§11.1: `idle_home` → (perintah `start`) → `following` → `at_station` (**menahan selama `hold = true`**) → `following` … → tanaman terakhir → `turning` → `returning` → `turning` di Home → `idle_home`.
- Durasi tiap segmen dapat dipercepat (`--speed 5` = 5× lebih cepat), default perjalanan antar penanda ~8 dtk.
- Data tanaman saat `at_station`: P01 (soil ≈ 42%, suhu ≈ 28), P02 (soil ≈ 21%, suhu ≈ 30), P03 (acak wajar), sisanya acak. Saat bergerak, `soil_raw` dibuat seperti probe di udara (terbaca **kering**) sehingga backend wajib mengabaikannya.
- Menghitung `soil_raw` dari `soil_pct` memakai kalibrasi default; menerapkan `commands.pump` (pompa menaikkan soil bertahap; interlock: pompa OFF bila `nav_state` bukan `at_station`) dan `commands.buzzer`.
- Menghormati `commands.mission` (`seq`/`ack_seq` idempoten: `start`, `pause`, `resume`, `return_home`).
- Fault injection: `--inject blocked|lost_line|network_loss|slow_hold` (aktif pada waktu/tanaman tertentu via `--inject-at P02`), agar skenario keselamatan dan batas waktu bisa diuji.
- Argumen: `--url`, `--key`, `--interval`, `--speed`, `--noise`, `--inject`, `--inject-at`.

**`tools/fake-cam/`**: server kecil yang menyajikan `/capture` (port 80/konfigurasi) dan `/stream` (port 81/konfigurasi) dari gambar statis/loop, agar proxy kamera dan alur deteksi bisa diuji tanpa ESP32-CAM.

**Mock Telegram:** `NOTIFY_DRY_RUN=true`, atau server mock di `tools/fake-telegram/` (menerima `sendMessage`/`sendPhoto` dan mencetaknya ke konsol) dengan `TELEGRAM_API_BASE` diarahkan ke sana.

---

## 13. Tech Stack & Struktur Repo

| Bagian | Teknologi |
|--------|-----------|
| Backend | Node.js 20+, **NestJS (TypeScript strict)**, TypeORM, SQLite (`better-sqlite3`), SSE bawaan Nest (`@Sse`), `class-validator`, `@nestjs/schedule` |
| Web | React 18, Vite, TypeScript, Tailwind CSS, Recharts, React Router |
| Detector | Python 3.10+, FastAPI, Uvicorn, ultralytics (opsional, hanya mode `yolo`), Pillow |
| Firmware | Arduino framework (ESP32), ArduinoJson, Adafruit DHT, FreeRTOS (bawaan ESP32) |
| Notifikasi | Telegram Bot API (HTTPS, tanpa SDK tambahan) |
| Test | Jest (backend), Vitest (web), pytest (detector) |

```
woodguard/
├── README.md
├── docs/
│   ├── wiring.md
│   └── track-and-tuning.md
├── backend/
│   ├── src/
│   │   ├── main.ts, app.module.ts
│   │   ├── telemetry/      (controller, service, dto, device-key.guard)
│   │   ├── robot/          (robot-state.service.ts — nav_state, posisi, Tanaman Aktif)
│   │   ├── mission/        (mission.service.ts, mission.controller.ts, scheduler.service.ts,
│   │   │                    inspection.service.ts — §7.6, §7.7)
│   │   ├── plants/         (controller, service, entities, seed, route)
│   │   ├── status/         (status.service.ts — aturan §7.1, §7.2)
│   │   ├── detection/      (detection.service.ts — loop & debouncing §7.4)
│   │   ├── camera/         (camera.controller.ts — proxy MJPEG & snapshot)
│   │   ├── pump/           (pump.service.ts — §7.3)
│   │   ├── notifications/  (notifications.service.ts, channels/telegram.channel.ts, queue) — §7.8
│   │   ├── events/         (sse.controller.ts, events.service.ts)
│   │   ├── settings/
│   │   └── common/
│   ├── test/
│   ├── data/               (SQLite & foto; masuk .gitignore)
│   ├── .env.example        (PORT, DEVICE_KEY, DETECTOR_URL, DB_PATH, SEED_PLANTS,
│   │                        TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_API_BASE, NOTIFY_DRY_RUN)
│   └── package.json
├── web/
│   ├── src/ (pages/, components/, hooks/useSse.ts, api/, lib/format.ts)
│   ├── .env.example        (VITE_API_URL)
│   └── package.json
├── detector/
│   ├── app/main.py, requirements.txt, .env.example, models/.gitkeep
│   └── tests/
├── firmware/
│   ├── main-controller/    (main-controller.ino, config.h, navigation.*, drive.*, obstacle.*, sensors.*, actuators.*, network.*)
│   └── cam/                (cam.ino, config.h, camera_pins.h)
└── tools/
    ├── simulator/
    ├── fake-cam/
    └── fake-telegram/
```

`README.md` root wajib berisi: prasyarat, langkah install & run tiap service di PowerShell, urutan demo tanpa hardware (backend → detector → fake-cam → web → simulator → tekan "Mulai Patroli"), cara mengganti ke hardware asli, cara membuat bot Telegram, troubleshooting, dan bagian **Asumsi**.

---

## 14. Non-Functional Requirements

| Aspek | Target |
|-------|--------|
| Latensi | Telemetry → tampil di web ≤ 3 dtk; hama terdeteksi → badge/buzzer ≤ 4 dtk; perintah web → diterapkan robot ≤ 4 dtk; notifikasi Telegram ≤ 10 dtk (bila internet tersedia) |
| Respons navigasi | Loop kontrol ≥ 100 Hz, tidak terpengaruh kondisi jaringan; berhenti karena rintangan ≤ 300 ms setelah ambang terpenuhi |
| Kamera | Stream ≥ 5 fps di LAN; minimal 3 klien browser bersamaan |
| Ketahanan | Backend tetap hidup saat detector/kamera/internet mati; Wi-Fi & koneksi otomatis reconnect; state misi bertahan saat backend restart (dibaca ulang dari SQLite dan disinkronkan dengan laporan robot) |
| Keselamatan | Motor berhenti bila jalur hilang/rintangan/jeda; pompa OFF bila robot bergerak atau koneksi putus; semua batas durasi ditegakkan di firmware, bukan hanya backend; E-stop fisik wajib pada robot nyata |
| Keamanan | `X-Device-Key` untuk perangkat; CORS dibatasi origin web; validasi input; rahasia hanya di `.env`; token Telegram tidak pernah muncul di log/API |
| Penyimpanan | Retensi bacaan default 30 hari; foto deteksi maks. 1 per 10 dtk selama aktif |
| Kompatibilitas | Chrome/Edge/Firefox terbaru, Chrome Android, Safari iOS |
| Waktu | Timestamp diberi **server** (perangkat tidak butuh NTP); jadwal patroli memakai WIB |
| Kualitas kode | TypeScript strict, ESLint + Prettier, tanpa `any` tak perlu |

**Unit test wajib:** konversi soil (§7.2), status tanaman (§7.1), pemetaan `station_index` → `plant_code` dan validitas bacaan (§7.6), siklus hidup misi & idempotensi `seq/ack` (§7.6), syarat selesai pemeriksaan & batas waktu hold (§7.7), debouncing deteksi (§7.4), histeresis/cooldown/interlock pompa (§7.3), jadwal patroli & jam aktif, anti-spam notifikasi (§7.8), guard `X-Device-Key`.

---

## 15. Milestone (urutan pengerjaan untuk agent)

| # | Milestone | Hasil yang bisa diverifikasi |
|---|-----------|------------------------------|
| M1 | Backend inti: telemetry, plants (seed P01–P03), rute, robot state, plant_state, status, settings, SQLite, SSE + unit test | `POST /api/telemetry` manual menghasilkan state benar; bacaan tidak valid diabaikan |
| M2 | **Mission engine**: siklus misi, perintah `seq/ack`, inspection hold, jadwal + **simulator robot otomatis** | Simulator menyelesaikan patroli P01→P03→Home tanpa campur tangan; `GET /api/plants` benar |
| M3 | Web dashboard: kartu sensor, panel Patroli, kartu tanaman, grafik, log, SSE, Pengaturan (rute, jadwal) | Angka, progres rute, dan kartu berubah real-time; tombol Mulai/Jeda/Lanjut/Kembali bekerja |
| M4 | Kamera proxy + detector (mock default, yolo opsional) + state machine deteksi + buzzer command + panel kamera, badge hama, Mode Demo + **fake-cam** | Toggle mock → badge merah ≤ 4 dtk, buzzer command aktif |
| M5 | Logika & UI pompa (auto/manual, cooldown, interlock, hold saat menyiram) | AC-08, AC-09 lulus |
| M6 | Notifikasi Telegram (channel, antrean, anti-spam, log, pengaturan, tes) + **fake-telegram** | AC-10 s.d. AC-13 lulus |
| M7 | Firmware ESP32 pusat (sensor, relay, buzzer, driver motor, navigasi line follower, rintangan, 2 tugas FreeRTOS) & ESP32-CAM + `docs/` | Firmware ter-compile; uji fisik jalur 3 tanaman (AC-25) |
| M8 | Riwayat patroli/deteksi/notifikasi, detail tanaman, ekspor CSV, dark mode, README final, pembersihan | Semua acceptance criteria lulus |

---

## 16. Acceptance Criteria

| ID | Skenario | Hasil yang diharapkan |
|----|----------|----------------------|
| AC-01 | Jalankan backend + web + simulator | ≤ 3 dtk kartu suhu & kelembapan udara terisi; panel Patroli menampilkan "Di Home" |
| AC-02 | Tekan **Mulai Patroli** | Misi `running`; robot (simulator) menuju P01, panel menampilkan "Memeriksa P01 (1 dari 3)"; robot menahan diri selama `hold`; setelah pemeriksaan selesai lanjut ke P02, P03, lalu putar balik → Home; misi `completed`; progres di dashboard akurat sepanjang jalan |
| AC-03 | Robot bergerak antar penanda (soil terbaca kering di udara) | Kartu tanah `—`; `plant_state` tidak berubah; pompa tidak menyala; tidak ada notifikasi tanah kering |
| AC-04 | Robot memeriksa P01: soil 42%, suhu 28°C, tanpa hama (setelah settle) | Kartu **Tanaman 01**: Kelembapan tanah 42%, Suhu sekitar 28°C, Hama: Tidak terdeteksi, Status: **Normal** |
| AC-05 | Robot memeriksa P02 (soil 21%, suhu 30°C) dengan Mode Demo hama = ON | Kartu **Tanaman 02**: Kelembapan 21%, Suhu 30°C, Hama: Terdeteksi, Status: **Perlu perhatian**, alasan tampil |
| AC-06 | Mock hama ON | Badge **TERDETEKSI** ≤ 4 dtk; respons telemetry berikutnya `commands.buzzer = true`; indikator buzzer "Aktif" |
| AC-07 | Mock hama OFF | Setelah `buzzer_clear_after_s`, badge kembali hijau dan `commands.buzzer = false` |
| AC-08 | Mode Auto, robot memeriksa P02 dengan soil 21% dua bacaan valid berturut-turut | `commands.pump = true`; **robot tidak berangkat selama pompa menyala** (`hold` tetap true); pompa mati saat soil ≥ 45% atau `pump_max_run_s`; tidak menyala lagi selama cooldown |
| AC-09 | `POST /api/pump {on:true}` saat robot tidak di penanda; atau pompa menyala lalu robot dijeda/berangkat | Respons `409` dengan pesan jelas; pompa OFF seketika (simulator meniru interlock firmware) |
| AC-10 | Hama terdeteksi saat robot di P03 | Notifikasi `⚠️ Hama terdeteksi pada Tanaman P03` tercatat (terkirim ke fake-telegram / `dry-run`) |
| AC-11 | Soil P02 turun < 30% pada bacaan valid | Notifikasi `⚠️ Kelembapan tanah terlalu rendah pada Tanaman P02 (21%)`; kondisi sama dalam `notify_cooldown_s` **tidak** mengirim ulang |
| AC-12 | Patroli selesai | Notifikasi `✅ Patroli selesai: 3 tanaman diperiksa, … perlu perhatian (…)` |
| AC-13 | Token Telegram kosong / server Telegram mati | Dashboard & misi tetap normal; `/api/health` menunjukkan `not_configured` atau event `notification_failed` tercatat; tidak ada crash |
| AC-14 | Tekan **Jeda** saat robot berjalan, lalu **Lanjut** | Robot berhenti ≤ 4 dtk (`paused`) dan melanjutkan dari posisi yang sama; perintah dikirim ulang hingga `ack_seq` cocok; pengiriman ganda tidak menjalankan aksi dua kali |
| AC-15 | Tekan **Kembali ke Home** di tengah misi | Robot putar balik, melewati penanda tanpa berhenti, berhenti di Home; misi `returned` |
| AC-16 | Simulator `--inject blocked` | `nav_state = blocked`, panel "Terhalang", notifikasi setelah 10 dtk; melanjutkan otomatis saat rintangan hilang |
| AC-17 | Simulator `--inject lost_line` | Robot berhenti, panel "Kehilangan jalur", notifikasi terkirim; misi tidak ditandai selesai |
| AC-18 | Simulator `--inject slow_hold` (pemeriksaan macet) | Setelah `inspect_max_dwell_s` `hold` dilepas, pompa dimatikan, kartu tanaman menandai "Pemeriksaan tidak lengkap", misi lanjut |
| AC-19 | Atur `patrol_interval_min = 1` dan jam aktif mencakup waktu sekarang | Misi otomatis (pemicu `schedule`) dimulai saat robot di Home; di luar jam aktif tidak dimulai |
| AC-20 | Hentikan simulator saat misi berjalan > 15 detik, lalu jalankan lagi | **Robot Offline** + event; kartu tanaman tetap menampilkan hasil terakhir; saat kembali, backend menyinkronkan status robot dan misi tanpa duplikasi |
| AC-21 | Buka dashboard di 3 tab/perangkat | Kamera live tampil di semua tab; upstream ke kamera hanya 1 koneksi |
| AC-22 | Telemetry tanpa/salah `X-Device-Key`; matikan detector/kamera | `401` tanpa menyimpan data; **Kamera Offline** tampil tanpa crash dan alur sensor/misi tetap berjalan |
| AC-23 | Kalibrasi lewat Pengaturan ("Set KERING" / "Set BASAH") | `soil_raw_dry`/`soil_raw_wet` terbarui dan persentase berubah pada bacaan berikutnya |
| AC-24 | Firmware (uji perangkat): matikan Wi-Fi/backend saat robot berjalan | Robot berhenti dan `paused` ≤ 35 dtk, pompa & buzzer OFF; lanjut otomatis saat jaringan pulih |
| AC-25 | Firmware (uji fisik): jalur 3 tanaman | Robot menyelesaikan rute (Home → P01 → P02 → P03 → putar balik → Home) minimal **5 dari 5 percobaan** tanpa keluar jalur, berhenti di tiap penanda dengan probe tepat di tanaman |
| AC-26 | Firmware (uji fisik): halangi robot / angkat robot dari garis | Berhenti ≤ 300 ms (rintangan) / ≤ `LINE_LOST_MS` + 500 ms (kehilangan jalur); tidak ada gerakan liar |
| AC-27 | Jalankan seluruh test suite | Semua unit test lulus |
| AC-28 | Ikuti README dari nol di Windows | Sistem berjalan tanpa langkah tak terdokumentasi |

---

## 17. Asumsi & Pertanyaan Terbuka

**Keputusan yang sudah ditetapkan (dari pemilik produk):**
- Satu robot WOODGUARD, satu ESP32 pusat pengendali, satu ESP32-CAM; seluruh hasil tampil di satu web dashboard.
- DHT11 = suhu + kelembapan udara (info tambahan); soil capacitive = kelembapan tanah; motor DC menggerakkan robot.
- Robot memeriksa tanaman satu per satu dengan kode tanaman **P01, P02, …**.
- **Kontrol robot otomatis** (bukan RC/remote), sesuai masukan bahwa otomatis lebih baik.
- Pompa dipakai di MVP (penyiraman otomatis saat tanah di bawah batas).
- Model hama belum ditentukan → MVP memakai **mode mock/prototipe**; hasil hanya "terdeteksi / tidak terdeteksi"; jenis hama fleksibel (satu kategori "hama" atau objek tertentu seperti burung).
- Notifikasi diperlukan sejak awal (contoh: hama pada Tanaman P03, kelembapan tanah terlalu rendah).

**Asumsi default PRD (dapat diubah tanpa mengubah arsitektur backend/web):**
- **Metode navigasi = line follower dengan penanda (bar) di tiap tanaman**, karena paling murah, paling mudah dibangun dan diuji, serta membuat identitas tanaman (`plant_code`) pasti dari urutan penanda. Seluruh logika ini terisolasi di modul firmware `navigation`; backend hanya bergantung pada `nav_state`, `station_index`, `hold`, dan perintah misi. Bila metode diganti (mis. RFID di tiap tanaman, waypoint), hanya `navigation` dan `docs/track-and-tuning.md` yang berubah.
- Home = penanda indeks 0; robot dinyalakan di Home menghadap tanaman pertama; putar balik di tanaman terakhir (rute pergi-pulang).
- Jumlah penanda tanaman di jalur = jumlah tanaman di rute.
- Tanpa encoder; posisi berdasarkan penanda, bukan jarak.
- Channel notifikasi awal = **Telegram** (gratis, tanpa proses persetujuan); WhatsApp ditunda.
- Probe tanah menyentuh tanah saat robot berhenti; robot drive diferensial 2 motor.
- Kelas hama tunggal (`hama`) di mode mock; `PEST_LABELS` mengatur kelas bila memakai model nyata.
- Server (laptop) punya IP tetap di jaringan yang sama dan koneksi internet untuk Telegram.

**Pertanyaan terbuka (tidak menghambat pengerjaan backend/web/simulator):**
1. Apakah metode navigasi memang line follower? Jika rencananya lain (mis. RFID, sensor warna, atau jalur bebas), sebutkan agar modul navigasi dan dokumen jalur disesuaikan.
2. Berapa jumlah tanaman dan jarak antar tanaman pada demo/prototipe?
3. Apakah RC tetap diinginkan sebagai override manual/darurat, atau cukup E-stop fisik + tombol Jeda di web?
4. Bagaimana probe soil menyentuh tanah (probe tetap di depan robot, lengan/servo, atau dipasang manual)?
5. Kapan model hama sungguhan akan dipasang, dan apa objeknya (hama umum atau burung)?
6. Perlu notifikasi WhatsApp di fase berikutnya (butuh layanan API berbayar/persetujuan)?
