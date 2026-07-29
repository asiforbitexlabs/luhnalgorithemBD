"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose = __importStar(require("mongoose"));
const mailSender_js_1 = require("../utils/mailSender.js");
const emailVerificationTemplate_js_1 = require("../mails/emailVerificationTemplate.js");
async function sendVerificationEmail(email, otp) {
    try {
        await (0, mailSender_js_1.mailSender)(email, "Verification Email", (0, emailVerificationTemplate_js_1.emailTemplate)(otp));
        // console.log("Email sent successfully: ", mailResponse.response);
    }
    catch (error) {
        console.log("Error occurred while sending email: ", error);
        throw error;
    }
}
const OTPSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
    },
    otp: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 60 * 5,
    },
});
OTPSchema.post("save", async function (doc) {
    console.log("New document saved to database");
    try {
        await sendVerificationEmail(doc.email, doc.otp);
    }
    catch (error) {
        console.log("Error sending verification email:", error);
    }
});
const OTP = mongoose.model("OTP", OTPSchema);
exports.default = OTP;
