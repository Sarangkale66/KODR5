import express from "express";
import { AuthMiddleware } from "../../../middleware/auth.middleware.js";
import asyncHandler from "../../../shared/utils/asyncHandler.js";
import ChatController from "./chat.controller.js";

const chatController = new ChatController();
const router = express.Router();

router.use(AuthMiddleware);

router.get("/", asyncHandler(chatController.getChats.bind(chatController)));
router.get("/search", asyncHandler(chatController.search.bind(chatController)));
router.post("/", asyncHandler(chatController.createChat.bind(chatController)));
router.post("/group/:chatId/join", asyncHandler(chatController.joinGroup.bind(chatController)));
router.get("/:chatId/messages", asyncHandler(chatController.getMessages.bind(chatController)));
router.post("/:chatId/messages", asyncHandler(chatController.sendMessage.bind(chatController)));
router.patch("/:chatId/read", asyncHandler(chatController.markAsRead.bind(chatController)));

export default router;
