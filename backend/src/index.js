import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { prisma } from "./db.js";
import { errorHandler, notFound } from "./lib/errors.js";
import adminRouter from "./routes/admin.routes.js";
import analyticsRouter from "./routes/analytics.routes.js";
import authRouter from "./routes/auth.routes.js";
import contentRouter from "./routes/content.routes.js";
import gamesRouter from "./routes/games.routes.js";
import gameFilesRouter from "./routes/game-files.routes.js";
import libraryRouter from "./routes/library.routes.js";
import publicRouter from "./routes/public.routes.js";

const app = express();
const allowedOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use("/api/game-files", rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
}), gameFilesRouter);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This website is not allowed to access the API."));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  limit: 180,
  standardHeaders: true,
  legacyHeaders: false,
}));

app.get("/api/health", async (req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.use("/api/auth", authRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api", libraryRouter);
app.use("/api/content", publicRouter);
app.use("/api/admin/content", contentRouter);
app.use("/api/admin/games", gamesRouter);
app.use("/api/admin", adminRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
