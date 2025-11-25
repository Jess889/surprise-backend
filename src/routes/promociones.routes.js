import express from "express";
import {
  getPromociones,
  createPromocion,
  getCupones,
  createCupon,
} from "../controllers/Promociones.controller.js";

const router = express.Router();

router.get("/promociones", getPromociones);
router.post("/promociones", createPromocion);

router.get("/cupones", getCupones);
router.post("/cupones", createCupon);

export default router;
