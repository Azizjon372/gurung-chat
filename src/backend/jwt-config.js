const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || Buffer.byteLength(JWT_SECRET) < 32) {
  throw new Error("JWT_SECRET muhit o'zgaruvchisi kamida 32 bayt bo'lishi kerak");
}

module.exports = { JWT_SECRET };
