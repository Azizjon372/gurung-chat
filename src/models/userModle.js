const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const validator = require("validator");

const userSchema = new Schema({
  firstName: {
    type: String,
    required: true,
    minLength: 3,
    maxLength: 20,
    lowercase: true,
  },
  lastName: {
    type: String,
    required: true,
    minLength: 3,
    maxLength: 20,
    lowercase: true,
  },

  username: {
    type: String,
    trim: true,
    lowercase: true,
    unique: true,
    sparse: true,
    minLength: 3,
    maxLength: 20,
    validate(value) {
      if (value && !/^[a-z0-9_.]+$/.test(value)) {
        throw new Error(
          "username faqat harf, raqam, _ va . belgilaridan iborat bo'lishi kerak",
        );
      }
    },
  },
  followers: [
    {
      type: Schema.Types.ObjectId,
      ref: "user",
    },
  ],
  following: [
    {
      type: Schema.Types.ObjectId,
      ref: "user",
    },
  ],
  blockedUsers: {
    type: [{ type: Schema.Types.ObjectId, ref: "user" }],
    default: [],
  },
  isBlocked: {
    type: Boolean,
    default: false,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,  
    validate(value) {
      if (!validator.isEmail(value)) {
        throw new Error("email to'g'ri formatda bo'lishi kerak");
      }
    },
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
  },
  telegram: {
    id: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    username: {
      type: String,
      trim: true,
    },
  },
  password: {
    type: String,
    required: true,
    minLength: 6,
    validate(value) {
      if (value && !validator.isStrongPassword(value)) {
        throw new Error(
          "parol yetarlicha kuchli bo'lishi kerak, kamida 1 ta katta harf, 1 ta kichik harf, 1 ta raqam va 1 ta maxsus belgi bo'lishi kerak",
        );
      }
    },
  },
  age: {
    type: Number,
    min: 13,
    max: 140,
  },
  role: {
    type: String,
  },
  about: {
    type: String,
    default: "information about the user",
  },
  avatar: {
    type: String,
    default:
      "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png",
  },
  phoneNumber: {
    type: String,
    unique: true,
    sparse: true,
  },
  skills: {
    type: [String],
    default: [],
  },

  gender: {
    type: String,
    validate(value) {
      if (value && !["male", "female"].includes(value)) {
        throw new Error(
          "jinsni tanlash majburiy, siz yoki erkak yoki ayol bolishingiz kerak",
        );
      }
    },
  },
});
const User = mongoose.model("user", userSchema);

module.exports = { User };
