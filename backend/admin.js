const { User } = require("../models/userModle");
const { LoginLog } = require("../models/loginLogModel");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./jwt-config");

async function getAdmin(req) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) {
    const error = new Error("Token required");
    error.status = 401;
    throw error;
  }

  const { userId } = jwt.verify(token, JWT_SECRET);
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  if (user.role !== "admin") {
    const error = new Error("Admin access required");
    error.status = 403;
    throw error;
  }
  return user;
}

function respondError(res, error) {
  res.status(error.status || 401).send(error.message);
}

async function listUsers(req, res) {
  try {
    await getAdmin(req);
    const users = await User.find()
      .select("_id firstName lastName username avatar role about gender phoneNumber skills telegram google followers following")
      .sort({ firstName: 1 })
      .lean();
    res.send({ users });
  } catch (error) {
    respondError(res, error);
  }
}

async function loginHistory(req, res) {
  try {
    await getAdmin(req);
    const logins = await LoginLog.find()
      .sort({ loginAt: -1 })
      .limit(200)
      .lean();
    res.send({ logins });
  } catch (error) {
    respondError(res, error);
  }
}

async function getStats(req, res) {
  try {
    await getAdmin(req);
    const [users, logins] = await Promise.all([
      User.countDocuments(),
      LoginLog.countDocuments(),
    ]);
    res.send({ users, logins });
  } catch (error) {
    respondError(res, error);
  }
}

module.exports = { listUsers, loginHistory, getStats };
