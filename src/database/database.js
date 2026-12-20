const mongoose = require('mongoose');
const fs = require('node:fs');

if (fs.existsSync('.env')) {
    process.loadEnvFile('.env');
}

const DATABASE_URL = process.env.MONGODB_URI || process.env.DATABASE_URL;

async function connectToDatabase() {
    if (!DATABASE_URL) {
        throw new Error('MONGODB_URI (yoki DATABASE_URL) .env faylida sozlanmagan');
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    await mongoose.connect(DATABASE_URL, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 20,
    });
    console.log('database connected successfully');
    return mongoose.connection;
}
module.exports = { connectToDatabase };
