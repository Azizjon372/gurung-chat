const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const followRequestSchema = new Schema(
  {
    from: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    
    to: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

followRequestSchema.index({ from: 1, to: 1 }, { unique: true });
followRequestSchema.index({ to: 1, status: 1 });

followRequestSchema.pre("save", async function () {
  if (this.from.toString() === this.to.toString()) {
    throw new Error("O'zingizga follow request yubora olmaysiz");
  }
});

const FollowRequest = mongoose.model("followRequest", followRequestSchema, "follow");

module.exports = { FollowRequest };
