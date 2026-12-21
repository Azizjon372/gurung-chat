const OLD_TOKEN = "9244965912:AAEnvnbc_W0J0w-wJ4O28lcF3hs1hVSMUqI";
const NEW_TOKEN = "9191313649:AAEEg6cnlq7CFL01ETnSz65iY8okBZwiMLg";
const envToken = process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_TOKEN;
const TELEGRAM_TOKEN = !envToken || envToken === OLD_TOKEN ? NEW_TOKEN : envToken;
const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || "gurungloginbot";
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
