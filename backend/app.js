import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
import { apiLimiter } from "./middleware/rate-limiter.js";
import apiRoutes from "./routes/index.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "2mb" }));
// Disable ETag caching for API responses — prevents stale data after mutations
app.set("etag", false);
app.use(apiLimiter);

app.get("/api/health", (_req, res) =>
  res.json({ data: { status: "ok", uptime: process.uptime() } }),
);

app.use("/api", apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
