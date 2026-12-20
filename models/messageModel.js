const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const messageSchema = new Schema(
  {
    from: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    to: {
      type: Schema.Types.ObjectId,
      ref: "user",
    },
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "conversation",
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxLength: 1000,
    },
    read: {
      type: Boolean,
      default: false,
    },
    hiddenFor: [{ type: Schema.Types.ObjectId, ref: "user" }],
    deletedForEveryone: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.index({ from: 1, to: 1, createdAt: 1 });
messageSchema.index({ conversation: 1, createdAt: 1 });

const Message = mongoose.model("sms", messageSchema, "smslar");

module.exports = { Message };
