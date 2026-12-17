# Jarvis di laptop

## Cara membuka

Buka folder jarvis-preview di VS Code. Klik dua kali Buka-Jarvis.cmd di File Explorer atau jalankan `npm run preview` dari terminal setelah build tersedia. Buka http://127.0.0.1:4192/ dan biarkan terminal tetap hidup. Jika tampilan lama tersimpan, tekan Ctrl+Shift+R.

Untuk pengembangan langsung gunakan `npm run dev -- --port 4193` lalu buka http://127.0.0.1:4193/. Setelah mengubah kode, hentikan server produksi dengan Ctrl+C lalu jalankan `npm run build` dan `npm run preview`. Pada komputer baru, pasang Node.js 24 dan jalankan `npm ci` lebih dulu.

## Demonstrasi

- Klik JARVIS di kiri atas untuk navigasi. Guided demo membuka tur 33 detik. Klik Record tour untuk merekam komposisi tampilan aplikasi dan sampel audio. Klik Save video sebelum berpindah halaman. Perekam tidak membaca layar desktop.
- Klik ikon pengatur di kanan atas untuk mengubah delapan parameter visual. Restore defaults mengembalikan setelan awal.
- Listening menampilkan pratinjau. Pilih Audio source lalu Listen with microphone jika ingin memakai mikrofon. Suara diproses lokal. Pilih Idle untuk berhenti.
- Speaking memutar sampel sintetis atau berkas audio dari perangkat. Teks contoh hanya tersedia untuk suara bawaan. System health memisahkan FPS, resolusi dan mode aktual dari data layanan simulasi.
- Approval Queue menyimpan keputusan simulasi di tab yang sama. Pilih Undo atau Reset demo untuk memulihkan antrean.

## Kode utama

- src/components/plasma/shaders/continuum.ts mengatur radius, percabangan aliran, warna, pencahayaan dan respons audio.
- src/components/plasma/shaders/ionParticles.ts menggunakan lintasan energi yang sama dengan shader utama.
- src/components/plasma/PlasmaField.tsx mengatur ukuran, gerak, sinyal dan resolusi adaptif.
- src/components/plasma/useSignal.ts membaca amplitudo dan dua rentang frekuensi suara.
- src/components/ChiefConsole.tsx mengatur layar utama. src/app/review mengatur tur dan ekspor video.
- src/mocks, src/types dan schemas memisahkan data contoh dari tampilan.

Aplikasi ini adalah studi frontend lokal. Tidak ada layanan AI, API eksternal, perintah otomatis, kredensial asli, atau operasi keuangan. Catatan pengujian dan batas integrasi ada di HANDOVER.md.
