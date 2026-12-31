# Bola salju 2027

Web ucapan Natal dan Tahun Baru: goyangkan bola salju, bantu rubah kurir mengantar tiga surat, lalu baca surat terakhir yang ternyata untukmu.

## Menjalankan

```bash
npm install
npm run dev     # balasan ikut jalan jika .env.local berisi token dan chat ID
npm test
npm run build
```

Isi surat ada di `src/content/messages.ts`. Satu baris berarti satu surat. Teks tugas dan ucapan warga ada di `src/ui/overlay.ts`.

## Deploy ke Vercel

```bash
npx vercel login
npx vercel          # buat proyek; terima pengaturan Vite yang terdeteksi
```

### Balasan ke Telegram

1. Di Telegram, buka **@BotFather**, kirim `/newbot`, ikuti langkahnya, lalu salin token.
2. Buka bot barumu dan kirim satu pesan apa saja. Tanpa ini bot tidak boleh menghubungimu.
3. Buka `https://api.telegram.org/bot<TOKEN>/getUpdates` di browser. Angka di `"chat":{"id":...}` adalah chat ID.
4. Simpan keduanya di Vercel. Perintah ini akan meminta nilainya:

```bash
npx vercel env add TELEGRAM_BOT_TOKEN production
npx vercel env add TELEGRAM_CHAT_ID production
npx vercel --prod
```

Jangan menaruh token di dalam kode. Jika token bocor, buat ulang lewat `/revoke` di BotFather.
