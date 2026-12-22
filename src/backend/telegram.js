const envToken = process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_TOKEN;
const FALLBACK_TOKEN = "9215032271:AAFEnVCrIa0xp-pEuoPS7_U4ZpkuxQP-L0U";
const TELEGRAM_TOKEN = envToken || FALLBACK_TOKEN;
const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || "GurungChatBot";
const BASE = "https://api.telegram.org";

async function tf(method, data = {}) {
  if (!TELEGRAM_TOKEN) {
    throw new Error("TELEGRAM_BOT_TOKEN sozlanmagan");
  }

  const url = `${BASE}/bot${TELEGRAM_TOKEN}/${method}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json();
  if (!res.ok || !json.ok) {
    throw new Error(json.description || `Telegram API error (${res.status})`);
  }
  return json.result;
}

module.exports = {
  tf,
  TELEGRAM_TOKEN,
  TELEGRAM_BOT_USERNAME,
};
