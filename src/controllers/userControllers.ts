import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/user.js";
import OTP from "../models/OTP.js";

// Helper to generate JWT
const generateToken = (id: string) => {
  return jwt.sign({ id }, process.env.JWT_SECRET as string, {
    expiresIn: "30d",
  });
};

interface SendOtpRequestBody {
  email: string;
}

export const signup = async (req: Request, res: Response): Promise<any> => {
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
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // Find the latest OTP record for this email
    const recentOtp = await OTP.findOne({ email }).sort({ createdAt: -1 });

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
    await OTP.deleteOne({ _id: recentOtp._id });

    // Create new user (password is auto-hashed in user.ts pre-save hook)
    const user = await User.create({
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
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid user data",
      });
    }
  } catch (error: any) {
    console.error("Signup error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during signup",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

export const login = async (req: Request, res: Response): Promise<any> => {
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
    const user = await User.findOne({ email }).select("+password");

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
    } else {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
  } catch (error: any) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error during login",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

export const logout = async (_req: Request, res: Response): Promise<any> => {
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
  } catch (error: any) {
    console.error("Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Error during logout",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

export const sendotp = async (
  req: Request<any, any, SendOtpRequestBody>,
  res: Response
): Promise<any> => {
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
    const checkUserPresent = await User.findOne({ email });

    if (checkUserPresent) {
      return res.status(401).json({
        success: false,
        message: "User is Already Registered",
      });
    }

    // --- Generate Unique OTP ---
    // Generate a secure 6-digit OTP using crypto
    let otp: string = crypto.randomInt(100000, 1000000).toString();

    console.log("Generated secure OTP:", otp);

    // Check if OTP already exists (ensure uniqueness)
    let result = await OTP.findOne({ otp: otp });

    while (result) {
      otp = crypto.randomInt(100000, 1000000).toString();
      result = await OTP.findOne({ otp: otp });
    }

    console.log("Unique OTP generated:", otp);

    // --- Save OTP to Database (triggers post-save hook to send email) ---
    const otpPayload = { email, otp };
    const otpBody = await OTP.create(otpPayload);

    console.log("OTP saved to database:", otpBody);

    // --- Success Response ---
    res.status(200).json({
      success: true,
      message: "OTP Sent Successfully",
    });
  } catch (error) {
    // --- Error Handling ---
    const errorMessage =
      error instanceof Error ? error.message : "An unknown error occurred";

    console.error("SendOTP error:", errorMessage);
    console.error("Full error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send OTP. Please try again.",
      error: errorMessage,
    });
  }
};