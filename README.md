Token Checker Bot

Bot Telegram untuk mengecek informasi token crypto (metadata + market data) menggunakan CoinGecko.

Fitur
1) /start: sambutan dan contoh
2) /help: panduan lengkap penggunaan /check
3) /check <query> [chain]: cek token berdasarkan simbol (BTC/ETH/UNI) atau contract address EVM (0x...)
4) Pemilihan chain via inline keyboard jika chain tidak disertakan
5) Rate limit ringan per user untuk mencegah spam

Arsitektur singkat
1) src/index.js: boot, validasi env, start polling
2) src/bot.js: wiring grammY, loader command, global error handler
3) src/commands/*: command handlers
4) src/services/tokenInfo.js: semua logic panggilan CoinGecko + mapping
5) src/lib/http.js: HTTP client dengan timeout
6) src/lib/logger.js: logger aman untuk produksi

Setup
1) Install
npm install

2) Buat .env dari .env.sample
TELEGRAM_BOT_TOKEN=isi_token_bot_telegram

3) Jalankan
npm run dev

Atau produksi
npm start

Commands
1) /start
Contoh: /start

2) /help
Contoh: /help

3) /check
Format: /check <query> [chain]
Contoh:
/check UNI ethereum
/check 0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48 ethereum
/check BTC

Catatan
1) Data bergantung pada ketersediaan dan perubahan data dari CoinGecko.
2) Jika chain tidak diisi, bot akan meminta pilihan chain.

Troubleshooting
1) Bot tidak jalan dan keluar dengan pesan TELEGRAM_BOT_TOKEN is required
Pastikan TELEGRAM_BOT_TOKEN sudah diset di environment.
2) Hasil token tidak ditemukan
Coba chain lain atau pastikan contract address benar.
