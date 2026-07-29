"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendotp = exports.logout = exports.login = exports.signup = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const user_js_1 = __importDefault(require("../models/user.js"));
const OTP_js_1 = __importDefault(require("../models/OTP.js"));
// Helper to generate JWT
const generateToken = (id) => {
    return jsonwebtoken_1.default.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: "30d",
    });
};
const signup = async (req, res) => {
    const { name, email, password, otp } = req.body;
    try {
        // Input validation
        if (!name || !email || !password || !otp) {
            return res.status(400).json({
                success: false,
                message: "Name, email, password, and OTP are required",
            });
        }
        // Check if user already exists
        const userExists = await user_js_1.default.findOne({ email });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: "User already exists",
            });
        }
        // Find the latest OTP record for this email
        const recentOtp = await OTP_js_1.default.findOne({ email }).sort({ createdAt: -1 });
        if (!recentOtp) {
            return res.status(400).json({
                success: false,
                message: "No OTP found or validation code has expired. Please request a new OTP.",
            });
        }
        // Compare the provided OTP with the stored OTP
        if (recentOtp.otp !== otp) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP. Please try again.",
            });
        }
        // Delete the used OTP record
        await OTP_js_1.default.deleteOne({ _id: recentOtp._id });
        // Create new user (password is auto-hashed in user.ts pre-save hook)
        const user = await user_js_1.default.create({
            name,
            email,
            password,
        });
        if (user) {
            const token = generateToken(user._id.toString());
            // Set secure HTTP-only cookie
            res.cookie("jwt", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
                path: "/",
            });
            res.status(201).json({
                success: true,
                message: "User created successfully",
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                },
                token: token,
            });
        }
        else {
            res.status(400).json({
                success: false,
                message: "Invalid user data",
            });
        }
    }
    catch (error) {
        console.error("Signup error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error during signup",
            error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }
};
exports.signup = signup;
const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        // Input validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }
        // Explicitly select password because select: false was set in model
        const user = await user_js_1.default.findOne({ email }).select("+password");
        if (user && (await user.comparePassword(password))) {
            const token = generateToken(user._id.toString());
            // Set secure HTTP-only cookie
            res.cookie("jwt", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
                path: "/",
            });
            res.status(200).json({
                success: true,
                message: "Login successful",
                user: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                },
                token: token,
            });
        }
        else {
            res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }
    }
    catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error during login",
            error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }
};
exports.login = login;
const logout = async (_req, res) => {
    try {
        // Clear cookie
        res.clearCookie("jwt", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
        });
        // Clear legacy token cookie if it exists
        res.clearCookie("token", {
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
        });
        res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });
    }
    catch (error) {
        console.error("Logout error:", error);
        res.status(500).json({
            success: false,
            message: "Error during logout",
            error: process.env.NODE_ENV === "development" ? error.message : undefined,
        });
    }
};
exports.logout = logout;
const sendotp = async (req, res) => {
    try {
        const { email } = req.body;
        // --- Input Validation ---
        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }
        console.log("Sending OTP to email:", email);
        // --- Check for Existing User ---
        const checkUserPresent = await user_js_1.default.findOne({ email });
        if (checkUserPresent) {
            return res.status(401).json({
                success: false,
                message: "User is Already Registered",
            });
        }
        // --- Generate Unique OTP ---
        // Generate a secure 6-digit OTP using crypto
        let otp = crypto_1.default.randomInt(100000, 1000000).toString();
        console.log("Generated secure OTP:", otp);
        // Check if OTP already exists (ensure uniqueness)
        let result = await OTP_js_1.default.findOne({ otp: otp });
        while (result) {
            otp = crypto_1.default.randomInt(100000, 1000000).toString();
            result = await OTP_js_1.default.findOne({ otp: otp });
        }
        console.log("Unique OTP generated:", otp);
        // --- Save OTP to Database (triggers post-save hook to send email) ---
        const otpPayload = { email, otp };
        const otpBody = await OTP_js_1.default.create(otpPayload);
        console.log("OTP saved to database:", otpBody);
        // --- Success Response ---
        res.status(200).json({
            success: true,
            message: "OTP Sent Successfully",
        });
    }
    catch (error) {
        // --- Error Handling ---
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
        console.error("SendOTP error:", errorMessage);
        console.error("Full error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to send OTP. Please try again.",
            error: errorMessage,
        });
    }
};
exports.sendotp = sendotp;
