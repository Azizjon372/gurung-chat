const { Message } = require("./messageModel.js");

const SMS_COLLECTION = "smslar";

async function setupSmsCollection() {
  await Message.createCollection().catch((error) => {
    if (error && error.code !== 48) throw error;
  });

  await Message.syncIndexes();

  const count = await Message.estimatedDocumentCount();
  console.log(`SMS collection "${SMS_COLLECTION}" tayyor, ${count} ta sms bor`);
}

module.exports = { SMS_COLLECTION, setupSmsCollection };
