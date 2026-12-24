# Temp Mail Multi Akun

## Menjalankan
1. Pasang Node.js 18 atau lebih baru.
2. Jalankan `npm start` di folder ini (tidak perlu `npm install`).
3. Buka http://localhost:3000

## API key MailSlurp
- Key sudah tertanam di `lib/mailslurp.js`, jadi **repository GitHub harus Private**.
- Untuk ganti key, atur `MAILSLURP_API_KEY` di Vercel (Settings, Environment Variables) atau di file `.env`.
- Jangan tulis key di dalam folder `public`.
- Siapa pun yang bisa membuka web ini bisa membuat inbox memakai kuotamu.

## Struktur
- `lib/mailslurp.js` : proxy MailSlurp (dipakai server.js dan `api/mailslurp.js`)
- `public/js/mailslurp.js` : penyedia MailSlurp
- `server.js` : server file statis
- `public/index.html` : halaman
- `public/css/style.css` : tampilan
- `public/js/config.js` : konstanta dan state
- `public/js/storage.js` : muat akun tersimpan
- `public/js/api.js` : komunikasi ke mail.tm
- `public/js/ui.js` : komponen tampilan
- `public/js/app.js` : aksi dan alur aplikasi

## Catatan
- Butuh internet. Email dari https://www.mailslurp.com (utama), cadangan https://www.guerrillamail.com dan https://mail.tm (ikuti ketentuan layanannya).
- Password akun tersimpan di localStorage browser dan file ekspor tanpa enkripsi.
- Jangan dipakai untuk akun penting.

## Upload ke GitHub
Buat repository kosong **Private** di https://github.com/new (tanpa README), lalu jalankan di folder ini:

```bash
git init
git add .
git commit -m "Temp mail multi akun"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

Tanpa terminal: di halaman repo, pilih "uploading an existing file", lalu seret semua isi folder ini (bukan zip-nya). Pastikan folder `public` ikut terunggah.

## Deploy ke Vercel
1. Masuk ke https://vercel.com dengan akun GitHub.
2. Pilih Add New, lalu Project.
3. Pilih Import pada repo ini.
4. Biarkan pengaturan default (sudah diatur di `vercel.json`), lalu klik Deploy.

Setiap push ke branch `main` akan otomatis di-deploy ulang.
