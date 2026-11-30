import axios from "axios";
import { BACKEND_URL } from "./env.js";

const axiosInstance = axios.create({
    baseURL: BACKEND_URL,
    withCredentials: true // for cookies
});

// Access Token Logic
axiosInstance.interceptors.response = () => {

}

export default axiosInstance;