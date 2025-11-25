import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mobileAuthRouter from "./routes/auth.mobile.routes.js";
import mobileDashboardRouter from "./routes/dashboard.mobile.routes.js";
import mobileInventoryRouter from "./routes/inventory.mobile.routes.js";
import promocionesRoutes from "./routes/promociones.routes.js";
import reportesMobileRoutes from "./routes/reportes.mobile.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: [
      "http://localhost:3000",   
      "http://10.0.2.2:19006",   
      "http://127.0.0.1:19006",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/api/mobile/health", (req, res) => {
  res.json({ ok: true, message: "Servidor funcionando correctamente" });
});

app.use("/api/mobile/auth", mobileAuthRouter);
app.use("/api/mobile/dashboard", mobileDashboardRouter);
app.use("/api/mobile/inventory", mobileInventoryRouter);
app.use("/api/promociones", promocionesRoutes);
app.use("/api/mobile/reportes", reportesMobileRoutes);

export default app;
