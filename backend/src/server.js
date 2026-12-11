import "dotenv/config";
import express from "express";
import cors from "cors";
import whatsappRoutes from "./routes/whatsapp.js";
import adminWhatsappRoutes from "./routes/adminWhatsapp.js";
import healthScreeningsRoutes from "./routes/healthScreenings.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / curl (no origin) and configured web origins.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "sutra-health-backend" });
});

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

// Public tracking endpoint (called by website WhatsApp button)
app.use("/api/whatsapp", whatsappRoutes);

// Public health screening submission + admin listing
app.use("/api/health-screenings", healthScreeningsRoutes);

// Protected admin endpoints (dashboard)
app.use("/api/admin/whatsapp", adminWhatsappRoutes);

app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: status === 500 ? "Internal server error" : err.message,
  });
});

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
