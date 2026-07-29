"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const connectDB = async () => {
    const connectionString = process.env.MONGO_URI;
    if (!connectionString) {
        console.error("FATAL ERROR: MONGO_URI is not defined in environment variables.");
        process.exit(1);
    }
    try {
        const conn = await mongoose_1.default.connect(connectionString);
        // Log successful connection details
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    }
    catch (error) {
        // Log error details and exit process on failure
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};
exports.default = connectDB;
