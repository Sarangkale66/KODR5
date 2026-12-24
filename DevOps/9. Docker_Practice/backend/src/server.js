import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import mongoose from "mongoose";
import os from "node:os";
import { createClient } from "redis";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongodb:27017/appdb";
const REDIS_URL = process.env.REDIS_URL || "redis://redis:6379";
const SFU_URL = (process.env.SFU_URL || "http://sfu:7880").replace(/\/+$/, "");
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || "devkey";
const LIVEKIT_API_SECRET =
  process.env.LIVEKIT_API_SECRET || "secret_livekit_key_1234567890123456";

app.use(cors());
app.use(express.json());

// MongoDB Schema
const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true }
);
const Room = mongoose.model("Room", roomSchema);

// Redis Client
const redisClient = createClient({ url: REDIS_URL });
redisClient.on("error", (err) => console.error("[Redis] Error:", err.message));

// LiveKit SFU RoomService Client
const roomService = new RoomServiceClient(
  SFU_URL,
  LIVEKIT_API_KEY,
  LIVEKIT_API_SECRET
);

async function checkSfuHealth() {
  try {
    await roomService.listRooms();
    return "connected";
  } catch {
    return "disconnected";
  }
}

app.get("/api/health", async (_req, res) => {
  const mongoState = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  const redisState = redisClient.isReady ? "connected" : "disconnected";
  const sfuState = await checkSfuHealth();

  res.json({
    status: "ok",
    host: os.hostname(),
    mongo: mongoState,
    redis: redisState,
    sfu: sfuState,
  });
});

app.get("/health", (_req, res) => res.redirect("/api/health"));

app.get("/api/rooms", async (_req, res) => {
  try {
    if (redisClient.isReady) {
      const cached = await redisClient.get("rooms:list");
      if (cached) {
        return res.json({ source: "redis-cache", rooms: JSON.parse(cached) });
      }
    }

    const rooms = await Room.find().sort({ createdAt: -1 }).lean();

    if (redisClient.isReady) {
      await redisClient.setEx("rooms:list", 30, JSON.stringify(rooms));
    }

    res.json({ source: "mongodb", rooms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms", async (req, res) => {
  try {
    const name = (req.body?.name || "").trim();
    if (!name) {
      return res.status(400).json({ error: "Room name is required" });
    }

    let room = await Room.findOne({ name });
    if (!room) {
      room = await Room.create({ name });
    }

    try {
      await roomService.createRoom({ name, emptyTimeout: 600, maxParticipants: 20 });
    } catch (err) {
      console.warn("[Backend] SFU createRoom note:", err.message);
    }

    if (redisClient.isReady) {
      await redisClient.del("rooms:list");
    }

    res.status(201).json({ room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/rooms/:name/token", async (req, res) => {
  try {
    const roomName = (req.params.name || "").trim();
    const participantName =
      (req.body?.participantName || "").trim() ||
      `user-${Math.floor(Math.random() * 9000 + 1000)}`;

    if (!roomName) {
      return res.status(400).json({ error: "Room name is required" });
    }

    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: `${participantName}-${Date.now()}`,
      name: participantName,
      ttl: "2h",
    });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();
    res.json({ token, roomName, participantName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function connectWithRetry(name, connectFn, maxRetries = 15, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await connectFn();
      console.log(`[${name}] Connected!`);
      return;
    } catch (err) {
      console.warn(`[${name}] Waiting (${attempt}/${maxRetries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error(`[${name}] Could not connect after ${maxRetries} attempts.`);
}

async function start() {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Backend] Listening on http://0.0.0.0:${PORT}`);
  });

  await Promise.all([
    connectWithRetry("MongoDB", () => mongoose.connect(MONGO_URI)),
    connectWithRetry("Redis", async () => {
      if (!redisClient.isOpen) {
        await redisClient.connect();
      }
    }),
  ]);
}

start();
