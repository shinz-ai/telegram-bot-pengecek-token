import { httpGetJson } from "../lib/http.js";

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

const CHAIN_TO_PLATFORM = {
  ethereum: "ethereum",
  bsc: "binance-smart-chain",
  polygon: "polygon-pos",
  arbitrum: "arbitrum-one",
  optimism: "optimistic-ethereum",
};

const CHAIN_TO_EXPLORER = {
  ethereum: "https://etherscan.io/address/",
  bsc: "https://bscscan.com/address/",
  polygon: "https://polygonscan.com/address/",
  arbitrum: "https://arbiscan.io/address/",
  optimism: "https://optimistic.etherscan.io/address/",
};

export function supportedChains() {
  return Object.keys(CHAIN_TO_PLATFORM);
}

export function normalizeChain(chain) {
  const c = String(chain || "").trim().toLowerCase();
  return CHAIN_TO_PLATFORM[c] ? c : "";
}

function n(x) {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

function fmtUsd(x) {
  const v = n(x);
  if (v === null) return "N/A";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: v < 1 ? 8 : 2 }).format(v);
  } catch {
    return `$${v}`;
  }
}

function fmtNumber(x) {
  const v = n(x);
  if (v === null) return "N/A";
  try {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v);
  } catch {
    return String(v);
  }
}

function fmtPct(x) {
  const v = n(x);
  if (v === null) return "N/A";
  return `${v.toFixed(2)}%`;
}

function pickWebsite(links) {
  const arr = links?.homepage;
  if (!Array.isArray(arr)) return "N/A";
  const v = arr.find((s) => typeof s === "string" && s.startsWith("http"));
  return v || "N/A";
}

async function coingeckoSearch(query) {
  const q = encodeURIComponent(String(query || "").trim());
  return httpGetJson(`${COINGECKO_BASE}/search?query=${q}`, { timeoutMs: 15_000, retries: 1 });
}

async function coingeckoCoinById(id) {
  const cid = encodeURIComponent(String(id || "").trim());
  return httpGetJson(`${COINGECKO_BASE}/coins/${cid}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`, { timeoutMs: 20_000, retries: 1 });
}

async function coingeckoTokenByContract(platformId, address) {
  const p = encodeURIComponent(String(platformId || "").trim());
  const a = encodeURIComponent(String(address || "").trim());
  return httpGetJson(`${COINGECKO_BASE}/coins/${p}/contract/${a}`, { timeoutMs: 20_000, retries: 1 });
}

function mapCoinToResult({ coin, chain, contractAddress = "" }) {
  const name = coin?.name || "N/A";
  const symbol = (coin?.symbol ? String(coin.symbol).toUpperCase() : "N/A");

  const md = coin?.market_data || {};
  const priceUsd = md?.current_price?.usd;
  const mcUsd = md?.market_cap?.usd;
  const volUsd = md?.total_volume?.usd;
  const change24h = md?.price_change_percentage_24h;

  const addr = contractAddress || coin?.contract_address || "";
  const explorer = addr && chain && CHAIN_TO_EXPLORER[chain] ? (CHAIN_TO_EXPLORER[chain] + addr) : "N/A";

  const website = pickWebsite(coin?.links);

  return {
    name,
    symbol,
    chain: chain || "N/A",
    contractAddress: addr || "N/A",
    priceUsd: fmtUsd(priceUsd),
    marketCapUsd: fmtUsd(mcUsd),
    volume24hUsd: fmtUsd(volUsd),
    change24hPct: fmtPct(change24h),
    explorer,
    website,
  };
}

export async function getTokenInfo({ query, chain, isContract }) {
  const c = normalizeChain(chain);
  if (!c) {
    const e = new Error("UNSUPPORTED_CHAIN");
    e.code = "UNSUPPORTED_CHAIN";
    throw e;
  }

  if (isContract) {
    const platformId = CHAIN_TO_PLATFORM[c];
    const coin = await coingeckoTokenByContract(platformId, query);
    if (!coin || !coin.id) return null;
    return mapCoinToResult({ coin, chain: c, contractAddress: query });
  }

  const search = await coingeckoSearch(query);
  const coins = Array.isArray(search?.coins) ? search.coins : [];
  const best = coins[0];
  const id = best?.id;
  if (!id) return null;

  const coin = await coingeckoCoinById(id);
  if (!coin || !coin.id) return null;
  return mapCoinToResult({ coin, chain: c, contractAddress: "" });
}

export function formatTokenMessage(r) {
  const lines = [];
  lines.push(`Name: ${r?.name || "N/A"}`);
  lines.push(`Symbol: ${r?.symbol || "N/A"}`);
  lines.push(`Chain: ${r?.chain || "N/A"}`);
  lines.push("");
  lines.push(`Contract: ${r?.contractAddress || "N/A"}`);
  lines.push(`Price (USD): ${r?.priceUsd || "N/A"}`);
  lines.push(`Market Cap (USD): ${r?.marketCapUsd || "N/A"}`);
  lines.push(`Volume 24h (USD): ${r?.volume24hUsd || "N/A"}`);
  lines.push(`Change 24h: ${r?.change24hPct || "N/A"}`);
  lines.push("");
  lines.push(`Explorer: ${r?.explorer || "N/A"}`);
  lines.push(`Website: ${r?.website || "N/A"}`);
  return lines.join("\n");
}

export function splitTelegramMessage(text, limit = 3800) {
  const t = String(text || "");
  if (t.length <= limit) return [t];

  const parts = [];
  let i = 0;
  while (i < t.length) {
    parts.push(t.slice(i, i + limit));
    i += limit;
  }
  return parts;
}
