import { uploadPresigned } from "@vercel/blob/client";
import { unzipSync } from "fflate";
import { API_BASE_URL, apiRequest } from "./api.js";

const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 250 * 1024 * 1024;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 250;
const allowedContentTypes = [
  "text/html", "text/css", "text/javascript", "application/javascript", "application/json",
  "application/manifest+json", "application/xml", "text/xml", "text/plain", "image/png",
  "image/jpeg", "image/gif", "image/webp", "image/svg+xml", "audio/mpeg", "audio/ogg",
  "audio/wav", "audio/webm", "audio/mp4", "video/mp4", "video/webm", "font/woff", "font/woff2",
  "application/wasm", "application/octet-stream",
];
const mimeByExtension = {
  html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript",
  cjs: "text/javascript", json: "application/json", webmanifest: "application/manifest+json",
  xml: "application/xml", txt: "text/plain", md: "text/plain", map: "application/json",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
  mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm",
  woff: "font/woff", woff2: "font/woff2", wasm: "application/wasm", bin: "application/octet-stream",
  data: "application/octet-stream", unityweb: "application/octet-stream", mem: "application/octet-stream",
};

function normalizedPath(name) {
  const value = name;
  if (!value || value.includes("\\") || value.startsWith("/") || value.startsWith("./") || /^[a-z][a-z0-9+.-]*:/i.test(value) || /[\0?#:]/.test(value)) {
    throw new Error("unsafePath");
  }
  const segments = value.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === ".." || segment.length > 180)) {
    throw new Error("unsafePath");
  }
  return segments.join("/");
}

function extensionOf(path) {
  return path.split("/").pop()?.split(".").pop()?.toLowerCase() || "";
}

async function extractGameFiles(file) {
  if (!file || !file.name.toLowerCase().endsWith(".zip")) throw new Error("chooseZip");
  if (file.size > MAX_ZIP_BYTES) throw new Error("tooLarge");

  let entries = 0;
  let declaredBytes = 0;
  let files;
  try {
    files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: ({ name, originalSize }) => {
        if (name.endsWith("/") || name.endsWith("\\")) return false;
        const path = normalizedPath(name);
        if (path.startsWith("__MACOSX/") || path.split("/").at(-1) === ".DS_Store") return false;
        entries += 1;
        if (entries > MAX_FILES) throw new Error("tooManyFiles");
        if (originalSize > MAX_FILE_BYTES) throw new Error("fileTooLarge");
        declaredBytes += originalSize || 0;
        if (declaredBytes > MAX_TOTAL_BYTES) throw new Error("tooLarge");
        return true;
      },
    });
  } catch (error) {
    if (error instanceof Error && ["unsafePath", "tooManyFiles", "fileTooLarge", "tooLarge"].includes(error.message)) throw error;
    throw new Error("invalidZip");
  }

  let archiveEntries = Object.entries(files).map(([name, bytes]) => ({ path: normalizedPath(name), bytes }));
  if (!archiveEntries.length || archiveEntries.length > MAX_FILES) throw new Error("invalidZip");
  if (new Set(archiveEntries.map(({ path }) => path)).size !== archiveEntries.length) throw new Error("unsafePath");
  let totalBytes = 0;
  for (const entry of archiveEntries) {
    const size = entry.bytes?.byteLength || 0;
    if (size > MAX_FILE_BYTES) throw new Error("fileTooLarge");
    totalBytes += size;
    if (totalBytes > MAX_TOTAL_BYTES) throw new Error("tooLarge");
  }

  let prefix = "";
  if (!archiveEntries.some(({ path }) => path === "index.html")) {
    const indexes = archiveEntries.map(({ path }) => path).filter((name) => name.endsWith("/index.html"));
    if (indexes.length !== 1) throw new Error("missingEntry");
    prefix = indexes[0].slice(0, -"index.html".length);
    if (!archiveEntries.every(({ path }) => path.startsWith(prefix))) throw new Error("missingEntry");
  }

  const normalized = archiveEntries.map(({ path, bytes }) => ({ path: prefix ? path.slice(prefix.length) : path, bytes }));
  if (normalized.some(({ path }) => !path)) throw new Error("unsafePath");
  if (!normalized.some(({ path }) => path === "index.html")) throw new Error("missingEntry");
  return normalized;
}

export async function uploadGameZip(file, gameId, onProgress) {
  const entries = await extractGameFiles(file);
  const uploadId = crypto.randomUUID();
  const prefix = `games/${gameId}/${uploadId}/`;
  const uploaded = [];
  let completedBytes = 0;
  const fileProgress = new Map();
  const totalBytes = entries.reduce((total, entry) => total + entry.bytes.byteLength, 0) || 1;
  const entryUrl = { value: "" };
  let cursor = 0;
  let failure;

  const uploadOne = async (entry) => {
    const extension = extensionOf(entry.path);
    const contentType = mimeByExtension[extension] || "application/octet-stream";
    if (!allowedContentTypes.includes(contentType)) throw new Error("unsafePath");
    const pathname = `${prefix}${entry.path}`;
    const result = await uploadPresigned(pathname, new Blob([entry.bytes], { type: contentType }), {
      access: "public",
      handleUploadUrl: `${API_BASE_URL}/api/admin/games/upload`,
      clientPayload: JSON.stringify({ gameId, uploadId, relativePath: entry.path }),
      contentType,
      addRandomSuffix: false,
      allowOverwrite: false,
      onUploadProgress: ({ percentage }) => {
        fileProgress.set(entry.path, entry.bytes.byteLength * (percentage / 100));
        const current = [...fileProgress.values()].reduce((sum, value) => sum + value, 0);
        onProgress?.(Math.min(99, Math.floor(((completedBytes + current) / totalBytes) * 100)), uploaded.length, entries.length);
      },
    });
    uploaded.push(result.pathname);
    if (entry.path === "index.html") entryUrl.value = result.url;
    completedBytes += entry.bytes.byteLength;
    fileProgress.delete(entry.path);
    onProgress?.(Math.min(99, Math.floor((completedBytes / totalBytes) * 100)), uploaded.length, entries.length);
  };

  const workers = Array.from({ length: Math.min(3, entries.length) }, async () => {
    while (!failure) {
      const index = cursor;
      cursor += 1;
      if (index >= entries.length) return;
      try {
        await uploadOne(entries[index]);
      } catch (error) {
        failure = error;
        return;
      }
    }
  });

  await Promise.all(workers);
  if (failure) {
    await discardGameUploads(gameId, uploadId, uploaded).catch(() => {});
    throw failure;
  }
  onProgress?.(100, entries.length, entries.length);
  return { entryUrl: entryUrl.value, uploadId, prefix, assetPaths: uploaded };
}

export function discardGameUploads(gameId, uploadId, paths = []) {
  return apiRequest("/api/admin/games/upload", {
    method: "DELETE",
    body: { gameId, uploadId, paths },
  });
}
