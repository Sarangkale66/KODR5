import "dotenv/config"
import mongoose from "mongoose";

async function connectMongo() {
    await mongoose.connect(process.env.MONGODB_URL)
    console.log("✅ mongo connected")
}

export default connectMongo;