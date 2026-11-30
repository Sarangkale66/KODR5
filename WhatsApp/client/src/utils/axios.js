import axios from "axios";
import { BACKEND_URL } from "./env.js";

const axiosInstance = axios.create({
    baseURL: BACKEND_URL,
    withCredentials: true // sends cookies automatically with every request
});

axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const errMessage = error.response?.data?.message;
        const success = error.response?.data?.success;

        const redirectToLogin = () => {
            if (window.location.pathname !== "/") {
                window.location.href = "/";
            }
        };

        if (success) return Promise.reject(error);

        switch (errMessage) {
            case 'Access token expired':
                if (originalRequest._retry) break;
                originalRequest._retry = true;

                try {
                    await axios.get(`${BACKEND_URL}/api/auth/refreshToken`, { withCredentials: true });
                    return axiosInstance(originalRequest);
                } catch (err) {
                    redirectToLogin();
                    return Promise.reject(err);
                }

            case "Refresh token expired":
                redirectToLogin();
                break;
        }

        return Promise.reject(error);
    }
)

export default axiosInstance;
