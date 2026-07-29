// ─────────────────────────────────────────────
// src/index.ts - Vitaly Backend
// Solo responsabilidad: Chat IA con OpenAI
// ─────────────────────────────────────────────
import "dotenv/config";

import express from "express";
import cors from "cors";

import { initSupabase, initServiceRoleClient } from "./lib/supabase";
import { startDailyScoreJob } from "./jobs/daily-score-job";
import { errorHandler } from "./middleware/errorHandler";
import { standardResponse } from "./middleware/response";

// Rutas
import chatRouter from "./routes/chat";
import appointmentsRouter from "./routes/appointments";
import profileRouter from "./routes/profile";
import wellnessRouter from "./routes/wellness";
import authRouter from "./routes/auth";
import medicalCentersRouter from "./routes/medical-centers";
import medicationsRouter from "./routes/medications";
import medicalHistoryRouter from "./routes/medical-history";
import notificationsRouter from "./routes/notifications";

// ─────────────────────────────────────────────
// Validación de variables de entorno
// ─────────────────────────────────────────────
const requiredEnvVars = [
  "OPENAI_API_KEY",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ ERROR: ${envVar} no está definida en .env`);
    process.exit(1);
  }
}

console.log("✅ Variables de entorno validadas");

const PORT = parseInt(process.env.PORT || "3000", 10);

// ─────────────────────────────────────────────
// Inicializar Supabase
// ─────────────────────────────────────────────
initSupabase();
const serviceClient = initServiceRoleClient();
if (!serviceClient) {
  console.error("❌ SUPABASE_SERVICE_ROLE_KEY requerida para el backend");
  process.exit(1);
}
console.log("✅ Supabase inicializado");

// ─────────────────────────────────────────────
// Express App
// ─────────────────────────────────────────────
const app = express();

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [
  "http://localhost:8081",
];

app.use(
  cors({
    origin: process.env.NODE_ENV === "production" ? allowedOrigins : "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-user-id"],
    credentials: true,
  })
);

app.use(express.json());
app.use(standardResponse);

// ─────────────────────────────────────────────
// Health checks
// ─────────────────────────────────────────────
app.get("/", (_req, res) =>
  res.json({ ok: true, message: "Vitaly Backend API", version: "2.0.0" })
);

app.get("/health", (_req, res) =>
  res.json({ status: "healthy", timestamp: new Date().toISOString() })
);

app.get("/api/health/status", (_req, res) =>
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "2.0.0",
  })
);

// ─────────────────────────────────────────────
// API Routes
// ─────────────────────────────────────────────
app.use("/api/auth", authRouter);
app.use("/api/chat", chatRouter);
app.use("/api/appointments", appointmentsRouter);
app.use("/api/profile", profileRouter);
app.use("/api/wellness", wellnessRouter);
app.use("/api/medical-centers", medicalCentersRouter);
app.use("/api/medications", medicationsRouter);
app.use("/api/medical-history", medicalHistoryRouter);
app.use("/api/notifications", notificationsRouter);

// Error handler (siempre al final)
app.use(errorHandler);

// ─────────────────────────────────────────────
// Arrancar servidor
// ─────────────────────────────────────────────
function getLocalIP(): string {
  const { networkInterfaces } = require("os");
  for (const nets of Object.values(networkInterfaces() as any)) {
    for (const net of nets as any[]) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "localhost";
}

app.listen(PORT, "0.0.0.0", () => {
  const localIP = getLocalIP();
  console.log(`\n✨ Vitaly Backend v2.0 en http://0.0.0.0:${PORT}`);
  console.log(`✨ Red local: http://${localIP}:${PORT}\n`);
  console.log("📋 Endpoints:");
  console.log("  GET  /health");
  console.log("  POST /api/chat            ← Chat IA (OpenAI)");
  console.log("  GET  /api/appointments");
  console.log("  GET  /api/wellness/habits");
  console.log("  GET  /api/medications");
  console.log("  GET  /api/profile/:userId");
  console.log("  GET  /api/medical-centers/nearby");

  startDailyScoreJob();
});
