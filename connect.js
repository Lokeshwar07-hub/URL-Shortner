const mongoose = require("mongoose");
 
async function connectToMongoose(url) {
    const mongoUrl = url || process.env.MONGODB_URI;
    if (!mongoUrl) throw new Error("MONGODB_URI is required");
    if (mongoose.connection.readyState === 1) return mongoose.connection;
    if (!global.mongoConnectionPromise) {
        global.mongoConnectionPromise = mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 10000 })
            .catch((error) => { global.mongoConnectionPromise = null; throw error; });
    }
    return global.mongoConnectionPromise;
}
 
module.exports = { connectToMongoose };
