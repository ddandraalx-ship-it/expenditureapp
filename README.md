# Catatan Uang

Wallet (`/`), chat transaksi (`/chat`), dashboard budget (`/dashboard`).

Di chat, transaksi antar-wallet dapat dicatat dengan kalimat seperti `tf uang dari blu ke spay 50rb, biaya admin 1rb`. Periksa lalu konfirmasi ringkasannya: saldo Blu berkurang Rp51.000 dan ShopeePay bertambah Rp50.000. Transfer hanya memperbarui catatan saldo di aplikasi, bukan mengirim uang sungguhan, dan tidak dihitung sebagai pengeluaran budget.

## 1. Siapkan lokal (Node 20+)
    npm install
    Copy-Item .env.example .env
    Copy-Item .env.example .env.local   # isi NEXT_PUBLIC_FIREBASE_* dari Firebase
    npm run dev

Login Google dan email/password serta data cloud memakai Firebase. Firestore menyimpan cache lokal setelah login online dan menyinkronkan perubahan saat koneksi pulih. Halaman yang akan digunakan offline perlu dibuka setidaknya sekali saat online.

Aturan keamanan Firestore ada di `firestore.rules`; publikasikan aturan itu ke proyek Firebase sebelum memakai database. Database SQLite lama tidak dihapus, tetapi datanya belum otomatis diimpor ke akun Firebase.

## 2. Push ke GitHub (akun ddandraalx@gmail.com)
Buat repo **private** kosong `expenditure-tracker` di github.com/new.

    git init
    git config user.email "ddandraalx@gmail.com"
    git add .
    git status        # pastikan .env TIDAK ikut
    git commit -m "Expenditure tracker"
    git branch -M main
    git remote add origin https://github.com/USERNAME/expenditure-tracker.git
    git push -u origin main

Sudah pernah push? Cukup `git add . && git commit -m "Fase 3" && git push`.

## 3. Deploy Vercel
Untuk memakai aplikasi dari HP dan laptop lewat internet, deploy aplikasi Next.js ke hosting HTTPS, lalu tambahkan domain hosting ke Authentication > Settings > Authorized domains. Isi variabel `NEXT_PUBLIC_FIREBASE_*` dan `GEMINI_API_KEY` di pengaturan hosting.

## 4. Buka di HP dan laptop
Untuk uji lokal, hubungkan kedua perangkat ke Wi-Fi yang sama dan buka alamat Network dari terminal laptop; laptop dan server harus tetap aktif. Untuk penggunaan offline di HP, buka aplikasi melalui HTTPS dan login online setidaknya sekali terlebih dahulu.
