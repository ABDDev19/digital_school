import { Router } from "express";
import { del, issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

const router = Router();
const uploadPayloadSchema = z.object({
  gameId: z.string().cuid(),
  uploadId: z.string().uuid(),
  relativePath: z.string().trim().min(1).max(700),
});
const cleanupSchema = z.object({
  gameId: z.string().cuid(),
  uploadId: z.string().uuid(),
  paths: z.array(z.string().trim().min(1).max(900)).max(250),
});

const mimeByExtension = {
  html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript",
  cjs: "text/javascript", json: "application/json", webmanifest: "application/manifest+json",
  xml: "application/xml", txt: "text/plain", md: "text/plain", map: "application/json",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
  mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm",
  woff: "font/woff", woff2: "font/woff2", wasm: "application/wasm", bin: "application/octet-stream",
  data: "application/octet-stream", unityweb: "application/octet-stream", mem: "application/octet-stream",
};

function storageIsConfigured() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

function safeRelativePath(value) {
  if (value.includes("\\") || value.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(value) || /[\0?#:]/.test(value)) return false;
  const parts = value.split("/");
  return parts.every((part) => part && part !== "." && part !== ".." && part.length <= 180);
}

router.post("/upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) {
    throw new HttpError(503, "Game storage is not connected yet. Connect a public Vercel Blob store to the API project.", "STORAGE_NOT_CONFIGURED");
  }

  const request = new Request(new URL(req.originalUrl, `${req.protocol}://${req.get("host")}`), {
    method: req.method,
    headers: req.headers,
    body: JSON.stringify(req.body),
  });

  const response = await handleUploadPresigned({
    body: req.body,
    request,
    getSignedToken: async (_pathname, clientPayload) => {
      let payload;
      try { payload = uploadPayloadSchema.parse(JSON.parse(clientPayload || "{}")); }
      catch { throw new HttpError(400, "The game upload request is invalid.", "INVALID_GAME_UPLOAD"); }
      if (!safeRelativePath(payload.relativePath)) {
        throw new HttpError(400, "The game archive contains an unsafe file path.", "INVALID_GAME_PATH");
      }
      const game = await prisma.contentItem.findUnique({ where: { id: payload.gameId }, select: { id: true, type: true } });
      if (!game || game.type !== "GAME") throw new HttpError(404, "Game record not found.", "GAME_NOT_FOUND");

      const pathname = `games/${payload.gameId}/${payload.uploadId}/${payload.relativePath}`;
      const suppliedPath = _pathname.replace(/^\/+/, "");
      if (suppliedPath !== pathname) throw new HttpError(400, "The game upload path is invalid.", "INVALID_GAME_PATH");
      const extension = payload.relativePath.split("/").at(-1)?.split(".").pop()?.toLowerCase() || "";
      const contentType = mimeByExtension[extension];
      if (!contentType) throw new HttpError(400, "This file type is not supported for game uploads.", "UNSUPPORTED_GAME_FILE");

      const maximumSizeInBytes = 25 * 1024 * 1024;
      const validUntil = Date.now() + 15 * 60 * 1000;
      const token = await issueSignedToken({ pathname, operations: ["put"], allowedContentTypes: [contentType], maximumSizeInBytes, validUntil });
      return {
        token,
        urlOptions: { access: "public", allowedContentTypes: [contentType], maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: false, validUntil },
      };
    },
  });
  res.json(response);
});

router.delete("/upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) return res.json({ deleted: 0 });
  const payload = cleanupSchema.parse(req.body);
  const prefix = `games/${payload.gameId}/${payload.uploadId}/`;
  if (payload.paths.some((path) => !path.startsWith(prefix) || !safeRelativePath(path.slice(prefix.length)))) {
    throw new HttpError(400, "The game cleanup path is invalid.", "INVALID_GAME_PATH");
  }
  const paths = [...new Set(payload.paths)];
  if (paths.length) await del(paths);
  res.json({ deleted: paths.length });
});

export default router;
