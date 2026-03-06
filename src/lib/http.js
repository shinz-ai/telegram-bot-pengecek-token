import { safeErr, logger } from "./logger.js";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function httpGetJson(url, { timeoutMs = 15_000, retries = 1, retryDelayMs = 400 } = {}) {
  const started = Date.now();
  logger.info("http.get.start", { url });

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "accept": "application/json",
          "user-agent": "TokenCheckerBot/1.0",
        },
        signal: ctrl.signal,
      });

      const text = await res.text();
      let json;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }

      if (!res.ok) {
        const errMsg = json?.error || json?.message || text || `HTTP_${res.status}`;
        const e = new Error(String(errMsg));
        e.status = res.status;
        e.body = text;
        throw e;
      }

      const ms = Date.now() - started;
      logger.info("http.get.success", { url, ms, attempt });
      return json;
    } catch (err) {
      const ms = Date.now() - started;
      const msg = safeErr(err);
      const status = err?.status || err?.response?.status || 0;
      logger.warn("http.get.failure", { url, ms, attempt, status, err: msg });

      const retryable = status === 0 || status === 408 || status === 429 || (status >= 500 && status < 600);
      if (attempt <= retries && retryable) {
        await sleep(retryDelayMs * attempt);
        continue;
      }
      throw err;
    } finally {
      clearTimeout(t);
    }
  }

  return null;
}
