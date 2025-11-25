import { Router } from "express";
import { isAuthenticatedMobile } from "../middleware/auth.mobile.js";
import {
  getResumenRapido,
  exportVentasHoyCSV,
  exportInventarioExcel,
  exportResumenSemanalPDF,
  getVentasPeriodo,
  getInventario,
  getTopProductos,
  getFinanciero,
  getUltimasExportaciones,
  downloadExport,
} from "../controllers/ReportesMobile.controller.js";

const router = Router();

router.use(isAuthenticatedMobile);
router.get("/resumen-rapido", getResumenRapido);

// Exportación rápida
router.get("/export/ventas-hoy.csv", exportVentasHoyCSV);
router.get("/export/inventario.xlsx", exportInventarioExcel);
router.get("/export/resumen-semanal.pdf", exportResumenSemanalPDF);

// Reportes detallados
router.get("/ventas", getVentasPeriodo); 
router.get("/inventario", getInventario); 
router.get("/top-productos", getTopProductos); 
router.get("/financiero", getFinanciero);
router.get("/exports/latest", getUltimasExportaciones);
router.get("/exports/download/:id", downloadExport);

export default router;
