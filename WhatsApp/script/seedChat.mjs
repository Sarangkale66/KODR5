import path from "path";
import { fileURLToPath } from "url";
import dotenv from "../server/node_modules/dotenv/lib/main.js";
import mongoose from "../server/node_modules/mongoose/index.js";
import User from "../server/src/model/user.model.js";
import Group from "../server/src/model/group.model.js";
import Chat from "../server/src/model/chat.model.js";
import Message from "../server/src/model/message.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../server/.env") });

const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/WhatsApp";

const SEED_USERS = [
    { name: "Aarav Sharma", email: "aarav.sharma@seed.local" },
    { name: "Meera Nair", email: "meera.nair@seed.local" },
    { name: "Kabir Verma", email: "kabir.verma@seed.local" },
    { name: "Priya Patel", email: "priya.patel@seed.local" },
];

const getInitials = (name) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

async function upsertUser({ name, email }) {
    return await User.findOneAndUpdate(
        { email },
        { $set: { name, email } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
}

async function upsertGroup(name) {
    return await Group.findOneAndUpdate(
        { name },
        { $set: { name } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
}

async function upsertDirectChat(userA, userB) {
    const members = [userA._id, userB._id];
    const initials = getInitials(userB.name);

    const existing = await Chat.findOne({
        type: "user",
        members: { $all: members, $size: 2 },
    });

    if (existing) {
        return await Chat.findByIdAndUpdate(
            existing._id,
            { $set: { initials } },
            { returnDocument: "after" }
        );
    }

    return await Chat.create({ type: "user", members, initials });
}

async function upsertGroupChat(group, memberUsers) {
    const members = [group._id, ...memberUsers.map((u) => u._id)];
    const initials = getInitials(group.name);

    return await Chat.findOneAndUpdate(
        { type: "group", members: group._id },
        { $set: { type: "group", initials }, $setOnInsert: { members } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
}

async function upsertMessage({ chatId, senderId, receiverId = null, text, read_status = false }) {
    const msg = await Message.findOneAndUpdate(
        { ChatId: chatId, senderId, text },
        { $set: { ChatId: chatId, senderId, receiverId, text, read_status } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    await Chat.findByIdAndUpdate(chatId, { $set: { updatedAt: new Date() } });
    return msg;
}

const TARGET_USER_ID = "6b0d0a20e41c2a3be6d88de7";

async function seed() {
    await mongoose.connect(MONGO_URL);
    console.log("Connected to MongoDB:", MONGO_URL);

    // Prefer the specified user ID, otherwise fall back to any non-seed user
    const targetUser =
        (await User.findById(TARGET_USER_ID).lean()) ||
        (await User.findOne({ email: { $not: /@seed\.local$/ } }).lean());

    const seededUsers = [];
    for (const u of SEED_USERS) {
        seededUsers.push(await upsertUser(u));
    }

    const [aarav, meera, kabir, priya] = seededUsers;
    const primaryUser = targetUser || aarav;
    const directTargets = targetUser
        ? [aarav, meera, kabir]
        : [meera, kabir, priya];

    // Upsert direct chats
    const directChats = [];
    for (const target of directTargets) {
        const chat = await upsertDirectChat(primaryUser, target);
        directChats.push({ chat, target });
    }

    // Upsert groups & group chats
    const designGroup = await upsertGroup("Design & Frontend");
    const weekendGroup = await upsertGroup("Weekend Plan");

    const allGroupMembers = Array.from(
        new Map([primaryUser, ...seededUsers].map((u) => [String(u._id), u])).values()
    );

    const designChat = await upsertGroupChat(designGroup, allGroupMembers);
    const weekendChat = await upsertGroupChat(weekendGroup, [
        primaryUser,
        aarav,
        meera,
    ]);

    // Upsert sample messages for direct chats
    await upsertMessage({
        chatId: directChats[0].chat._id,
        senderId: directChats[0].target._id,
        receiverId: primaryUser._id,
        text: "Hey, did you check the latest build?",
        read_status: false,
    });

    await upsertMessage({
        chatId: directChats[1].chat._id,
        senderId: directChats[1].target._id,
        receiverId: primaryUser._id,
        text: "Sounds good, let's sync after lunch.",
        read_status: true,
    });

    await upsertMessage({
        chatId: directChats[2].chat._id,
        senderId: primaryUser._id,
        receiverId: directChats[2].target._id,
        text: "Sent you the notes on email.",
        read_status: true,
    });

    // Upsert sample messages for group chats
    await upsertMessage({
        chatId: designChat._id,
        senderId: priya._id,
        text: "Updated the spacing on the login card",
        read_status: false,
    });

    await upsertMessage({
        chatId: weekendChat._id,
        senderId: aarav._id,
        text: "Saturday 6 PM works for everyone?",
        read_status: false,
    });

    console.log("Seed complete:");
    console.log(`- Users upserted: ${seededUsers.length} (primary: ${primaryUser.email})`);
    console.log(`- Direct chats upserted: ${directChats.length}`);
    console.log(`- Group chats upserted: 2 (${designGroup.name}, ${weekendGroup.name})`);
    console.log("- Messages upserted: 5");
}

seed()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
