import { Router } from "express";
import { Readable } from "node:stream";
import { get } from "@vercel/blob";
import { HttpError } from "../lib/errors.js";

const router = Router();
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const gameContentSecurityPolicy = [
  "default-src 'self' https: data: blob:",
  "script-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' https: data: blob: 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' https: data: blob:",
  "media-src 'self' https: data: blob:",
  "connect-src 'self' https: data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

function safeAssetPath(value) {
  if (typeof value !== "string" || !value || value.length > 900 || value.includes("\\") || value.startsWith("/") || value.startsWith("./")
    || /^[a-z][a-z0-9+.-]*:/i.test(value) || /[\0?#:]/.test(value)) return false;
  return value.split("/").every((part) => part && part !== "." && part !== ".." && part.length <= 180);
}

function setGameFileHeaders(res) {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Range",
    "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600",
  });
}

router.use((req, res, next) => {
  setGameFileHeaders(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).end();
  next();
});

router.get(/^\/([0-9a-f-]{36})\/(.+)$/i, async (req, res) => {
  const uploadId = req.params[0];
  const assetPath = req.params[1];
  if (!uuidPattern.test(uploadId) || !safeAssetPath(assetPath)) {
    throw new HttpError(404, "The game file was not found.", "GAME_FILE_NOT_FOUND");
  }

  let result;
  try {
    result = await get("games/" + uploadId + "/" + assetPath, { access: "public" });
  } catch (error) {
    if (error?.name === "BlobNotFoundError" || error?.status === 404) {
      throw new HttpError(404, "The game file was not found.", "GAME_FILE_NOT_FOUND");
    }
    throw error;
  }
  if (!result || result.statusCode !== 200) throw new HttpError(404, "The game file was not found.", "GAME_FILE_NOT_FOUND");

  const filename = assetPath.split("/").at(-1).replace(/[^a-zA-Z0-9._-]/g, "_");
  const headers = {
    "Content-Type": result.blob.contentType,
    "Content-Disposition": 'inline; filename="' + filename + '"',
    "Content-Security-Policy": gameContentSecurityPolicy,
  };
  const contentLength = Number(result.blob.size);
  if (Number.isSafeInteger(contentLength) && contentLength > 0) headers["Content-Length"] = String(contentLength);
  res.status(200).set(headers);
  if (req.method === "HEAD") {
    await result.stream.cancel().catch(() => {});
    return res.end();
  }
  Readable.fromWeb(result.stream).pipe(res);
});

export default router;
