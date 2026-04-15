# Indonesia Luxe — Premium Tour & Travel Platform

[![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react&logoColor=black&style=for-the-badge)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white&style=for-the-badge)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-FFCA28?logo=firebase&logoColor=black&style=for-the-badge)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwind-css&logoColor=white&style=for-the-badge)](https://tailwindcss.com/)

**Indonesia Luxe** adalah platform e-commerce tour & travel premium yang dirancang untuk memberikan pengalaman eksplorasi Nusantara yang elegan dan tak terlupakan. Aplikasi ini berfokus pada estetika **Glassmorphism**, antarmuka pengguna yang hidup dengan **micro-animations**, serta alur bisnis yang lengkap untuk Wisatawan, Vendor, dan Admin.

---

## 🚀 Core Stack

Aplikasi ini dibangun menggunakan teknologi modern untuk performa dan skalabilitas tinggi:

- **Frontend**: React 18 dengan TypeScript.
- **Styling**: Vanilla CSS & Tailwind CSS (v4) untuk desain premium & glassmorphism.
- **State Management**: React Context API & Hooks.
- **Backend-as-a-Service**: Firebase (Authentication & Firestore).
- **Animations**: Motion (Framer Motion) untuk transisi yang smooth.
- **Tools**: Vite sebagai build tool super cepat.

---

## 👥 Roles & Feature Set

Platform ini memiliki 3 role utama dengan fitur yang saling terintegrasi:

### 1. 🧭 Wisatawan (Traveler)
Role untuk pengguna yang ingin mengeksplorasi destinasi wisata di Indonesia.
- **Exploration**: Menjelajahi paket tour berdasarkan kategori (Open Trip, Private, dll).
- **Premium UI**: Slideshow destinasi populer dan kartu promo dengan efek glassmorphism.
- **Booking Flow**: Pemesanan paket dengan detail manifest yang lengkap.
- **Secure Payment**: Sistem transfer bank dengan fitur upload bukti pembayaran.
- **Reviews**: Memberikan rating dan ulasan untuk pengalaman yang telah dilakukan.

### 2. 🏨 Vendor (Tour Provider)
Role untuk penyedia jasa tour yang mengelola inventaris dan operasional.
- **Tour Management**: Membuat dan mengelola paket tour khusus (menunggu approval admin).
- **Logistics Monitoring**: Dashboard khusus pantauan logistik H-4 (keberangkatan segera) dan keberangkatan Hari Ini.
- **Finances**: Wallet management untuk melihat saldo, earnings, dan penarikan dana.
- **Marketing**: Pengaturan promo khusus untuk meningkatkan daya tarik paket.

### 3. 👑 Admin (Superadmin)
Role pusat untuk verifikasi dan pemantauan sistem secara keseluruhan.
- **Approval System**: Meninjau dan menyetujui paket baru yang didaftarkan oleh vendor.
- **Dashboard Global**: Gambaran umum total transaksi, pendapatan platform, dan jumlah user.
- **Manifest View**: Akses penuh ke detail logistik keberangkatan harian.

---

## 🛠️ Installation & Setup

Pastikan Anda sudah menginstall [Node.js](https://nodejs.org/) di mesin Anda.

1. **Clone Repository**
   ```bash
   git clone https://github.com/gariiriana/Luxe-Indonesia.git
   ```

2. **Install Dependencies**
   ```bash
   npm install
   # atau
   pnpm install
   ```

3. **Firebase Configuration**
   Pastikan konfigurasi Firebase sudah benar di `src/app/lib/firebase.ts`.

4. **Run Development Server**
   ```bash
   npm run dev
   ```

---

## 🎨 UI/UX Philosophy

Desain **Indonesia Luxe** menganut prinsip kemewahan visual:
- **Glassmorphism**: Penggunaan latar belakang blur transparan pada komponen dashboard.
- **Gold Accents**: Warna Amber-500 (`#b8860b`) sebagai identitas brand premium.
- **Micro-animations**: Feedback halus pada setiap hover dan klik untuk kesan interaktif yang "mahal".

---

Developed with ❤️ for Extraordinary Indonesia.