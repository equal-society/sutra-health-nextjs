import "dotenv/config";
import express from "express";
import cors from "cors";
import webhookRoutes from "./routes/webhook.js";
import whatsappRoutes from "./routes/whatsapp.js";
import adminWhatsappRoutes from "./routes/adminWhatsapp.js";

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

// Capture raw body for Meta X-Hub-Signature-256 verification on the webhook route.
app.use(
  express.json({
    verify(req, _res, buf) {
      req.rawBody = buf;
    },
  })
);

app.get("/", (_req, res) => {
  res.json({ ok: true, service: "sutra-health-backend" });
});

app.get("/api/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

// Meta webhook (GET verification + POST events)
app.use("/webhook", webhookRoutes);

// Public tracking endpoint (called by website WhatsApp button)
app.use("/api/whatsapp", whatsappRoutes);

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
