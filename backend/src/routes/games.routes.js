import { Router } from "express";
import { del, get, issueSignedToken, list, put } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { unzipSync } from "fflate";
import { z } from "zod";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

const router = Router();
const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 250 * 1024 * 1024;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 250;
const archiveUploadSchema = z.object({ uploadId: z.string().uuid() });
const processSchema = z.object({ uploadId: z.string().uuid() });
const cleanupSchema = z.object({ uploadId: z.string().uuid(), paths: z.array(z.string().trim().min(1).max(900)).max(MAX_FILES) });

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
  if (typeof value !== "string" || !value || value.includes("\\") || value.startsWith("/") || value.startsWith("./") || /^[a-z][a-z0-9+.-]*:/i.test(value) || /[\0?#:]/.test(value)) return false;
  const parts = value.split("/");
  return parts.every((part) => part && part !== "." && part !== ".." && part.length <= 180);
}

function extractGameFiles(bytes) {
  let entryCount = 0;
  let declaredBytes = 0;
  const unpacked = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (name.endsWith("/") || name.endsWith("\\")) return false;
      if (!safeRelativePath(name)) throw new HttpError(422, "The ZIP contains an unsafe file path.", "INVALID_GAME_PATH");
      if (name.startsWith("__MACOSX/") || name.split("/").at(-1) === ".DS_Store") return false;
      entryCount += 1;
      if (entryCount > MAX_FILES) throw new HttpError(422, "The ZIP contains too many files.", "GAME_TOO_MANY_FILES");
      if (originalSize > MAX_FILE_BYTES) throw new HttpError(422, "A game file exceeds the 25 MB per-file limit.", "GAME_FILE_TOO_LARGE");
      declaredBytes += originalSize || 0;
      if (declaredBytes > MAX_TOTAL_BYTES) throw new HttpError(413, "The extracted game exceeds 250 MB.", "GAME_TOO_LARGE");
      return true;
    },
  });

  let entries = Object.entries(unpacked).map(([path, content]) => ({ path, content }));
  if (!entries.length || entries.length > MAX_FILES) throw new HttpError(422, "The ZIP contains no game files.", "INVALID_GAME_ZIP");
  if (new Set(entries.map(({ path }) => path)).size !== entries.length) throw new HttpError(422, "The ZIP contains duplicate file paths.", "INVALID_GAME_PATH");

  let totalBytes = 0;
  for (const entry of entries) {
    if (!safeRelativePath(entry.path)) throw new HttpError(422, "The ZIP contains an unsafe file path.", "INVALID_GAME_PATH");
    if (entry.content.byteLength > MAX_FILE_BYTES) throw new HttpError(422, "A game file exceeds the 25 MB per-file limit.", "GAME_FILE_TOO_LARGE");
    totalBytes += entry.content.byteLength;
    if (totalBytes > MAX_TOTAL_BYTES) throw new HttpError(413, "The extracted game exceeds 250 MB.", "GAME_TOO_LARGE");
  }

  let rootPrefix = "";
  if (!entries.some(({ path }) => path.toLowerCase() === "index.html")) {
    const indexFiles = entries.map(({ path }) => path).filter((path) => path.toLowerCase().endsWith("/index.html"));
    if (indexFiles.length !== 1) throw new HttpError(422, "The ZIP must contain one index.html at its root or in one top-level folder.", "GAME_ENTRY_NOT_FOUND");
    rootPrefix = indexFiles[0].slice(0, -"index.html".length);
    if (!entries.every(({ path }) => path.startsWith(rootPrefix))) {
      throw new HttpError(422, "The game files must be in the same folder as index.html.", "GAME_ENTRY_NOT_FOUND");
    }
  }
  entries = entries.map(({ path, content }) => {
    const relativePath = rootPrefix ? path.slice(rootPrefix.length) : path;
    return { path: relativePath.toLowerCase() === "index.html" ? "index.html" : relativePath, content };
  });
  if (!entries.some(({ path }) => path.toLowerCase() === "index.html")) throw new HttpError(422, "The ZIP does not include index.html.", "GAME_ENTRY_NOT_FOUND");
  if (new Set(entries.map(({ path }) => path)).size !== entries.length) throw new HttpError(422, "The ZIP contains duplicate file paths.", "INVALID_GAME_PATH");
  return entries;
}

function contentTypeFor(path) {
  const extension = path.split("/").at(-1)?.split(".").pop()?.toLowerCase() || "";
  return mimeByExtension[extension] || "application/octet-stream";
}

router.post("/archive-upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) throw new HttpError(503, "Game storage is not connected yet.", "STORAGE_NOT_CONFIGURED");
  const request = new Request(new URL(req.originalUrl, `${req.protocol}://${req.get("host")}`), {
    method: req.method,
    headers: req.headers,
    body: JSON.stringify(req.body),
  });
  const response = await handleUploadPresigned({
    body: req.body,
    request,
    getSignedToken: async (pathname, clientPayload) => {
      let payload;
      try { payload = archiveUploadSchema.parse(JSON.parse(clientPayload || "{}")); }
      catch { throw new HttpError(400, "The game upload request is invalid.", "INVALID_GAME_UPLOAD"); }
      const archivePath = `game-archives/${payload.uploadId}/archive.zip`;
      if (pathname.replace(/^\/+/, "") !== archivePath) throw new HttpError(400, "The game archive path is invalid.", "INVALID_GAME_PATH");
      const maximumSizeInBytes = MAX_ZIP_BYTES;
      const validUntil = Date.now() + 15 * 60 * 1000;
      const token = await issueSignedToken({ pathname: archivePath, operations: ["put"], allowedContentTypes: ["application/zip"], maximumSizeInBytes, validUntil });
      return {
        token,
        urlOptions: { access: "public", allowedContentTypes: ["application/zip"], maximumSizeInBytes, addRandomSuffix: false, allowOverwrite: false, validUntil },
      };
    },
  });
  res.json(response);
});

router.post("/process", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) throw new HttpError(503, "Game storage is not connected yet.", "STORAGE_NOT_CONFIGURED");
  const { uploadId } = processSchema.parse(req.body);
  const archivePath = `game-archives/${uploadId}/archive.zip`;
  const storagePrefix = `games/${uploadId}/`;
  const uploadedPaths = [];
  try {
    const archive = await get(archivePath, { access: "public", useCache: false });
    if (!archive || archive.statusCode !== 200) throw new HttpError(404, "The uploaded ZIP was not found.", "GAME_ARCHIVE_NOT_FOUND");
    if (archive.blob.size > MAX_ZIP_BYTES) throw new HttpError(413, "The ZIP must be 50 MB or smaller.", "GAME_ZIP_TOO_LARGE");
    if (archive.blob.contentType !== "application/zip") throw new HttpError(422, "Upload a valid ZIP file.", "INVALID_GAME_ZIP");
    const bytes = new Uint8Array(await new Response(archive.stream).arrayBuffer());
    if (bytes.byteLength > MAX_ZIP_BYTES) throw new HttpError(413, "The ZIP must be 50 MB or smaller.", "GAME_ZIP_TOO_LARGE");

    let entries;
    try { entries = extractGameFiles(bytes); }
    catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(422, "The ZIP could not be opened. Check the archive and try again.", "INVALID_GAME_ZIP");
    }
    const indexEntry = entries.find(({ path }) => path.toLowerCase() === "index.html");
    if (!indexEntry) throw new HttpError(422, "The ZIP does not include index.html.", "GAME_ENTRY_NOT_FOUND");

    let cursor = 0;
    let failure;
    let entryUrl = "";
    const workers = Array.from({ length: Math.min(4, entries.length) }, async () => {
      while (!failure) {
        const index = cursor++;
        if (index >= entries.length) return;
        const entry = entries[index];
        try {
          const saved = await put(`${storagePrefix}${entry.path}`, Buffer.from(entry.content), {
            access: "public",
            contentType: contentTypeFor(entry.path),
            addRandomSuffix: false,
            allowOverwrite: false,
          });
          uploadedPaths.push(saved.pathname);
          if (entry === indexEntry) entryUrl = saved.url;
        } catch (error) {
          failure = error;
          return;
        }
      }
    });
    await Promise.all(workers);
    if (failure) throw failure;
    await del(archivePath);
    if (!entryUrl) throw new Error("Game entry upload failed");
    res.status(201).json({ entryUrl, uploadId, storagePrefix, assetPaths: uploadedPaths, fileCount: uploadedPaths.length });
  } catch (error) {
    if (uploadedPaths.length) await del(uploadedPaths).catch(() => {});
    await del(archivePath).catch(() => {});
    throw error;
  }
});

router.delete("/upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) return res.json({ deleted: 0 });
  const payload = cleanupSchema.parse(req.body);
  const archivePrefix = `game-archives/${payload.uploadId}/`;
  const gamePrefix = `games/${payload.uploadId}/`;
  if (payload.paths.some((path) => {
    const prefix = path.startsWith(archivePrefix) ? archivePrefix : path.startsWith(gamePrefix) ? gamePrefix : null;
    return !prefix || !safeRelativePath(path.slice(prefix.length));
  })) throw new HttpError(400, "The game cleanup paths are invalid.", "INVALID_GAME_PATH");
  const discovered = payload.paths.length ? [] : (await list({ prefix: gamePrefix, limit: MAX_FILES })).blobs.map((blob) => blob.pathname);
  const paths = [...new Set([...payload.paths, ...discovered, ...(payload.paths.length ? [] : [`${archivePrefix}archive.zip`])])];
  if (!paths.length) return res.json({ deleted: 0 });
  await del(paths).catch((error) => {
    if (error?.name !== "BlobNotFoundError") throw error;
  });
  res.json({ deleted: paths.length });
});

export default router;
