import { Bot } from "grammy";
import { registerCommands } from "./commands/loader.js";
import { logger, safeErr } from "./lib/logger.js";

export function createBot(token) {
  const bot = new Bot(token);

  // Register commands first (order matters)
  bot.use(async (ctx, next) => {
    try {
      await next();
    } catch (e) {
      logger.error("middleware.error", { err: safeErr(e) });
      throw e;
    }
  });

  // Commands live in src/commands/*
  // loader is called here so commands are registered before any future catch-all handlers.
  // (No AI catch-all in this project.)
  bot.init = bot.init.bind(bot);

  // Register commands synchronously during createBot
  // (loader uses dynamic imports but is awaited by caller before polling starts)
  bot._registerCommands = async () => {
    await registerCommands(bot);
  };

  bot.catch((err) => {
    logger.error("grammy.catch", {
      updateId: err?.ctx?.update?.update_id,
      err: safeErr(err?.error || err),
    });
  });

  return bot;
}
