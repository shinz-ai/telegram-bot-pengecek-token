export default function register(bot) {
  bot.command("help", async (ctx) => {
    const msg =
      "Cara pakai /check\n\n" +
      "Format:\n" +
      "/check <query> [chain]\n\n" +
      "Query bisa:\n" +
      "1) Alamat kontrak EVM: 0x + 40 hex\n" +
      "   Contoh: /check 0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48 ethereum\n" +
      "2) Simbol token/coin: BTC, ETH, UNI\n" +
      "   Contoh: /check UNI polygon\n\n" +
      "Chain yang didukung:\n" +
      "ethereum, bsc, polygon, arbitrum, optimism\n\n" +
      "Cara memilih chain:\n" +
      "1) Sertakan di command: /check UNI ethereum\n" +
      "2) Atau kirim tanpa chain: /check UNI, lalu pilih dari tombol\n\n" +
      "Catatan:\n" +
      "Data dan kelengkapan field (price/market cap/volume) bergantung ketersediaan dari CoinGecko. Jika kosong, bot akan tampilkan N/A.";

    await ctx.reply(msg);
  });
}
