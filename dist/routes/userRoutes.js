"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userControllers_js_1 = require("../controllers/userControllers.js");
const router = (0, express_1.Router)();
router.post("/signup", userControllers_js_1.signup);
router.post("/login", userControllers_js_1.login);
router.post("/logout", userControllers_js_1.logout);
router.post("/send-otp", userControllers_js_1.sendotp);
router.post("/sendotp", userControllers_js_1.sendotp); // Supporting both forms for compatibility
exports.default = router;
