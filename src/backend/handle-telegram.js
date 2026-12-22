const crypto = require("node:crypto");
const { tf, TELEGRAM_TOKEN, TELEGRAM_BOT_USERNAME } = require("./telegram");
const { findOrCreateByPhone, makeToken } = require("./auth-telegram");
const { TelegramLoginChallenge } = require("../models/telegramLoginChallengeModel");
const { User } = require("../models/userModle");

const CHALLENGE_TTL_MS = 10 * 60 * 1000;
const BLOCKED_MESSAGE =
  "Hisobingizda shubhali harakatlar aniqlandi. Hisobingiz bloklangan.";
const CANCEL_TEXT = "❌ So'rovni bekor qilish";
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

async function cancelLoginRequest(challengeId) {
  if (typeof challengeId !== "string" || !/^[a-f0-9]{64}$/i.test(challengeId)) {
    return { status: "expired" };
  }

  const challenge = await TelegramLoginChallenge.findOneAndUpdate(
    {
      challengeHash: hashChallenge(challengeId),
      status: "pending",
      expiresAt: { $gt: new Date() },
    },
    { $set: { status: "cancelled" } },
    { new: true },
  );
  if (!challenge) return { status: "expired" };
  return { status: "cancelled" };
}

async function getLoginStatus(challengeId) {
  if (typeof challengeId !== "string" || !/^[a-f0-9]{64}$/i.test(challengeId)) {
    return { status: "expired" };
  }

  const challenge = await TelegramLoginChallenge.findOne({
    challengeHash: hashChallenge(challengeId),
  });
  if (!challenge) return { status: "expired" };
  if (challenge.status === "cancelled") return { status: "cancelled" };
  if (challenge.status === "blocked")
    return { status: "blocked", message: BLOCKED_MESSAGE };
  if (challenge.status !== "approved") {
    // If the challenge expired but was never approved, report expired.
    if (challenge.expiresAt && challenge.expiresAt.getTime() < Date.now()) {
      return { status: "expired" };
    }
    return { status: "pending" };
  }

  const completed = await TelegramLoginChallenge.findOneAndDelete({
    _id: challenge._id,
    status: "approved",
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

async function sendIntro(chatId) {
  await sendStartMessage(
    chatId,
    "Assalomu Alekum Gurung chat botiga xush kelibsiz gurung chat web saytiga kirish uchun sayt ichidan Telegram orqali login qilishni bosing bizning sayt: https://gurung-chat.onrender.com/",
  );
}

const LOGIN_KEYBOARD = {
  keyboard: [
    [{ text: "📱 Telefon raqamimni tasdiqlash", request_contact: true }],
    [{ text: CANCEL_TEXT }],
  ],
  resize_keyboard: true,
  one_time_keyboard: false,
};

async function onStart(message) {
  const match = (message.text || "").match(/^\/start(?:@\w+)?(?:\s+([a-f0-9]{64}))?/i);
  const challengeId = match && match[1];

  const telegramId = String(message.from.id);

  // No login payload: guide the user to the site instead of a welcome intro.
  if (!challengeId) {
    await sendStartMessage(
      message.chat.id,
      "Bu bot Gurung Chat sayti orqali kirish uchun. Kirish uchun saytga o'ting: https://gurung-chat.onrender.com/",
      { remove_keyboard: true },
    );
    return;
  }

  const challenge = await TelegramLoginChallenge.findOneAndUpdate(
    {
      challengeHash: hashChallenge(challengeId),
      status: "pending",
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        telegramId,
        chatId: String(message.chat.id),
      },
    },
    { new: true },
  );

  if (!challenge) {
    console.log("[Telegram] onStart: challenge not found for", challengeId);
    await sendStartMessage(
      message.chat.id,
      "Sessiya vaqti tugadi. Boshqatdan urinib ko'ring.",
      { remove_keyboard: true },
    );
    return;
  }

  // Blocked user: do not proceed, notify.
  const existingUser = await User.findOne({ "telegram.id": telegramId })
    .select("isBlocked")
    .lean();
  if (existingUser?.isBlocked) {
    await TelegramLoginChallenge.updateOne(
      { _id: challenge._id },
      { $set: { status: "blocked" } },
    );
    await sendStartMessage(message.chat.id, BLOCKED_MESSAGE, {
      remove_keyboard: true,
    });
    return;
  }

  await sendStartMessage(
    message.chat.id,
    "Telefon raqamingizni tasdiqlang. 10 daqiqa ichida yuboring.",
    LOGIN_KEYBOARD,
  );
}

async function onCancel(message) {
  const telegramId = String(message.from.id);
  let challenge = await TelegramLoginChallenge.findOne({
    chatId: String(message.chat.id),
    status: "pending",
  }).sort({ createdAt: -1 });
  if (!challenge) {
    challenge = await TelegramLoginChallenge.findOne({
      telegramId,
      status: "pending",
    }).sort({ createdAt: -1 });
  }

  if (!challenge) {
    await sendStartMessage(message.chat.id, "Sessiya vaqti tugadi. Boshqatdan urinib ko'ring.", {
      remove_keyboard: true,
    });
    return;
  }

  await TelegramLoginChallenge.updateOne(
    { _id: challenge._id },
    { $set: { status: "cancelled" } },
  );

  await sendStartMessage(message.chat.id, "So'rov bekor qilindi.", {
    remove_keyboard: true,
  });
}

async function onContact(message) {
  const telegramId = String(message.from.id);
  console.log("[Telegram] onContact from", telegramId, "chat", message.chat.id);
  if (!message.contact.user_id || String(message.contact.user_id) !== telegramId) {
    await sendStartMessage(message.chat.id, "Faqat o'zingizning Telegram kontaktingizni yuborishingiz mumkin.");
    return;
  }

  let challenge = await TelegramLoginChallenge.findOne({
    chatId: String(message.chat.id),
    status: "pending",
  }).sort({ createdAt: -1 });

  if (!challenge) {
    challenge = await TelegramLoginChallenge.findOne({
      telegramId,
      status: "pending",
    }).sort({ createdAt: -1 });
  }

  if (!challenge) {
    // Last resort: most recent pending challenge overall (created within last 10 min).
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    challenge = await TelegramLoginChallenge.findOne({
      status: "pending",
      createdAt: { $gt: tenMinAgo },
    }).sort({ createdAt: -1 });
  }

  if (!challenge) {
    console.log("[Telegram] onContact: no pending challenge found for", telegramId);
    await sendStartMessage(message.chat.id, "Sessiya vaqti tugadi. Boshqatdan urinib ko'ring.", {
      remove_keyboard: true,
    });
    return;
  }

  // Claim the challenge for this user.
  await TelegramLoginChallenge.updateOne(
    { _id: challenge._id },
    { $set: { telegramId, chatId: String(message.chat.id) } },
  );

  const user = await findOrCreateByPhone(message.contact.phone_number, {
    id: telegramId,
    username: message.from.username,
    firstName: message.from.first_name,
    lastName: message.from.last_name,
  });

  if (user.isBlocked) {
    await TelegramLoginChallenge.updateOne(
      { _id: challenge._id },
      { $set: { status: "blocked" } },
    );
    await sendStartMessage(message.chat.id, BLOCKED_MESSAGE, {
      remove_keyboard: true,
    });
    return;
  }

  const token = makeToken(user);
  try {
    const { LoginLog } = require("../models/loginLogModel");
    await LoginLog.create({
      user: user._id,
      email: user.email,
      ip: "telegram",
      userAgent: "telegram_bot",
      source: "telegram",
    });
  } catch (logError) {
    console.error("[Telegram] LoginLog create failed:", logError.message);
  }

  const approved = await TelegramLoginChallenge.findOneAndUpdate(
    {
      _id: challenge._id,
      status: "pending",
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
    try {
      await sendStartMessage(message.chat.id, "Sessiya vaqti tugadi. Boshqatdan urinib ko'ring.", {
        remove_keyboard: true,
      });
    } catch (notifyError) {
      console.error("[Telegram] Could not notify user:", notifyError.message);
    }
    return;
  }

  try {
    await sendStartMessage(
      message.chat.id,
      "Telefon raqamingiz tasdiqlandi. Sayt oynasida tizimga avtomatik kirasiz.",
      { remove_keyboard: true },
    );
  } catch (notifyError) {
    console.error("[Telegram] Could not send success message:", notifyError.message);
  }
}

async function onUpdate(update) {
  const message = update.message;
  try {
    if (!message) return;

    if (message.text && message.text.startsWith("/start")) {
      await onStart(message);
      return;
    }

    if (message.contact) {
      await onContact(message);
      return;
    }

    if (message.text && message.text.trim().toLowerCase().includes("bekor")) {
      await onCancel(message);
      return;
    }

    // Any other text: do not send an intro message.
    if (message.text) {
      return;
    }
  } catch (error) {
    console.error("[Telegram] Update processing failed:", error && error.stack ? error.stack : error);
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

const BOT_NAME = "Gurung Chat";
const BOT_DESCRIPTION =
  "Gurung Chat sayti orqali kirish uchun bot. Sayt: https://gurung-chat.onrender.com/ Telefon raqamingizni tasdiqlang. Spam va reklama yo'q.";
const BOT_SHORT_DESCRIPTION = "Gurung Chat - foydalanuvchilar bilan muloqot va kirish boti.";

async function configureBotProfile() {
  try {
    await tf("setMyName", { name: BOT_NAME });
  } catch (e) {
    console.error("[Telegram] setMyName failed:", e.message);
  }
  try {
    await tf("setMyDescription", { description: BOT_DESCRIPTION });
  } catch (e) {
    console.error("[Telegram] setMyDescription failed:", e.message);
  }
  try {
    await tf("setMyShortDescription", { short_description: BOT_SHORT_DESCRIPTION });
  } catch (e) {
    console.error("[Telegram] setMyShortDescription failed:", e.message);
  }
  try {
    await tf("setMyCommands", {
      commands: [{ command: "start", description: "Boshlash" }],
    });
  } catch (e) {
    console.error("[Telegram] setMyCommands failed:", e.message);
  }
}

async function runPolling() {
  const bot = await tf("getMe");
  await tf("deleteWebhook", { drop_pending_updates: false });
  await configureBotProfile();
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
  cancelLoginRequest,
  runPolling,
  onUpdate,
  configureBotProfile,
};