import { Router } from "express";
import { getInventoryMobile } from "../controllers/InventoryMobile.controller.js";
import { isAuthenticatedMobile } from "../middleware/auth.mobile.js";

const router = Router();

router.get("/", isAuthenticatedMobile, getInventoryMobile);

export default router;
