const { connectToDatabase } = require('./database/database.js');
const { runPolling } = require('./backend/handle-telegram.js');

async function main() {
  try {
    await connectToDatabase();
  } catch (error) {
    console.error('[Bot] database connection failed:', error.message);
    process.exit(1);
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error('[Bot] TELEGRAM_BOT_TOKEN is not configured');
    process.exit(1);
  }

  while (true) {
    try {
      await runPolling();
    } catch (err) {
      console.error('[Bot] polling crashed:', err.message);
    }
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

main().catch((err) => {
  console.error('[Bot] fatal:', err.message);
  process.exit(1);
});