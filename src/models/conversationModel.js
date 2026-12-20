const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const conversationSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: 60,
    },
    type: {
      type: String,
      enum: ["group", "channel"],
      required: true,
      default: "group",
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    members: [{ type: Schema.Types.ObjectId, ref: "user" }],
  },
  { timestamps: true }
);

conversationSchema.index({ members: 1 });
conversationSchema.index({ owner: 1 });

const Conversation = mongoose.model("conversation", conversationSchema, "conversations");

module.exports = { Conversation };
