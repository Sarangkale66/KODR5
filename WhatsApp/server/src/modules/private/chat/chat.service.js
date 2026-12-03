import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import ChatRepo from "../../../repository/chat.repository.js";
import UserRepo from "../../../repository/user.repository.js";
import AppError from "../../../shared/error/app.error.js";
import NotFound from "../../../shared/error/notFound.error.js";

const buildInitials = (label) => {
    const parts = String(label || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "CH";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

const assertObjectId = (id, label) => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label}`, StatusCodes.BAD_REQUEST);
    }
};

export default class ChatService {
    constructor() {
        this.chatRepo = new ChatRepo();
        this.userRepo = new UserRepo();
    }

    async getUserChats(userId, query) {
        return await this.chatRepo.getUserChats(userId, query);
    }

    async searchUsersAndGroups(userId, query) {
        return await this.chatRepo.searchUsersAndGroups(userId, query);
    }

    async joinGroupChat(chatId, userId) {
        assertObjectId(chatId, "chatId");
        const chat = await this.chatRepo.joinGroupChat(chatId, userId);
        if (!chat) throw new NotFound("Group chat not found");
        return chat;
    }

    async createChat(userId, payload) {
        const { type } = payload;

        if (type === "user") {
            const { receiverId } = payload;
            assertObjectId(receiverId, "receiverId");

            if (String(userId) === String(receiverId)) {
                throw new AppError("Cannot create chat with yourself", StatusCodes.BAD_REQUEST);
            }

            const receiver = await this.userRepo.findById(receiverId);
            if (!receiver) throw new NotFound("Receiver user not found");

            const existingChat = await this.chatRepo.findDirectChat(userId, receiverId);
            if (existingChat) return existingChat;

            return await this.chatRepo.createDirectChat({
                userId,
                receiverId,
                initials: buildInitials(receiver.name),
            });
        }

        if (type === "group") {
            const { name, memberIds = [] } = payload;
            if (!name || !name.trim()) {
                throw new AppError("Group name is required", StatusCodes.BAD_REQUEST);
            }

            const uniqueMembers = Array.from(
                new Set([String(userId), ...memberIds.map(String)])
            );
            uniqueMembers.forEach((id) => assertObjectId(id, "memberId"));

            return await this.chatRepo.createGroupChat({
                name: name.trim(),
                memberIds: uniqueMembers,
                initials: buildInitials(name),
            });
        }

        throw new AppError("Chat type must be 'user' or 'group'", StatusCodes.BAD_REQUEST);
    }

    async getChatMessages(chatId, userId) {
        assertObjectId(chatId, "chatId");
        const chat = await this.chatRepo.findChatByIdForUser(chatId, userId);
        if (!chat) throw new NotFound("Chat not found");

        return await this.chatRepo.getChatMessages(chatId);
    }

    async sendMessage(chatId, userId, { text }) {
        assertObjectId(chatId, "chatId");
        if (!text || !text.trim()) {
            throw new AppError("Message text is required", StatusCodes.BAD_REQUEST);
        }

        const chat = await this.chatRepo.findChatByIdForUser(chatId, userId);
        if (!chat) throw new NotFound("Chat not found");

        let receiverId = null;
        if (chat.type === "user") {
            receiverId = chat.members.find((m) => String(m) !== String(userId)) || null;
        }

        return await this.chatRepo.createMessage({
            chatId,
            senderId: userId,
            receiverId,
            text: text.trim(),
        });
    }

    async markChatAsRead(chatId, userId) {
        assertObjectId(chatId, "chatId");
        const chat = await this.chatRepo.findChatByIdForUser(chatId, userId);
        if (!chat) throw new NotFound("Chat not found");

        return await this.chatRepo.markMessagesAsRead(chatId, userId);
    }
}
