import mongoose from "mongoose";
import Chat from "../model/chat.model.js";
import Group from "../model/group.model.js";
import Message from "../model/message.model.js";
import User from "../model/user.model.js";

const toObjectId = (id) => new mongoose.Types.ObjectId(id);
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default class ChatRepo {
    /**
     * Fetch all direct and group chats for the logged-in user
     * using a MongoDB aggregation pipeline (for SlideBar).
     */
    async getUserChats(userId, { type, search } = {}) {
        const userObjectId = toObjectId(userId);

        const matchStage = {
            members: userObjectId,
        };

        if (type === "user" || type === "group") {
            matchStage.type = type;
        }

        // Step 1: Sirf wahi chats filter karo jinme logged-in user member hai (aur optional type filter lagao).
        const filterUserChatsStage = { $match: matchStage };

        // Step 2: `members` array ke IDs se `users` collection se member users ka name aur email fetch karo.
        const lookupUsersStage = {
            $lookup: {
                from: "users",
                localField: "members",
                foreignField: "_id",
                pipeline: [{ $project: { name: 1, email: 1 } }],
                as: "userMembers",
            },
        };

        // Step 3: `members` array ke IDs se `groups` collection se group ka name fetch karo (agar group chat ho).
        const lookupGroupsStage = {
            $lookup: {
                from: "groups",
                localField: "members",
                foreignField: "_id",
                pipeline: [{ $project: { name: 1 } }],
                as: "groupInfo",
            },
        };

        // Step 4: `messages` collection se har chat ka sabse latest message aur uske sender ka naam lao.
        const lookupLastMessageStage = {
            $lookup: {
                from: "messages",
                let: { chatId: "$_id" },
                pipeline: [
                    { $match: { $expr: { $eq: ["$ChatId", "$$chatId"] } } },
                    { $sort: { createdAt: -1 } },
                    { $limit: 1 },
                    {
                        $lookup: {
                            from: "users",
                            localField: "senderId",
                            foreignField: "_id",
                            pipeline: [{ $project: { name: 1 } }],
                            as: "sender",
                        },
                    },
                    {
                        $addFields: {
                            senderName: { $arrayElemAt: ["$sender.name", 0] },
                        },
                    },
                    {
                        $project: {
                            text: 1,
                            senderName: 1,
                            createdAt: 1,
                        },
                    },
                ],
                as: "lastMessageDoc",
            },
        };

        // Step 5: Har chat ke unread messages count karo jo doosre users ne bheje hain aur `read_status: false` hain.
        const lookupUnreadCountStage = {
            $lookup: {
                from: "messages",
                let: { chatId: "$_id" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$ChatId", "$$chatId"] },
                                    { $eq: ["$read_status", false] },
                                    { $ne: ["$senderId", userObjectId] },
                                ],
                            },
                        },
                    },
                    { $count: "count" },
                ],
                as: "unreadDoc",
            },
        };

        // Step 6: Lookup arrays me se single objects (otherUser, groupDoc, latestMessage, unread count) extract karo.
        const extractFieldsStage = {
            $addFields: {
                otherUser: {
                    $arrayElemAt: [
                        {
                            $filter: {
                                input: "$userMembers",
                                as: "member",
                                cond: { $ne: ["$$member._id", userObjectId] },
                            },
                        },
                        0,
                    ],
                },
                groupDoc: { $arrayElemAt: ["$groupInfo", 0] },
                latestMessage: { $arrayElemAt: ["$lastMessageDoc", 0] },
                unread: {
                    $ifNull: [{ $arrayElemAt: ["$unreadDoc.count", 0] }, 0],
                },
            },
        };

        // Step 7: Final UI fields (`name`, `lastMessage`, `lastSender`, `time`) chat type ke hisaab se format karo.
        const formatChatFieldsStage = {
            $addFields: {
                name: {
                    $cond: {
                        if: { $eq: ["$type", "group"] },
                        then: { $ifNull: ["$groupDoc.name", "Unnamed Group"] },
                        else: { $ifNull: ["$otherUser.name", "Unknown User"] },
                    },
                },
                lastMessage: { $ifNull: ["$latestMessage.text", ""] },
                lastSender: {
                    $cond: {
                        if: { $eq: ["$type", "group"] },
                        then: { $ifNull: ["$latestMessage.senderName", null] },
                        else: null,
                    },
                },
                time: { $ifNull: ["$latestMessage.createdAt", "$updatedAt"] },
            },
        };

        const pipeline = [
            filterUserChatsStage,
            lookupUsersStage,
            lookupGroupsStage,
            lookupLastMessageStage,
            lookupUnreadCountStage,
            extractFieldsStage,
            formatChatFieldsStage,
        ];

        // Step 8 (Optional): Agar search query di hai to chat `name` par case-insensitive regex filter lagao.
        if (search && search.trim()) {
            pipeline.push({
                $match: {
                    name: { $regex: search.trim(), $options: "i" },
                },
            });
        }

        // Step 9: Chats ko latest message time ke hisaab se descending sort karo.
        const sortByLatestStage = { $sort: { time: -1 } };

        // Step 10: Sirf SlideBar UI ke liye zaroori fields return karo aur extra lookup arrays hata do.
        const projectFinalStage = {
            $project: {
                _id: 1,
                type: 1,
                name: 1,
                initials: 1,
                lastMessage: 1,
                lastSender: 1,
                time: 1,
                unread: 1,
                membersCount: { $size: "$userMembers" },
            },
        };

        pipeline.push(sortByLatestStage, projectFinalStage);

        return await Chat.aggregate(pipeline);
    }

    async findDirectChat(userId, receiverId) {
        return await Chat.findOne({
            type: "user",
            members: { $all: [toObjectId(userId), toObjectId(receiverId)] },
        }).lean();
    }

    async createDirectChat({ userId, receiverId, initials }) {
        return await Chat.create({
            type: "user",
            members: [toObjectId(userId), toObjectId(receiverId)],
            initials,
        });
    }

    async createGroupChat({ name, memberIds, initials }) {
        const group = await Group.create({ name });
        const chat = await Chat.create({
            type: "group",
            members: [group._id, ...memberIds.map(toObjectId)],
            initials,
        });
        return { group, chat };
    }

    async findChatByIdForUser(chatId, userId) {
        return await Chat.findOne({
            _id: toObjectId(chatId),
            members: toObjectId(userId),
        }).lean();
    }

    async getChatMessages(chatId) {
        return await Message.find({ ChatId: toObjectId(chatId) })
            .populate("senderId", "name email")
            .sort({ createdAt: 1 })
            .lean();
    }

    async createMessage({ chatId, senderId, receiverId = null, text }) {
        const message = await Message.create({
            ChatId: toObjectId(chatId),
            senderId: toObjectId(senderId),
            receiverId: receiverId ? toObjectId(receiverId) : null,
            text,
        });

        await Chat.findByIdAndUpdate(chatId, { $set: { updatedAt: new Date() } });
        return await message.populate("senderId", "name email");
    }

    async markMessagesAsRead(chatId, userId) {
        return await Message.updateMany(
            {
                ChatId: toObjectId(chatId),
                senderId: { $ne: toObjectId(userId) },
                read_status: false,
            },
            { $set: { read_status: true } }
        );
    }

    /**
     * Search all users and groups across MongoDB by name/email.
     */
    async searchUsersAndGroups(currentUserId, { type = "all", search = "" } = {}) {
        const userObjectId = toObjectId(currentUserId);
        const query = search.trim();
        const regex = query ? new RegExp(escapeRegex(query), "i") : null;

        const results = [];

        if (type === "all" || type === "user") {
            const userFilter = { _id: { $ne: userObjectId } };
            if (regex) {
                userFilter.$or = [{ name: regex }, { email: regex }];
            }

            const users = await User.find(userFilter)
                .select("_id name email")
                .limit(20)
                .lean();

            for (const user of users) {
                const parts = String(user.name || "").trim().split(/\s+/).filter(Boolean);
                const initials =
                    parts.length > 1
                        ? (parts[0][0] + parts[1][0]).toUpperCase()
                        : (parts[0] || "US").slice(0, 2).toUpperCase();

                results.push({
                    _id: user._id,
                    type: "user",
                    name: user.name,
                    email: user.email,
                    initials,
                });
            }
        }

        if (type === "all" || type === "group") {
            const groupPipeline = [];
            if (regex) {
                groupPipeline.push({ $match: { name: regex } });
            }
            groupPipeline.push(
                {
                    $lookup: {
                        from: "chats",
                        let: { groupId: "$_id" },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$type", "group"] },
                                            { $in: ["$$groupId", "$members"] },
                                        ],
                                    },
                                },
                            },
                            { $limit: 1 },
                        ],
                        as: "chatDoc",
                    },
                },
                { $unwind: "$chatDoc" },
                {
                    $project: {
                        _id: "$chatDoc._id",
                        groupId: "$_id",
                        type: { $literal: "group" },
                        name: 1,
                        initials: "$chatDoc.initials",
                        membersCount: {
                            $max: [{ $subtract: [{ $size: "$chatDoc.members" }, 1] }, 0],
                        },
                    },
                },
                { $limit: 20 }
            );

            const groups = await Group.aggregate(groupPipeline);
            results.push(...groups);
        }

        return results;
    }

    async joinGroupChat(chatId, userId) {
        return await Chat.findOneAndUpdate(
            { _id: toObjectId(chatId), type: "group" },
            { $addToSet: { members: toObjectId(userId) } },
            { returnDocument: "after" }
        ).lean();
    }
}
