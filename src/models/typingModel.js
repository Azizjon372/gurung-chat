const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const typingStatusSchema = new Schema(
  {
    from: { type: Schema.Types.ObjectId, ref: "user", required: true },
    to: { type: Schema.Types.ObjectId, ref: "user", required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

typingStatusSchema.index({ to: 1, from: 1 }, { unique: true });
typingStatusSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const TypingStatus = mongoose.model("typingStatus", typingStatusSchema, "typing");

module.exports = { TypingStatus };
