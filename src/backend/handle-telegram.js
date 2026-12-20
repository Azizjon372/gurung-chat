const crypto = require("node:crypto");
const { tf, TELEGRAM_TOKEN, TELEGRAM_BOT_USERNAME } = require("./telegram");
const { findOrCreateByPhone, makeToken } = require("./auth-telegram");
const { TelegramLoginChallenge } = require("../models/telegramLoginChallengeModel");

const CHALLENGE_TTL_MS = 2 * 60 * 1000;
let lastId = 0;

function hashChallenge(challengeId) {
  return crypto.createHash("sha256").update(challengeId).digest("hex");
}

async function createLoginRequest() {
  if (!TELEGRAM_TOKEN) {
    throw new Error("Telegram bot uchun TELEGRAM_BOT_TOKEN sozlanmagan");
  }
  if (!/^[A-Za-z0-9_]{5,32}$/.test(TELEGRAM_BOT_USERNAME)) {
    throw new Error("TELEGRAM_BOT_USERNAME noto'g'ri sozlangan");
  }

  const challengeId = crypto.randomBytes(32).toString("hex");
  await TelegramLoginChallenge.create({
    challengeHash: hashChallenge(challengeId),
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
  });

  return {
    challengeId,
    botUrl: `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${challengeId}`,
  };
}

async function getLoginStatus(challengeId) {
  if (typeof challengeId !== "string" || !/^[a-f0-9]{64}$/i.test(challengeId)) {
    return { status: "expired" };
  }

  const challenge = await TelegramLoginChallenge.findOne({
    challengeHash: hashChallenge(challengeId),
    expiresAt: { $gt: new Date() },
  });
  if (!challenge) return { status: "expired" };
  if (challenge.status !== "approved") return { status: "pending" };

  const completed = await TelegramLoginChallenge.findOneAndDelete({
    _id: challenge._id,
    status: "approved",
    expiresAt: { $gt: new Date() },
  });
  if (!completed) return { status: "expired" };

  return { status: "approved", token: completed.token };
}

async function sendStartMessage(chatId, text, replyMarkup) {
  await tf("sendMessage", {
    chat_id: chatId,
    text,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

async function onStart(message) {
  const match = (message.text || "").match(/^\/start(?:@\w+)?(?:\s+([a-f0-9]{64}))?/i);
  const challengeId = match && match[1];

  const telegramId = String(message.from.id);
  let challenge;

  if (challengeId) {
    challenge = await TelegramLoginChallenge.findOneAndUpdate(
      {
        challengeHash: hashChallenge(challengeId),
        status: "pending",
        expiresAt: { $gt: new Date() },
        $or: [{ telegramId: { $exists: false } }, { telegramId }],
      },
      {
        $set: {
          telegramId,
          chatId: String(message.chat.id),
        },
      },
      { new: true },
    );
  } else {
    // No payload (e.g. returning user): attach to the most recent pending,
    // unassigned challenge so the flow still works.
    challenge = await TelegramLoginChallenge.findOneAndUpdate(
      {
        status: "pending",
        expiresAt: { $gt: new Date() },
        telegramId: { $exists: false },
      },
      {
        $set: {
          telegramId,
          chatId: String(message.chat.id),
        },
      },
      { new: true, sort: { createdAt: -1 } },
    );
  }

  if (!challenge) {
    await sendStartMessage(message.chat.id, "Login so'rovi muddati tugagan. Saytda qaytadan urinib ko'ring.");
    return;
  }

  await sendStartMessage(
    message.chat.id,
    "Telefon raqamingizni tasdiqlang.",
    {
      keyboard: [[{ text: "Telefon raqamimni tasdiqlash", request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    },
  );
}

async function onContact(message) {
  const telegramId = String(message.from.id);
  if (!message.contact.user_id || String(message.contact.user_id) !== telegramId) {
    await sendStartMessage(message.chat.id, "Faqat o'zingizning Telegram kontaktingizni yuborishingiz mumkin.");
    return;
  }

  const challenge = await TelegramLoginChallenge.findOne({
    telegramId,
    chatId: String(message.chat.id),
    status: "pending",
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!challenge) {
    await sendStartMessage(message.chat.id, "Faol login so'rovi topilmadi. Sayt orqali qaytadan boshlang.", {
      remove_keyboard: true,
    });
    return;
  }

  const user = await findOrCreateByPhone(message.contact.phone_number, {
    id: telegramId,
    username: message.from.username,
    firstName: message.from.first_name,
    lastName: message.from.last_name,
  });
  const token = makeToken(user);
  const { LoginLog } = require("../models/loginLogModel");
  await LoginLog.create({
    user: user._id,
    email: user.email,
    ip: "telegram",
    userAgent: "telegram_bot",
    source: "telegram",
  });

  const approved = await TelegramLoginChallenge.findOneAndUpdate(
    {
      _id: challenge._id,
      status: "pending",
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        user: user._id,
        token,
        status: "approved",
      },
    },
    { new: true },
  );

  if (!approved) {
    await sendStartMessage(message.chat.id, "Login so'rovi muddati tugadi. Saytda qaytadan boshlang.", {
      remove_keyboard: true,
    });
    return;
  }

  await sendStartMessage(
    message.chat.id,
    "Telefon raqamingiz tasdiqlandi. Sayt oynasida tizimga avtomatik kirasiz.",
    { remove_keyboard: true },
  );
}

async function onUpdate(update) {
  const message = update.message;
  try {
    if (!message) return;

    if (message.text && message.text.startsWith("/start")) {
      await onStart(message);
      return;
    }

    // Any other message: try to attach to a pending challenge and ask for phone.
    if (message.text) {
      await onStart(message);
      return;
    }

    if (message.contact) {
      await onContact(message);
    }
  } catch (error) {
    console.error("[Telegram] Update processing failed:", error.message);
    if (message?.chat?.id) {
      try {
        await sendStartMessage(
          message.chat.id,
          "Kirish amalga oshmadi. Sayt orqali qaytadan urinib ko'ring yoki administratorga murojaat qiling.",
        );
      } catch (notificationError) {
        console.error("[Telegram] Could not notify user:", notificationError.message);
      }
    }
  }
}

async function runPolling() {
  const bot = await tf("getMe");
  await tf("deleteWebhook", { drop_pending_updates: false });
  console.log(`[Telegram] polling started for @${bot.username}`);
  while (true) {
    try {
      const updates = await tf("getUpdates", { offset: lastId + 1, timeout: 10 });
      for (const update of updates) {
        lastId = update.update_id;
        await onUpdate(update);
      }
    } catch (error) {
      console.error("[Telegram] polling error:", error.message);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

module.exports = {
  createLoginRequest,
  getLoginStatus,
  runPolling,
  onUpdate,
};
