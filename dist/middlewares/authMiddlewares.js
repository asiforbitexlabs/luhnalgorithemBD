"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Auth = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const dotenv_1 = __importDefault(require("dotenv"));
const user_js_1 = __importDefault(require("../models/user.js"));
dotenv_1.default.config();
const Auth = async (req, res, next) => {
    try {
        let token = null;
        // Check for token in cookies (priority order: jwt, token)
        if (req.cookies && req.cookies.jwt) {
            token = req.cookies.jwt;
        }
        else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }
        else if (req.header("Authorization")) {
            const authHeader = req.header("Authorization");
            if (authHeader && authHeader.startsWith("Bearer ")) {
                token = authHeader.replace("Bearer ", "");
            }
        }
        else if (req.body && req.body.token) {
            token = req.body.token;
        }
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access Denied. No authentication token provided.",
            });
        }
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error("JWT_SECRET is not set in environment variables.");
            return res.status(500).json({
                success: false,
                message: "Server configuration error.",
            });
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
            const user = await user_js_1.default.findById(decoded.id).select("-password");
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "User not found. Token is invalid.",
                });
            }
            req.user = decoded;
            req.userDetails = user;
            next();
        }
        catch (error) {
            if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
                return res.status(401).json({
                    success: false,
                    message: "Token has expired. Please login again.",
                });
            }
            else if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid token. Authentication failed.",
                });
            }
            else {
                return res.status(401).json({
                    success: false,
                    message: "Token verification failed.",
                });
            }
        }
    }
    catch (error) {
        console.error("Auth Middleware Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error during authentication.",
        });
    }
};
exports.Auth = Auth;
