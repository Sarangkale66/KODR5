import api from "../utils/axios.js";

export const getMe = () => api.get("/auth/me");