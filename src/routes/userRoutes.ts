import { Router } from "express";
import { signup, login, logout, sendotp } from "../controllers/userControllers.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/send-otp", sendotp);
router.post("/sendotp", sendotp); // Supporting both forms for compatibility

export default router;
