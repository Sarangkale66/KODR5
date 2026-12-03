import { StatusCodes } from "http-status-codes";
import { buildSuccessResponse } from "../../../shared/utils/buildSuccessResponse.js";
import ChatService from "./chat.service.js";

export default class ChatController {
    constructor() {
        this.chatService = new ChatService();
    }

    async getChats(req, res) {
        const { type, search } = req.query;
        const chats = await this.chatService.getUserChats(req.user._id, { type, search });
        return buildSuccessResponse(res, "Chats fetched successfully", chats);
    }

    async search(req, res) {
        const { type, search } = req.query;
        const results = await this.chatService.searchUsersAndGroups(req.user._id, { type, search });
        return buildSuccessResponse(res, "Search results fetched successfully", results);
    }

    async joinGroup(req, res) {
        const chat = await this.chatService.joinGroupChat(req.params.chatId, req.user._id);
        return buildSuccessResponse(res, "Joined group successfully", chat);
    }

    async createChat(req, res) {
        const chat = await this.chatService.createChat(req.user._id, req.body);
        return buildSuccessResponse(res, "Chat created successfully", chat, StatusCodes.CREATED);
    }

    async getMessages(req, res) {
        const messages = await this.chatService.getChatMessages(req.params.chatId, req.user._id);
        return buildSuccessResponse(res, "Messages fetched successfully", messages);
    }

    async sendMessage(req, res) {
        const message = await this.chatService.sendMessage(
            req.params.chatId,
            req.user._id,
            req.body
        );
        return buildSuccessResponse(res, "Message sent successfully", message, StatusCodes.CREATED);
    }

    async markAsRead(req, res) {
        await this.chatService.markChatAsRead(req.params.chatId, req.user._id);
        return buildSuccessResponse(res, "Messages marked as read");
    }
}
