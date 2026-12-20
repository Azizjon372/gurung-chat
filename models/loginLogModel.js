const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const loginLogSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  ip: {
    type: String,
  },
  userAgent: {
    type: String,
  },
  source: {
    type: String,
    enum: ["email", "google", "telegram", "admin"],
    default: "email",
  },
  loginAt: {
    type: Date,
    default: Date.now,
  },
});

loginLogSchema.index({ user: 1, loginAt: -1 });

const LoginLog = mongoose.model("loginLog", loginLogSchema);

module.exports = { LoginLog };
