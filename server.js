const express = require("express");
const cors = require("cors");
const { connectToDatabase } = require("./database/database.js");
const { User } = require("./models/userModle.js");
const { FollowRequest } = require("./models/followRequestModel.js");
const { Message } = require("./models/messageModel.js");
const { LoginLog } = require("./models/loginLogModel.js");
const { TypingStatus } = require("./models/typingModel.js");
const { Conversation } = require("./models/conversationModel.js");
const { TelegramLoginChallenge } = require("./models/telegramLoginChallengeModel.js");
const { setupSmsCollection } = require("./models/smsCollection.js");
const app = express();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");

const { JWT_SECRET } = require("./backend/jwt-config");

// Telegram login va admin panel
const { listUsers, loginHistory, getStats } = require("./backend/admin");
const {
  createLoginRequest,
  getLoginStatus,
  runPolling,
} = require("./backend/handle-telegram");
const { TELEGRAM_TOKEN } = require("./backend/telegram");

// optional Google OAuth placeholder
const { initGoogleOAuth } = require("./backend/auth-google");
let passport = null;
try { passport = require("passport"); } catch (_) {}
if (passport) { initGoogleOAuth(app, passport, () => {}); }
const TYPING_TTL_MS = 4000;

function getUserFromToken(req) {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  if (!token) {
    throw new Error("Token is required");
  }

  return jwt.verify(token, JWT_SECRET);
}

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

app.use(
  cors({
    origin: [
      "http://172.16.20.107:3001",
      "http://localhost:3001",
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ],
  })
);

app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// public folderda login.html serve qilish (index.html o'rniga)
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res, next) => {
  res.send("Server is healthy");
});

// Telegram login start
app.get("/auth/telegram", (req, res) => {
  res.redirect(process.env.FRONTEND_URL || "http://localhost:3001");
});

app.post("/auth/telegram/start", async (req, res) => {
  try {
    res.send(await createLoginRequest());
  } catch (error) {
    res.status(503).send(error.message);
  }
});

app.post("/auth/telegram/status", async (req, res) => {
  try {
    res.send(await getLoginStatus(req.body?.challengeId));
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.get("/api/admin/users", listUsers);
app.get("/api/admin/login-history", loginHistory);
app.get("/api/admin/stats", getStats);

app.post("/signup", async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      password,
      gender,
    } = req.body || {};

    if (
      !firstName ||
      !lastName ||
      !email ||
      !phoneNumber ||
      !password ||
      !gender
    ) {
      throw new Error(
        "Majburiy qiymatlar firstName, lastName, email, phoneNumber, password, gender berilishi kerak"
      );
    }

    const checkIfUserExists = await User.findOne({ email: email });

    if (checkIfUserExists) {
      throw new Error("User allaqachon ro'yxatdan o'tgan");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      firstName,
      lastName,
      email,
      phoneNumber,
      password: hashedPassword,
      gender,
    });

    await user.save();

    res.send("User registered successfully");

  } catch (error) {
    res.status(400).send("ERROR: " + error.message);
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new Error("Email va password kiritilishi kerak");
    }

    const user = await User.findOne({ email: email });

    if (!user) {
      res.status(404).send("User not found");
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      throw new Error("Incorrect password");
    }

    const token = await jwt.sign(
      { userId: user._id },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    await LoginLog.create({
      user: user._id,
      email: user.email,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    res.send({
      message: "Login successful",
      token,
    });

  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/profile", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : req.body?.token;

    if (!token) {
      throw new Error("Token is required");
    }

    const decodedToken = jwt.verify(token, JWT_SECRET);

    const { userId } = decodedToken;

    const user = await User.findById({ _id: userId })
      .select("-password -email")
      .lean();

    if (!user) {
      throw new Error("Token is not valid");
    }

    res.send(user);

  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.patch("/profile", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { username, avatar, about } = req.body || {};

    const update = {};

    if (username !== undefined) {
      const cleanUsername = String(username).trim().toLowerCase();

      if (!/^[a-z0-9_.]{3,20}$/.test(cleanUsername)) {
        throw new Error(
          "username 3-20 belgi bo'lishi kerak va faqat harf, raqam, _ va . belgilaridan iborat bo'lishi mumkin"
        );
      }

      const existingUser = await User.findOne({
        username: cleanUsername,
        _id: { $ne: userId },
      });

      if (existingUser) {
        throw new Error("Bu username allaqachon band, boshqa username tanlang");
      }

      update.username = cleanUsername;
    }

    if (avatar !== undefined) {
      const cleanAvatar = String(avatar);

      if (
        !cleanAvatar.startsWith("data:image/") &&
        !/^https?:\/\//.test(cleanAvatar)
      ) {
        throw new Error("Rasm formati noto'g'ri");
      }

      if (cleanAvatar.length > 3_500_000) {
        throw new Error("Rasm juda katta, kichikroq rasm tanlang");
      }

      update.avatar = cleanAvatar;
    }

    if (about !== undefined) {
      update.about = String(about).trim().slice(0, 300);
    }

    if (Object.keys(update).length === 0) {
      throw new Error("O'zgartirish uchun ma'lumot yuborilmadi");
    }

    const updatedUser = await User.findByIdAndUpdate(userId, update, {
      runValidators: true,
      returnDocument: "after",
    }).select("-password -email");

    if (!updatedUser) {
      res.status(404).send("User not found");
      return;
    }

    res.send({ user: updatedUser });

  } catch (error) {
    if (error && error.code === 11000) {
      res.status(400).send("Bu username allaqachon band, boshqa username tanlang");
      return;
    }
    res.status(400).send(error.message);
  }
});

app.patch("/user/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const newData = req.body || {};

    const allowedPropertiesToUpdate = [
      "about",
      "skills",
      "firstName",
      "lastName",
      "avatar",
      "role",
    ];

    const isValidOperation = Object.keys(newData).every((key) => {
      return allowedPropertiesToUpdate.includes(key);
    });

    if (!isValidOperation) {
      throw new Error(
        "Faqat 'about', 'skills', 'firstName', 'lastName', 'avatar', 'role' larni o'zgartirish mumkin"
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      newData,
      {
        runValidators: true,
        returnDocument: "after",
      }
    ).select("-password -email");

    if (!updatedUser) {
      return res.status(404).send("User not found");
    }

    res.send({
      message: "user updated successfully",
      user: updatedUser,
    });

  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.post("/follow-request", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { to } = req.body || {};
    const from = userId;

    if (!to) {
      throw new Error("to berilishi kerak");
    }

    if (String(from) === String(to)) {
      throw new Error("O'zingizga follow request yubora olmaysiz");
    }

    const targetUser = await User.findById(to).select("_id");

    if (!targetUser) {
      throw new Error("Foydalanuvchi topilmadi");
    }

    const currentUser = await User.findById(from).select("following");

    if (
      (currentUser?.following || []).some((id) => String(id) === String(to))
    ) {
      throw new Error("Siz bu foydalanuvchini allaqachon kuzatyapsiz");
    }

    const checkFollowRequestExists = await FollowRequest.findOne({
      from: from,
      to: to,
    });

    if (checkFollowRequestExists) {
      if (checkFollowRequestExists.status === "pending") {
        throw new Error("Bu userga allaqachon so'rov yuborilgan");
      }

      if (checkFollowRequestExists.status === "accepted") {
        throw new Error("Siz bu foydalanuvchini allaqachon kuzatyapsiz");
      }

      checkFollowRequestExists.status = "pending";
      await checkFollowRequestExists.save();

      res.send({
        message: "follow request yuborildi",
        followRequest: checkFollowRequestExists,
      });
      return;
    }

    const followRequest = new FollowRequest({ from, to });

    await followRequest.save();

    res.send({
      message: "follow request yuborildi",
      followRequest,
    });

  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.patch("/follow-request/:id", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { status } = req.body || {};

    if (!["accepted", "rejected"].includes(status)) {
      throw new Error("status 'accepted' yoki 'rejected' bo'lishi kerak");
    }

    const followRequest = await FollowRequest.findById(req.params.id);

    if (!followRequest) {
      res.status(404).send("Follow request not found");
      return;
    }

    if (String(followRequest.to) !== String(userId)) {
      throw new Error("Faqat so'rov qabul qiluvchisi javob bera oladi");
    }

    if (followRequest.status !== "pending") {
      throw new Error("Bu so'rovga allaqachon javob berilgan");
    }

    followRequest.status = status;
    await followRequest.save();

    if (status === "accepted") {
      await User.findByIdAndUpdate(followRequest.to, {
        $addToSet: { followers: followRequest.from },
      });
      await User.findByIdAndUpdate(followRequest.from, {
        $addToSet: { following: followRequest.to },
      });
    }

    res.send({
      message: "follow request yangilandi",
      followRequest,
    });

  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/follow-request/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const requests = await FollowRequest.find({
      $or: [{ from: userId }, { to: userId }],
    });

    res.send({ followRequests: requests });

  } catch (error) {
    res.status(400).send(error.message);
  }
});

const PUBLIC_USER_FIELDS =
  "_id firstName lastName username avatar role about gender";

app.get("/follow-requests/incoming", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const followRequests = await FollowRequest.find({
      to: userId,
      status: "pending",
    })
      .populate("from", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    res.send({
      followRequests,
      users: followRequests.map((r) => r.from).filter(Boolean),
    });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/follow-requests/accepted", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const followRequests = await FollowRequest.find({
      to: userId,
      status: "accepted",
    })
      .populate("from", PUBLIC_USER_FIELDS)
      .sort({ updatedAt: -1 })
      .lean();

    res.send({
      followRequests,
      users: followRequests.map((r) => r.from).filter(Boolean),
    });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/follow-requests/rejected", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const followRequests = await FollowRequest.find({
      to: userId,
      status: "rejected",
    })
      .populate("from", PUBLIC_USER_FIELDS)
      .sort({ updatedAt: -1 })
      .lean();

    res.send({
      followRequests,
      users: followRequests.map((r) => r.from).filter(Boolean),
    });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/follow-requests/sent", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { status } = req.query || {};

    const filter = { from: userId };
    if (status) {
      if (!["pending", "accepted", "rejected"].includes(status)) {
        throw new Error("status 'pending', 'accepted' yoki 'rejected' bo'lishi kerak");
      }
      filter.status = status;
    }

    const followRequests = await FollowRequest.find(filter)
      .populate("to", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    res.send({
      followRequests,
      users: followRequests.map((r) => r.to).filter(Boolean),
    });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/follow-requests/count", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const pending = await FollowRequest.countDocuments({
      to: userId,
      status: "pending",
    });

    res.send({ pending });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.delete("/follow-request/:id", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const followRequest = await FollowRequest.findById(req.params.id);

    if (!followRequest) {
      return res.status(404).send("Follow request not found");
    }

    if (String(followRequest.from) !== String(userId)) {
      return res.status(403).send("Faqat yuboruvchi so'rovni bekor qila oladi");
    }

    if (followRequest.status !== "pending") {
      return res.status(400).send("Faqat kutilayotgan so'rovni bekor qilish mumkin");
    }

    await followRequest.deleteOne();

    res.send({ message: "follow request bekor qilindi" });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/users", async (req, res) => {
  try {
    getUserFromToken(req);

    const users = await User.find()
      .select("_id firstName lastName username avatar role about gender skills followers following blockedUsers")
      .sort({ firstName: 1 })
      .lean();

    res.send({ users });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/users/search", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const q = String(req.query.q ?? "").trim();

    if (!q) {
      return res.send({ users: [] });
    }

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const users = await User.find({
      _id: { $ne: userId },
      $or: [{ firstName: regex }, { lastName: regex }, { username: regex }],
    })
      .select(PUBLIC_USER_FIELDS)
      .sort({ firstName: 1 })
      .limit(50)
      .lean();

    res.send({ users });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/users/me/followers", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const users = await User.find({ following: userId })
      .select(PUBLIC_USER_FIELDS)
      .sort({ firstName: 1 })
      .lean();

    res.send({ users });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/users/me/following", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const me = await User.findById(userId).select("following").lean();
    const followingIds = me?.following || [];

    const users = await User.find({ _id: { $in: followingIds } })
      .select(PUBLIC_USER_FIELDS)
      .sort({ firstName: 1 })
      .lean();

    res.send({ users });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.get("/users/:id", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const user = await User.findById(req.params.id)
      .select(PUBLIC_USER_FIELDS + " followers following")
      .lean();

    if (!user) {
      return res.status(404).send("Foydalanuvchi topilmadi");
    }

    const relation = await FollowRequest.findOne({
      $or: [
        { from: userId, to: req.params.id },
        { from: req.params.id, to: userId },
      ],
    }).lean();

    res.send({
      user: {
        ...user,
        followersCount: (user.followers || []).length,
        followingCount: (user.following || []).length,
        isFollowing: (user.followers || []).some(
          (id) => String(id) === String(userId)
        ),
      },
      relation: relation
        ? {
            id: relation._id,
            from: relation.from,
            to: relation.to,
            status: relation.status,
            direction:
              String(relation.from) === String(userId) ? "sent" : "received",
          }
        : null,
    });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.post("/users/:id/unfollow", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const targetId = req.params.id;

    if (String(userId) === String(targetId)) {
      return res.status(400).send("O'zingizni unfollow qila olmaysiz");
    }

    await User.updateOne(
      { _id: userId },
      { $pull: { following: targetId } }
    );
    await User.updateOne(
      { _id: targetId },
      { $pull: { followers: userId } }
    );

    const followRequest = await FollowRequest.findOne({
      from: userId,
      to: targetId,
      status: "accepted",
    });

    if (followRequest) {
      followRequest.status = "rejected";
      await followRequest.save();
    }

    res.send({ message: "unfollow qilindi" });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/messages/:userId", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const otherUserId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { from: userId, to: otherUserId },
        { from: otherUserId, to: userId },
      ],
      hiddenFor: { $ne: userId },
    })
      .sort({ createdAt: 1 })
      .limit(300)
      .lean();

    res.send({ messages });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.post("/typing/:userId", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const recipientId = req.params.userId;
    const { isTyping } = req.body || {};

    if (String(userId) === String(recipientId)) {
      throw new Error("O'zingizga typing holati yubora olmaysiz");
    }

    if (isTyping) {
      await TypingStatus.updateOne(
        { from: userId, to: recipientId },
        { $set: { expiresAt: new Date(Date.now() + TYPING_TTL_MS) } },
        { upsert: true }
      );
    } else {
      await TypingStatus.deleteOne({ from: userId, to: recipientId });
    }

    res.send({ ok: true });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/typing/:userId", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const now = new Date();

    const active = await TypingStatus.findOne({
      from: req.params.userId,
      to: userId,
      expiresAt: { $gt: now },
    }).lean();

    if (!active) {
      res.send({ users: [] });
      return;
    }

    const senders = await User.find({ _id: active.from })
      .select("_id firstName lastName")
      .lean();
    res.send({ users: senders });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.post("/messages", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { to, text } = req.body || {};

    if (!to || !text || !text.trim()) {
      throw new Error("to va text berilishi kerak");
    }

    const participants = await User.find({ _id: { $in: [userId, to] } })
      .select("blockedUsers")
      .lean();
    const sender = participants.find((u) => String(u._id) === String(userId));
    const recipient = participants.find((u) => String(u._id) === String(to));

    if (!recipient ||
      sender?.blockedUsers?.some((id) => String(id) === String(to)) ||
      recipient.blockedUsers?.some((id) => String(id) === String(userId))) {
      return res.status(403).send("Bu foydalanuvchiga xabar yuborib bo'lmaydi");
    }

    const message = new Message({
      from: userId,
      to,
      text: text.trim(),
    });

    await message.save();

    res.send({ message });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.delete("/messages/:id", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { scope } = req.body || {};
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).send("Xabar topilmadi");
    let isParticipant = [String(message.from), String(message.to)].includes(String(userId));
    if (message.conversation) {
      const conversation = await Conversation.findById(message.conversation).select("members");
      isParticipant = (conversation?.members ?? []).some((memberId) => String(memberId) === String(userId));
    }
    if (!isParticipant) return res.status(403).send("Bu xabarni o'chirish huquqi yo'q");

    if (scope === "everyone") {
      if (String(message.from) !== String(userId)) {
        return res.status(403).send("Hamma uchun faqat o'z xabaringizni o'chira olasiz");
      }
      message.deletedForEveryone = true;
      await message.save();
    } else if (scope === "me") {
      await Message.updateOne({ _id: message._id }, { $addToSet: { hiddenFor: userId } });
    } else {
      return res.status(400).send("scope 'me' yoki 'everyone' bo'lishi kerak");
    }
    res.send({ ok: true, messageId: String(message._id), scope });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.post("/users/:id/block", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const targetId = req.params.id;
    if (String(userId) === String(targetId)) return res.status(400).send("O'zingizni bloklay olmaysiz");
    const target = await User.findById(targetId).select("_id");
    if (!target) return res.status(404).send("Foydalanuvchi topilmadi");
    await User.updateOne({ _id: userId }, { $addToSet: { blockedUsers: targetId } });
    res.send({ ok: true });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.delete("/users/:id/block", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    await User.updateOne({ _id: userId }, { $pull: { blockedUsers: req.params.id } });
    res.send({ ok: true });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/conversations/:id/messages", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const conversation = await Conversation.findById(req.params.id).select("members");
    if (!conversation || !conversation.members.some((id) => String(id) === String(userId))) {
      return res.status(403).send("Siz bu guruh a'zosi emassiz");
    }

    const messages = await Message.find({
      conversation: conversation._id,
      hiddenFor: { $ne: userId },
    })
      .sort({ createdAt: 1 })
      .limit(500)
      .populate("from", "firstName lastName avatar")
      .lean();

    res.send({ messages });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.post("/conversations/:id/messages", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { text } = req.body || {};
    const cleanText = String(text ?? "").trim();
    if (!cleanText) throw new Error("Xabar matnini kiriting");
    if (cleanText.length > 1000) throw new Error("Xabar 1000 belgidan oshmasligi kerak");

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.members.some((id) => String(id) === String(userId))) {
      return res.status(403).send("Siz bu guruh a'zosi emassiz");
    }
    if (conversation.type === "channel" && String(conversation.owner) !== String(userId)) {
      return res.status(403).send("Kanalga faqat egasi xabar yoza oladi");
    }

    const message = await Message.create({
      from: userId,
      conversation: conversation._id,
      text: cleanText,
    });
    await message.populate("from", "firstName lastName avatar");
    res.send({ message });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

const MEMBER_FIELDS = "firstName lastName username avatar role";


app.get("/conversations", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const conversations = await Conversation.find({ members: userId })
      .sort({ updatedAt: -1 })
      .populate("members", MEMBER_FIELDS)
      .populate("owner", MEMBER_FIELDS)
      .lean();

    res.send({ conversations });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

app.post("/conversations", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { name, type = "group", memberIds = [] } = req.body || {};
    const cleanName = String(name ?? "").trim();

    if (!cleanName) {
      throw new Error("Guruh yoki kanal nomini kiriting");
    }

    if (cleanName.length > 60) {
      throw new Error("Nom 60 belgidan oshmasligi kerak");
    }

    if (!["group", "channel"].includes(type)) {
      throw new Error("type 'group' yoki 'channel' bo'lishi kerak");
    }

    if (!Array.isArray(memberIds)) {
      throw new Error("memberIds ro'yxat bo'lishi kerak");
    }

    const ids = [...new Set(memberIds.map(String))].filter(
      (id) => id !== String(userId)
    );

    if (ids.length > 0) {
      const existingCount = await User.countDocuments({ _id: { $in: ids } });
      if (existingCount !== ids.length) {
        throw new Error("Ba'zi foydalanuvchilar topilmadi");
      }
    }

    const conversation = await Conversation.create({
      name: cleanName,
      type,
      owner: userId,
      members: [userId, ...ids],
    });

    await conversation.populate("members", MEMBER_FIELDS);

    res.send({ conversation });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.post("/conversations/:id/members", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const { memberIds = [] } = req.body || {};

    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).send("Guruh yoki kanal topilmadi");
    }

    if (String(conversation.owner) !== String(userId)) {
      return res.status(403).send("Foydalanuvchi qo'shish faqat egasiga ruxsat etilgan");
    }

    if (!Array.isArray(memberIds)) {
      throw new Error("memberIds ro'yxat bo'lishi kerak");
    }

    const ids = [...new Set(memberIds.map(String))];

    if (ids.length === 0) {
      throw new Error("Qo'shiladigan foydalanuvchilarni tanlang");
    }

    const existingCount = await User.countDocuments({ _id: { $in: ids } });
    if (existingCount !== ids.length) {
      throw new Error("Ba'zi foydalanuvchilar topilmadi");
    }

    conversation.members.addToSet(...ids);
    await conversation.save();
    await conversation.populate("members", MEMBER_FIELDS);

    res.send({ conversation });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.delete("/conversations/:id/members/:userId", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);
    const targetId = req.params.userId;

    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).send("Guruh yoki kanal topilmadi");
    }

    const isOwner = String(conversation.owner) === String(userId);
    const isSelf = String(userId) === String(targetId);

    if (!isOwner && !isSelf) {
      return res.status(403).send("Chiqarish faqat egasiga yoki o'zingizga ruxsat etilgan");
    }

    if (String(conversation.owner) === String(targetId)) {
      return res.status(400).send("Guruh yoki kanal egasini chiqarib bo'lmaydi");
    }

    conversation.members.pull(targetId);
    await conversation.save();
    await conversation.populate("members", MEMBER_FIELDS);

    res.send({ conversation });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

app.get("/login-history", async (req, res) => {
  try {
    const { userId } = getUserFromToken(req);

    const logins = await LoginLog.find({ user: userId })
      .sort({ loginAt: -1 })
      .limit(10)
      .lean();

    res.send({ logins });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

async function setup() {
  try {
    await connectToDatabase();

    await setupSmsCollection();
    await TypingStatus.createCollection().catch(() => {});

    await Promise.all([
      TypingStatus.syncIndexes(),
      LoginLog.syncIndexes(),
      TelegramLoginChallenge.syncIndexes(),
      FollowRequest.syncIndexes(),
      Conversation.syncIndexes(),
      User.syncIndexes(),
    ]);

    app.listen(7777, () => {
      console.log("Server is running on port 7777");
      if (TELEGRAM_TOKEN) {
        runPolling().catch((err) => console.error("[Telegram] Could not start polling:", err.message));
      } else {
        console.warn("[Telegram] Polling disabled: TELEGRAM_BOT_TOKEN is not configured");
      }
    });

  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exitCode = 1;
  }
}

setup();
