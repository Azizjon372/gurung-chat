const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const emailLoginCodeSchema = new Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  codeHash: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  sentAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
});

const EmailLoginCode = mongoose.model("emailLoginCode", emailLoginCodeSchema);

module.exports = { EmailLoginCode };
