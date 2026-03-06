export default function register(bot) {
  bot.command("start", async (ctx) => {
    const msg =
      "Halo! Saya Token Checker.\n\n" +
      "Saya bisa cek info token crypto dari CoinGecko berdasarkan simbol atau contract address.\n\n" +
      "Contoh:\n" +
      "/check BTC\n" +
      "/check UNI ethereum\n" +
      "/check 0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48 ethereum\n\n" +
      "Ketik /help untuk panduan lengkap.";

    await ctx.reply(msg);
  });
}
