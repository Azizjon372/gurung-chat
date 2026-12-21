const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const telegramLoginChallengeSchema = new Schema({
  challengeHash: {
    type: String,
    required: true,
    unique: true,
  },
  telegramId: String,
  chatId: String,
  user: {
    type: Schema.Types.ObjectId,
    ref: "user",
  },
  token: String,
  status: {
    type: String,
    enum: ["pending", "approved", "cancelled", "blocked"],
    default: "pending",
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const TelegramLoginChallenge = mongoose.model(
  "telegramLoginChallenge",
  telegramLoginChallengeSchema,
);

module.exports = { TelegramLoginChallenge };
