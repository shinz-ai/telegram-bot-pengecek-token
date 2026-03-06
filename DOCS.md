Token Checker Bot

Apa ini
Bot Telegram untuk mengecek informasi token crypto menggunakan CoinGecko.

Cara pakai
1) /start
Menampilkan sambutan, ringkasan, dan contoh.

2) /help
Instruksi lengkap penggunaan.

3) /check
Format
/check <query> [chain]

Query
1) Alamat kontrak EVM
Harus format 0x + 40 karakter hex.
Contoh
/check 0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48 ethereum

2) Simbol
Contoh
/check BTC
/check UNI ethereum

Chain yang didukung
ethereum, bsc, polygon, arbitrum, optimism

Cara memilih chain
1) Sertakan di command, misalnya: /check UNI polygon
2) Atau kirim /check UNI saja, bot akan menampilkan tombol pilihan chain.

Catatan data
Data token dan market data bergantung pada ketersediaan dan perubahan dari CoinGecko. Kadang suatu token tidak punya market cap, volume, atau data 24h.

Environment variables
1) TELEGRAM_BOT_TOKEN (wajib)
Token bot Telegram dari BotFather.

Menjalankan bot
1) Install dependency
npm install

2) Set env
Salin .env.sample ke .env lalu isi TELEGRAM_BOT_TOKEN.

3) Run
npm run dev
atau
npm start
