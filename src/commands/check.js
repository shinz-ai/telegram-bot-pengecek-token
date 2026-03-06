import { InlineKeyboard } from "grammy";
import { logger, safeErr } from "../lib/logger.js";
import { rateLimit } from "../lib/rateLimit.js";
import {
  supportedChains,
  normalizeChain,
  getTokenInfo,
  formatTokenMessage,
  splitTelegramMessage,
} from "../services/tokenInfo.js";

const CONTRACT_RE = /^0x[a-fA-F0-9]{40}$/;
const SYMBOL_RE = /^[A-Za-z0-9._-]+$/;

function parseArgs(text) {
  const raw = String(text || "").trim();
  const parts = raw.split(/\s+/g).filter(Boolean);
  return parts;
}

function sanitizeSymbol(s) {
  const t = String(s || "").trim();
  const up = t.toUpperCase();
  const clipped = up.slice(0, 15);
  if (!SYMBOL_RE.test(clipped)) return "";
  return clipped;
}

function buildChainKeyboard(prefix) {
  const kb = new InlineKeyboard();
  const chains = supportedChains();

  for (let i = 0; i < chains.length; i += 2) {
    const a = chains[i];
    const b = chains[i + 1];
    kb.text(a, `${prefix}${a}`);
    if (b) kb.text(b, `${prefix}${b}`);
    kb.row();
  }

  kb.text("Batal", `${prefix}cancel`);
  return kb;
}

async function sendPossiblyLong(ctx, text) {
  const parts = splitTelegramMessage(text);
  if (parts.length > 1) logger.warn("telegram.message.split", { parts: parts.length });
  for (const p of parts) {
    await ctx.reply(p, { disable_web_page_preview: true });
  }
}

export default function register(bot) {
  bot.command("check", async (ctx) => {
    const lim = rateLimit({ key: `check:${ctx.from?.id || "0"}`, windowMs: 4000, max: 1 });
    if (!lim.ok) {
      const s = Math.ceil(lim.retryAfterMs / 1000);
      return ctx.reply(`Terlalu cepat. Coba lagi dalam ${s} detik.`);
    }

    const parts = parseArgs(ctx.message?.text);
    // parts[0] = /check
    const queryRaw = parts[1];
    const chainRaw = parts[2];

    if (!queryRaw) {
      return ctx.reply(
        "Format: /check <query> [chain]\n\n" +
          "Contoh:\n" +
          "/check BTC\n" +
          "/check UNI ethereum\n" +
          "/check 0xA0b86991c6218b36c1d19d4a2e9eb0ce3606eb48 ethereum"
      );
    }

    const isContract = CONTRACT_RE.test(queryRaw);
    const query = isContract ? queryRaw : sanitizeSymbol(queryRaw);
    if (!query) {
      return ctx.reply("Query tidak valid. Gunakan simbol seperti BTC/ETH/UNI atau alamat kontrak 0x... (40 hex)." );
    }

    const chain = normalizeChain(chainRaw);
    if (!chain) {
      const prefix = `checkchain:${ctx.from?.id || "0"}:${encodeURIComponent(query)}:${isContract ? "1" : "0"}:`;
      return ctx.reply("Pilih chain:", {
        reply_markup: buildChainKeyboard(prefix),
      });
    }

    try {
      await ctx.reply("Sedang cek, tunggu sebentar...");
      const r = await getTokenInfo({ query, chain, isContract });

      if (!r) {
        return ctx.reply(
          "Token tidak ditemukan. Coba periksa lagi simbol/alamat, atau pilih chain lain."
        );
      }

      const msg = formatTokenMessage(r);
      await sendPossiblyLong(ctx, msg);
    } catch (e) {
      logger.error("check.failed", { err: safeErr(e) });
      await ctx.reply("Maaf, ada masalah saat mengambil data. Coba lagi nanti.");
    }
  });

  bot.callbackQuery(/^checkchain:/, async (ctx) => {
    const lim = rateLimit({ key: `checkcb:${ctx.from?.id || "0"}`, windowMs: 2500, max: 1 });
    if (!lim.ok) {
      const s = Math.ceil(lim.retryAfterMs / 1000);
      await ctx.answerCallbackQuery({ text: `Terlalu cepat. Coba lagi dalam ${s} detik.`, show_alert: false });
      return;
    }

    const data = String(ctx.callbackQuery?.data || "");
    const m = data.match(/^checkchain:(.+?):(.+?):(0|1):(.+)$/);
    if (!m) {
      await ctx.answerCallbackQuery({ text: "Data tidak valid.", show_alert: false });
      return;
    }

    const userId = m[1];
    const query = decodeURIComponent(m[2] || "");
    const isContract = m[3] === "1";
    const action = String(m[4] || "");

    if (String(ctx.from?.id || "") !== String(userId)) {
      await ctx.answerCallbackQuery({ text: "Tombol ini bukan untuk kamu.", show_alert: false });
      return;
    }

    if (action === "cancel") {
      await ctx.answerCallbackQuery({ text: "Dibatalkan.", show_alert: false });
      try {
        await ctx.editMessageText("Oke, dibatalkan.");
      } catch {
        // ignore edit failures
      }
      return;
    }

    const chain = normalizeChain(action);
    if (!chain) {
      await ctx.answerCallbackQuery({ text: "Chain tidak didukung.", show_alert: false });
      return;
    }

    await ctx.answerCallbackQuery({ text: `Cek ${chain}...`, show_alert: false });

    try {
      const r = await getTokenInfo({ query, chain, isContract });
      if (!r) {
        try {
          await ctx.editMessageText("Token tidak ditemukan. Coba chain lain atau periksa alamat/simbol.");
        } catch {
          await ctx.reply("Token tidak ditemukan. Coba chain lain atau periksa alamat/simbol.");
        }
        return;
      }

      const msg = formatTokenMessage(r);
      const parts = splitTelegramMessage(msg);
      if (parts.length === 1) {
        try {
          await ctx.editMessageText(parts[0], { disable_web_page_preview: true });
        } catch {
          await ctx.reply(parts[0], { disable_web_page_preview: true });
        }
        return;
      }

      logger.warn("telegram.message.split", { parts: parts.length, via: "callback" });
      try {
        await ctx.editMessageText(parts[0], { disable_web_page_preview: true });
      } catch {
        await ctx.reply(parts[0], { disable_web_page_preview: true });
      }
      for (const p of parts.slice(1)) {
        await ctx.reply(p, { disable_web_page_preview: true });
      }
    } catch (e) {
      logger.error("check.callback.failed", { err: safeErr(e) });
      await ctx.reply("Maaf, ada masalah saat mengambil data. Coba lagi nanti.");
    }
  });
}
