import { Router } from "express";
import { loginMobile, meMobile } from "../controllers/AuthMobile.controller.js";
import { isAuthenticatedMobile } from "../middleware/auth.mobile.js";

const router = Router();

router.post("/login", loginMobile);
router.get("/me", isAuthenticatedMobile, meMobile);

export default router;
