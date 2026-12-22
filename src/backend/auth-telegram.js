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
  const email = `telegram-${telegramId}@tglogin.local`;

  let user = await User.findOne({ phoneNumber: normalizedPhone });
  if (!user) {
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
    try {
      user = await User.create({
        firstName: firstName.length >= 3 ? firstName : "Telegram",
        lastName: lastName.length >= 3 ? lastName : "User",
        email,
        phoneNumber: normalizedPhone,
        password,
      });
    } catch (error) {
      // Handle races/duplicate inserts from concurrent webhook deliveries.
      if (error && error.code === 11000) {
        user = await User.findOne({
          $or: [{ phoneNumber: normalizedPhone }, { email }],
        });
        if (!user) {
          throw error;
        }
      } else {
        throw error;
      }
    }
  }

  if (user.telegram?.id && user.telegram.id !== telegramId) {
    throw new Error("Bu telefon raqami boshqa Telegram akkauntiga ulangan");
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        "telegram.id": telegramId,
        "telegram.username": telegramUser.username || undefined,
      },
    },
  );

  user.telegram = user.telegram || {};
  user.telegram.id = telegramId;
  user.telegram.username = telegramUser.username || undefined;

  return user;
}

function makeToken(user) {
  return jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: "30d" });
}

module.exports = { findOrCreateByPhone, makeToken };
