import "dotenv/config";

import { run } from "@grammyjs/runner";
import { cfg } from "./lib/config.js";
import { logger, safeErr } from "./lib/logger.js";
import { createBot } from "./bot.js";

process.on("unhandledRejection", (r) => {
  logger.error("process.unhandledRejection", { err: safeErr(r) });
  process.exit(1);
});
process.on("uncaughtException", (e) => {
  logger.error("process.uncaughtException", { err: safeErr(e) });
  process.exit(1);
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function boot() {
  logger.info("boot.start", {
    node: process.version,
    mode: process.env.NODE_ENV || "development",
    TELEGRAM_BOT_TOKEN_set: !!cfg.TELEGRAM_BOT_TOKEN,
  });

  if (!cfg.TELEGRAM_BOT_TOKEN) {
    console.error("TELEGRAM_BOT_TOKEN is required. Set it in your environment and redeploy.");
    process.exit(1);
  }

  const bot = createBot(cfg.TELEGRAM_BOT_TOKEN);

  try {
    await bot.init();
  } catch (e) {
    logger.warn("bot.init.failed", { err: safeErr(e) });
  }

  if (typeof bot._registerCommands === "function") {
    await bot._registerCommands();
  }

  try {
    await bot.api.deleteWebhook({ drop_pending_updates: true });
  } catch (e) {
    logger.warn("telegram.deleteWebhook.failed", { err: safeErr(e) });
  }

  try {
    await bot.api.setMyCommands([
      { command: "start", description: "Welcome & contoh penggunaan" },
      { command: "help", description: "Panduan lengkap" },
      { command: "check", description: "Cek info token (symbol/contract)" },
    ]);
  } catch (e) {
    logger.warn("telegram.setMyCommands.failed", { err: safeErr(e) });
  }

  let runner = null;
  let backoffMs = 2000;

  while (true) {
    try {
      logger.info("polling.start", { concurrency: 1 });
      runner = run(bot, { runner: { concurrency: 1 } });
      await runner.task();
      backoffMs = 2000;
    } catch (e) {
      const msg = safeErr(e);
      const is409 = String(msg || "").includes("409") || String(msg || "").toLowerCase().includes("conflict");
      logger.error("polling.failed", { err: msg, backoffMs, is409 });

      try {
        runner?.stop?.();
      } catch {
        // ignore
      }

      await sleep(backoffMs);
      backoffMs = Math.min(20000, Math.floor(backoffMs * 2.5));
      continue;
    }
  }
}

boot().catch((e) => {
  logger.error("boot.failed", { err: safeErr(e) });
  process.exit(1);
});
