const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pg_finder';

async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI, {
            // useNewUrlParser and useUnifiedTopology are defaults in modern Mongoose
        });
        console.log('MongoDB connection established successfully.');
    } catch (error) {
        console.error('Unable to connect to MongoDB:', error);
        throw error;
    }
}

module.exports = { connectDB };


