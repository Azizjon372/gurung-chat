const mongoose = require("mongoose");
const { connectToDatabase } = require("../database/database.js");
const { FollowRequest } = require("./followRequestModel.js");

async function main() {
  await connectToDatabase();

  await FollowRequest.createCollection();
  await FollowRequest.syncIndexes();

  const db = mongoose.connection.db;
  const oldCollection = await db
    .listCollections({ name: "followrequests" })
    .toArray();

  if (oldCollection.length > 0) {
    const oldCount = await db.collection("followrequests").countDocuments();

    if (oldCount === 0) {
      await db.collection("followrequests").drop();
      console.log("eski 'followrequests' collection o'chirildi");
    } else {
      console.log(
        "'followrequests' ichida " +
          oldCount +
          " ta document bor, o'chirilmadi"
      );
    }
  }

  const collections = await db.listCollections().toArray();

  console.log(
    "Collections:",
    collections.map((c) => c.name).join(", ")
  );

  await mongoose.connection.close();
}

main().catch((error) => {
  console.error("Xatolik:", error.message);
  process.exit(1);
});
