# Fruvi (web)
Versi web dari desain "Tugas Besar UI/UX". Demo: pembayaran, pelacakan, dan unggah dokumen disimulasikan.

- React + Vite, di-host di Vercel
- Supabase: Auth, Postgres (RLS), Edge Function `akun`
- Admin: `/fruviadmin`, PIN 6 digit

## Jalankan
    npm install
    npm run dev

## Atur PIN admin (Supabase > SQL Editor)
    select private.set_admin_pin('GANTI_6_ANGKA');

## Akun
Tidak ada akun bawaan. Buat akun lewat halaman Daftar (email) atau tombol Google.
