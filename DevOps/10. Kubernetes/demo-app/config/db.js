import mongoose from "mongoose";

async function connect() {
    await mongoose.connect("mongodb://mongodb-service:27017/test")
    console.log("Mongo DB Connected")
}

export default connect