function safeJson(meta) {
  try {
    return meta ? JSON.stringify(meta) : "";
  } catch {
    return "";
  }
}

export function safeErr(err) {
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    String(err)
  );
}

export const logger = {
  info(msg, meta) {
    const s = safeJson(meta);
    console.log(`[info] ${msg}${s ? " " + s : ""}`);
  },
  warn(msg, meta) {
    const s = safeJson(meta);
    console.warn(`[warn] ${msg}${s ? " " + s : ""}`);
  },
  error(msg, meta) {
    const s = safeJson(meta);
    console.error(`[error] ${msg}${s ? " " + s : ""}`);
  },
};
