import jwt from "jsonwebtoken";
import env from "../config/env.js"
import UnAuthorize from "../shared/error/unAuthorize.error.js";

export const AuthMiddleware = (req, res, next) => {
    try {
        const accessToken = req.cookies.accessToken;
        const payload = jwt.verify(accessToken, env.ACCESS_TOKEN_SECRET);
        req.user = payload;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') throw new UnAuthorize("Access token expired");
        else throw new UnAuthorize("Access token expired");
    }
}