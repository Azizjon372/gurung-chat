const BASE = "http://localhost:7777";
const stamp = Date.now();

async function api(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  const text = await res.text();
  return { status: res.status, text };
}

const mkUser = (n) => ({
  firstName: `group${n}`,
  lastName: `test${n}`,
  email: `group_test_${stamp}_${n}@mail.com`,
  phoneNumber: `+9989${String(stamp).slice(-8)}${n}`,
  gender: n % 2 ? "male" : "female",
  password: "Test1234!",
});

async function main() {
  const users = [mkUser(1), mkUser(2), mkUser(3)];
  for (const u of users) {
    const r = await api("/signup", { method: "POST", body: JSON.stringify(u) });
    if (r.status !== 200) throw new Error(`signup ${r.status}: ${r.text}`);
  }
  console.log("signup ok");

  const login = await api("/login", {
    method: "POST",
    body: JSON.stringify({ email: users[0].email, password: users[0].password }),
  });
  if (login.status !== 200) throw new Error(`login ${login.status}: ${login.text}`);
  const { token } = JSON.parse(login.text);
  const auth = { Authorization: `Bearer ${token}` };
  console.log("login ok");

  const all = await api("/users", { headers: auth });
  const list = JSON.parse(all.text).users;
  const b = list.find((u) => u.username === undefined && u.email === undefined && false);
  const byName = (name) => list.find((u) => u.firstName === name.toLowerCase());
  const user2 = byName(users[1].firstName);
  const user3 = byName(users[2].firstName);
  if (!user2 || !user3) throw new Error("users not found in /users");
  console.log("users ok");

  const created = await api("/conversations", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ name: "Test guruh", type: "group", memberIds: [user2._id] }),
  });
  if (created.status !== 200) throw new Error(`create ${created.status}: ${created.text}`);
  const conv = JSON.parse(created.text).conversation;
  console.log("create ok", conv.type, "members:", conv.members.length);

  const emptyName = await api("/conversations", {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ name: "   ", type: "group", memberIds: [] }),
  });
  console.log("empty name blocked:", emptyName.status !== 200, `(${emptyName.text})`);

  const added = await api(`/conversations/${conv._id}/members`, {
    method: "POST",
    headers: auth,
    body: JSON.stringify({ memberIds: [user3._id] }),
  });
  if (added.status !== 200) throw new Error(`add ${added.status}: ${added.text}`);
  console.log("add ok, members:", JSON.parse(added.text).conversation.members.length);

  const removed = await api(`/conversations/${conv._id}/members/${user2._id}`, {
    method: "DELETE",
    headers: auth,
  });
  if (removed.status !== 200) throw new Error(`remove ${removed.status}: ${removed.text}`);
  console.log("remove ok, members:", JSON.parse(removed.text).conversation.members.length);

  const listRes = await api("/conversations", { headers: auth });
  console.log("list ok, count:", JSON.parse(listRes.text).conversations.length);

  // tozalash
  const mongoose = require("mongoose");
  require("dotenv").config();
  await mongoose.connect(process.env.MONGODB_URI || process.env.DATABASE_URL);
  const emails = users.map((u) => u.email);
  const ids = list.filter((u) => emails.includes(u.email)).map((u) => u._id);
  const r1 = await mongoose.connection.collection("users").deleteMany({ email: { $in: emails } });
  const r2 = await mongoose.connection.collection("conversations").deleteOne({ _id: new mongoose.Types.ObjectId(conv._id) });
  const r3 = await mongoose.connection.collection("loginlogs").deleteMany({ email: { $in: emails } });
  console.log("cleanup:", r1.deletedCount, r2.deletedCount, r3.deletedCount);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error("FAIL:", e.message);
  process.exitCode = 1;
});
