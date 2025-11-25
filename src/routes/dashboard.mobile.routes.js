import { Router } from "express";
import { getDashboardData } from "../controllers/DashboardMobile.controller.js";
import { isAuthenticatedMobile } from "../middleware/auth.mobile.js";

const router = Router();

router.get("/", isAuthenticatedMobile, getDashboardData);

export default router;
