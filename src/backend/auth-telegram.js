const { User } = require("../models/userModle");
const bcrypt = require("bcrypt");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./jwt-config");

async function findOrCreateByPhone(phone, telegramUser) {
  const normalizedPhone = `+${String(phone).replace(/\D/g, "")}`;
  if (!/^\+\d{7,15}$/.test(normalizedPhone)) {
    throw new Error("Telegram yuborgan telefon raqami yaroqsiz");
  }

  const telegramId = String(telegramUser.id);
  let user = await User.findOne({ phoneNumber: normalizedPhone });
  if (!user) {
    const email = `telegram-${telegramId}@tglogin.local`;
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      throw new Error("Telegram akkaunti boshqa telefon raqami bilan ro'yxatdan o'tgan");
    }

    const password = await bcrypt.hash(
      crypto.randomBytes(32).toString("hex") + "Aa1!",
      10,
    );
    const firstName = String(telegramUser.firstName || "").trim();
    const lastName = String(telegramUser.lastName || "").trim();
    user = new User({
      firstName: firstName.length >= 3 ? firstName : "Telegram",
      lastName: lastName.length >= 3 ? lastName : "User",
      email,
      phoneNumber: normalizedPhone,
      password,
      // gender not set for telegram users
    });
    await user.save();
  }

  if (user.telegram?.id && user.telegram.id !== telegramId) {
    throw new Error("Bu telefon raqami boshqa Telegram akkauntiga ulangan");
  }

  user.telegram = user.telegram || {};
  user.telegram.id = telegramId;
  user.telegram.username = telegramUser.username || undefined;
  await user.save();

  return user;
}

function makeToken(user) {
  return jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: "30d" });
}

module.exports = { findOrCreateByPhone, makeToken };
