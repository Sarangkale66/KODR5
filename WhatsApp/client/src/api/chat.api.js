import api from "../utils/axios.js";

export const getChats = (params = {}) => api.get("/chat", { params });

export const searchUsersAndGroups = (params = {}) => api.get("/chat/search", { params });

export const createChat = (payload) => api.post("/chat", payload);

export const joinGroupChat = (chatId) => api.post(`/chat/group/${chatId}/join`);

export const getChatMessages = (chatId) => api.get(`/chat/${chatId}/messages`);

export const sendMessage = (chatId, text) => api.post(`/chat/${chatId}/messages`, { text });

export const markChatAsRead = (chatId) => api.patch(`/chat/${chatId}/read`);
