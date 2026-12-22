import { Router } from "express";
import { del, get, issueSignedToken, list, put } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { unzipSync } from "fflate";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

const router = Router();
const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 250 * 1024 * 1024;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 250;
const archiveUploadSchema = z.object({ uploadId: z.string().uuid() });
const processSchema = z.object({ uploadId: z.string().uuid(), collectionName: z.string().trim().max(180).optional() });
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

function extractCollectionFiles(bytes) {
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
      if (declaredBytes > MAX_TOTAL_BYTES) throw new HttpError(413, "The extracted collection exceeds 250 MB.", "GAME_TOO_LARGE");
      return true;
    },
  });
  const entries = Object.entries(unpacked).map(([path, content]) => ({ path, content }));
  if (!entries.length) throw new HttpError(422, "The ZIP contains no game files.", "INVALID_GAME_ZIP");
  if (new Set(entries.map(({ path }) => path)).size !== entries.length) throw new HttpError(422, "The ZIP contains duplicate file paths.", "INVALID_GAME_PATH");
  let actualBytes = 0;
  for (const entry of entries) {
    if (!safeRelativePath(entry.path)) throw new HttpError(422, "The ZIP contains an unsafe file path.", "INVALID_GAME_PATH");
    if (entry.content.byteLength > MAX_FILE_BYTES) throw new HttpError(422, "A game file exceeds the 25 MB per-file limit.", "GAME_FILE_TOO_LARGE");
    actualBytes += entry.content.byteLength;
    if (actualBytes > MAX_TOTAL_BYTES) throw new HttpError(413, "The extracted collection exceeds 250 MB.", "GAME_TOO_LARGE");
  }
  return entries;
}

const subjectCopy = {
  math: { en: "Mathematics", fa: "ریاضی", ps: "ریاضي" },
  reading: { en: "Reading and English", fa: "خواندن و انگلیسی", ps: "لوستل او انګلیسي" },
  creativity: { en: "Creativity", fa: "خلاقیت", ps: "خلاقیت" },
  logic: { en: "Logic and memory", fa: "منطق و حافظه", ps: "منطق او حافظه" },
};

function sourceRootFor(entries) {
  const firstSegment = entries[0]?.path?.split("/")[0] || "";
  if (!firstSegment || entries.some(({ path }) => !path.includes("/") || path.split("/")[0] !== firstSegment)) return "";
  return firstSegment;
}

function collectionSlugForRoot(sourceName) {
  return (sourceName || "collection").toLowerCase().replace(/\.zip$/i, "").replace(/-master$/, "").replace(/-main$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "collection";
}

function isIgnoredHtmlPath(path) {
  const ignoredDirectories = new Set([".git", "__macosx", "docs", "documentation", "node_modules", "template", "test", "tests", "tools"]);
  return path.split("/").some((part) => ignoredDirectories.has(part.toLowerCase()));
}

function displayTitle(entry, sourceRoot) {
  const relativePath = sourceRoot ? entry.path.slice(`${sourceRoot}/`.length) : entry.path;
  const parts = relativePath.split("/");
  const filename = parts.at(-1).replace(/\.html?$/i, "");
  const basename = filename.toLowerCase() === "index" ? (parts.at(-2) || "Game") : filename;
  const aliases = {
    "game-of-differences": "Game of Differences", "game-of-sums": "Game of Sums",
    "game-of-triplets": "Game of Triplets", "set-sizes-animals": "Match Animal Sizes",
    "set-sizes-shapes": "Match Shape Sizes", "triple-number-memory": "Triple Number Memory",
    "simon-says": "Simon Says", "tic-tac-toe": "Tic-Tac-Toe", "pac-man": "Pac-Man",
    "simon-owl": "Simon the Owl", "abc-talking-friends": "ABC Talking Friends",
    "2048": "2048", "maze": "Maze", "typing-test": "Typing Test",
  };
  const sourceText = new TextDecoder().decode(entry.content);
  const titleMatch = sourceText.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const titleFromHtml = titleMatch?.[1]?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const normalizedTitle = titleFromHtml?.slice(0, 180);
  if (normalizedTitle && !/^index(?:\.html)?$/i.test(normalizedTitle)) return normalizedTitle;
  return aliases[basename] || basename.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function subjectForGame(title, entry) {
  const source = `${title} ${entry.path}`.toLowerCase();
  if (/math|number|sum|2048|clock|time|shop|money|typing|alphabet|word|abc|trace|write|hangman/.test(source)) {
    return /alphabet|word|abc|trace|write|hangman|typing/.test(source) ? subjectCopy.reading : subjectCopy.math;
  }
  if (/coloring|music/.test(source)) return subjectCopy.creativity;
  return subjectCopy.logic;
}

function makeThumbnail(title, subject, index) {
  const safe = (value) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
  const palettes = [
    ["#fff0c2", "#ffc85b", "#8a5c11"], ["#dbf5ee", "#71cdb7", "#145d54"],
    ["#e4e1ff", "#a99cf0", "#493c92"], ["#ffe1e5", "#f28ca0", "#8f3651"],
    ["#e2efff", "#86b7f4", "#285697"], ["#f9e6d3", "#e4aa6b", "#78471e"],
  ];
  const [background, accent, ink] = palettes[index % palettes.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" role="img" aria-label="${safe(title)} game thumbnail"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="#fffdf9"/></linearGradient><linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs><rect width="480" height="270" rx="28" fill="url(#bg)"/><circle cx="410" cy="57" r="76" fill="${accent}" opacity=".22"/><circle cx="404" cy="68" r="47" fill="${accent}" opacity=".35"/><rect x="34" y="35" width="146" height="146" rx="34" fill="${accent}" opacity=".26" transform="rotate(-8 107 108)"/><rect x="47" y="48" width="118" height="118" rx="29" fill="url(#tile)" stroke="#fff" stroke-width="5"/><path d="M78 111l18 18 38-43" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="371" cy="187" r="8" fill="${accent}"/><circle cx="400" cy="202" r="5" fill="${ink}" opacity=".5"/><text x="47" y="216" fill="${ink}" font-family="Arial,sans-serif" font-size="22" font-weight="700">${safe(title.slice(0, 34))}</text><text x="48" y="240" fill="${ink}" opacity=".72" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="1.2">${safe(subject.toUpperCase())}</text><rect x="370" y="28" width="74" height="29" rx="14" fill="#fff" opacity=".82"/><text x="407" y="47" text-anchor="middle" fill="${ink}" font-family="Arial,sans-serif" font-size="10" font-weight="700">PLAY</text></svg>`;
}

function relativeAssetUrl(fromFilePath, targetPath) {
  const from = fromFilePath.split("/").slice(0, -1);
  const target = targetPath.split("/");
  let common = 0;
  while (common < from.length && common < target.length && from[common] === target[common]) common += 1;
  return [...Array(from.length - common).fill(".."), ...target.slice(common)].join("/") || target.at(-1);
}

function getGameAssets(entry, sourceRoot, sourceEntries) {
  const byPath = new Map(sourceEntries.map((file) => [file.path, file]));
  const sourceDirectory = entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "";
  const selected = new Map();
  const entryPath = sourceRoot ? entry.path.slice(`${sourceRoot}/`.length) : entry.path;
  let html = new TextDecoder().decode(entry.content);
  html = html
    .replace(/<script\b[^>]*src=["'][^"']*googletagmanager\.com\/gtag\/js[^"']*["'][^>]*>\s*<\/script>\s*/gi, "")
    .replace(/<script\b[^>]*>[\s\S]*?(?:window\.dataLayer|function\s+gtag\s*\(|gtag\(\s*["']config["'])[^<]*<\/script>\s*/gi, "");
  const sourceRootDepth = sourceRoot ? 1 : 0;
  const resolveAsset = (reference, parentPath) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#|data:|javascript:)/i.test(reference)) return null;
    const [relativePart, suffix = ""] = reference.split(/(?=[?#])/);
    if (!relativePart) return null;
    const initial = relativePart.startsWith("/")
      ? (sourceRoot ? [sourceRoot] : [])
      : (parentPath.includes("/") ? parentPath.split("/").slice(0, -1) : []);
    const resolved = [...initial];
    for (const segment of relativePart.replace(/^\/+/, "").split("/")) {
      if (!segment || segment === ".") continue;
      if (segment === "..") {
        if (resolved.length <= sourceRootDepth) return null;
        resolved.pop();
        continue;
      }
      resolved.push(segment);
    }
    const sourcePath = resolved.join("/");
    if (sourceRoot && !sourcePath.startsWith(`${sourceRoot}/`)) return null;
    const assetPath = sourceRoot ? sourcePath.slice(sourceRoot.length + 1) : sourcePath;
    if (!safeRelativePath(assetPath)) return null;
    const asset = byPath.get(sourcePath);
    return asset ? { asset, assetPath, sourcePath, suffix } : null;
  };
  const referencePattern = /\b(src|href)\s*=\s*(["'])([^"']+)\2/gi;
  html = html.replace(referencePattern, (original, attribute, quote, reference) => {
    const resolved = resolveAsset(reference, entry.path);
    if (!resolved || resolved.sourcePath === entry.path) return original;
    selected.set(resolved.assetPath, resolved.asset);
    if (!reference.startsWith("/")) return original;
    return `${attribute}=${quote}${relativeAssetUrl(entryPath, resolved.assetPath)}${resolved.suffix}${quote}`;
  });

  const queue = [...selected.values()];
  const visited = new Set();
  while (queue.length) {
    const asset = queue.shift();
    if (!asset || visited.has(asset.path)) continue;
    visited.add(asset.path);
    const extension = asset.path.split("/").at(-1)?.split(".").pop()?.toLowerCase();
    if (!["css", "js", "mjs", "json", "webmanifest"].includes(extension)) continue;
    const sourceText = new TextDecoder().decode(asset.content);
    let refs = [];
    if (extension === "css") {
      refs = [...sourceText.matchAll(/(?:url\(\s*["']?|@import\s+["'])([^"')\s]+)["']?\s*\)?/gi)].map((match) => match[1]);
    } else if (extension === "js" || extension === "mjs") {
      refs = [...sourceText.matchAll(/(?:import|export)\s+(?:[^"']*?\sfrom\s*)?["']([^"']+)["']|\bfetch\s*\(\s*["']([^"']+)["']|new\s+URL\(\s*["']([^"']+)["']/gi)].map((match) => match[1] || match[2] || match[3]);
    } else {
      try {
        const parsed = JSON.parse(sourceText);
        const collect = (value) => {
          if (!value || typeof value !== "object") return;
          if (Array.isArray(value)) return value.forEach(collect);
          for (const [key, child] of Object.entries(value)) {
            if (["src", "url", "href"].includes(key.toLowerCase()) && typeof child === "string") refs.push(child);
            else collect(child);
          }
        };
        collect(parsed);
      } catch { /* Non-JSON assets are still served unchanged. */ }
    }
    for (const reference of refs) {
      const resolved = resolveAsset(reference, asset.path);
      if (!resolved || resolved.asset === entry) continue;
      if (!selected.has(resolved.assetPath)) {
        selected.set(resolved.assetPath, resolved.asset);
        queue.push(resolved.asset);
      }
    }
  }
  selected.set(entryPath, { path: entryPath, content: new TextEncoder().encode(html) });
  return [...selected.values()];
}

function gameMetadata(game, index) {
  const subjects = subjectForGame(game.title, game.entry);
  const summaries = {
    en: `Play ${game.title} and practice a new skill.`,
    fa: `با بازی «${game.title}» یک مهارت تازه را تمرین کنید.`,
    ps: `د «${game.title}» په لوبولو یوه نوې وړتیا تمرین کړئ.`,
  };
  const subjectTranslations = Object.fromEntries(Object.entries(subjects).map(([language, subject]) => [language, subject]));
  const translations = ["en", "fa", "ps"].map((language) => ({
    language: language.toUpperCase(),
    title: game.title,
    summary: summaries[language],
  }));
  const thumbnail = makeThumbnail(game.title, subjects.en, index);
  return { translations, subjects, subjectTranslations, thumbnail };
}

function collectionGames(entries, sourceRoot, sourceName) {
  const sourcePrefix = sourceRoot ? `${sourceRoot}/` : "";
  const namespace = collectionSlugForRoot(sourceRoot || sourceName);
  const htmlFiles = entries.filter((entry) => /\.html?$/i.test(entry.path) && !isIgnoredHtmlPath(entry.path));
  const rootIndexPath = `${sourcePrefix}index.html`;
  const rootIndex = htmlFiles.find((entry) => entry.path.toLowerCase() === rootIndexPath.toLowerCase());
  const nestedIndexes = htmlFiles.filter((entry) => entry.path.toLowerCase().endsWith("/index.html") && entry !== rootIndex);
  const nonIndexFiles = htmlFiles.filter((entry) => !entry.path.toLowerCase().endsWith("/index.html"));
  let candidates;

  if (nestedIndexes.length) {
    const gameFolders = nestedIndexes.map((entry) => entry.path.slice(0, entry.path.lastIndexOf("/")));
    const standalonePages = nonIndexFiles.filter((entry) => !gameFolders.some((folder) => entry.path.startsWith(`${folder}/`)));
    candidates = [...nestedIndexes, ...standalonePages];
  } else if (rootIndex && nonIndexFiles.length >= 2) {
    candidates = nonIndexFiles;
  } else if (rootIndex) {
    candidates = [rootIndex];
  } else {
    candidates = nonIndexFiles.length ? nonIndexFiles : htmlFiles;
  }

  return candidates.map((entry) => {
    const relativePath = sourcePrefix && entry.path.startsWith(sourcePrefix) ? entry.path.slice(sourcePrefix.length) : entry.path;
    const withoutExtension = relativePath.replace(/\.html?$/i, "").replace(/\/index$/i, "");
    const gameKey = withoutExtension.split("/").filter(Boolean).join("-") || "game";
    const slug = `${namespace}-${gameKey}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 140);
    return { slug, title: displayTitle(entry, sourceRoot), entry, sourceRoot, sourceName };
  });
}

function sourceLicenseFor(licenseText, readmeText) {
  const license = licenseText.toLowerCase();
  const readme = readmeText.toLowerCase();
  if (license.includes("attribution-noncommercial-noderivatives 4.0") || license.includes("cc by-nc-nd 4.0")) return "CC BY-NC-ND 4.0 (included in the source archive)";
  if (license.includes("gnu general public license") || license.includes("gpl-3.0")) return "GPL-3.0 (included in the source archive)";
  if (license.includes("mit license")) return "MIT (included in the source archive)";
  if (readme.includes("mit license") || readme.includes("license: mit") || /\blicense\b[\s\S]{0,160}\bmit\b/.test(readme)) return "MIT (stated in source README; license text not included)";
  return licenseText ? "License/notice file included; review its terms" : "No license file included in the ZIP";
}

function sourceAttributionFor(sourceName, licenseText) {
  const copyright = licenseText.match(/copyright[^\r\n]*/i)?.[0];
  return copyright ? `${sourceName}: ${copyright}` : sourceName;
}

function gameAssetBundle(game, entries, sourceLicenseEntry, readmeEntry, index) {
  const assets = getGameAssets(game.entry, game.sourceRoot, entries);
  const entryPath = game.sourceRoot ? game.entry.path.slice(`${game.sourceRoot}/`.length) : game.entry.path;
  if (sourceLicenseEntry) assets.push({ path: "SOURCE-LICENSE.txt", content: sourceLicenseEntry.content });
  const metadata = gameMetadata(game, index);
  assets.push({ path: "thumbnail.svg", content: new TextEncoder().encode(metadata.thumbnail) });
  const licenseText = sourceLicenseEntry ? new TextDecoder().decode(sourceLicenseEntry.content) : "";
  const readmeText = readmeEntry ? new TextDecoder().decode(readmeEntry.content) : "";
  return {
    ...game,
    entryPath,
    assets,
    metadata,
    sourceLicense: sourceLicenseFor(licenseText, readmeText),
    sourceAttribution: sourceAttributionFor(game.sourceName, licenseText),
  };
}

async function uploadCollectionGame(game, uploadedPaths) {
  const uploadId = crypto.randomUUID();
  const storagePrefix = `games/${uploadId}/`;
  const assetPaths = [];
  let entryUrl = "";
  let thumbnailUrl = "";
  for (const asset of game.assets) {
    const pathname = `${storagePrefix}${asset.path}`;
    const saved = await put(pathname, Buffer.from(asset.content), {
      access: "public",
      contentType: contentTypeFor(asset.path),
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    uploadedPaths.push(saved.pathname);
    assetPaths.push(saved.pathname);
    if (asset.path === game.entryPath) entryUrl = saved.url;
    if (asset.path === "thumbnail.svg") thumbnailUrl = saved.url;
  }
  if (!entryUrl || !thumbnailUrl) throw new Error("A game entry or thumbnail upload failed");
  return { ...game, uploadId, storagePrefix, assetPaths, entryUrl, thumbnailUrl };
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

router.post("/import-collection", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!storageIsConfigured()) throw new HttpError(503, "Game storage is not connected yet.", "STORAGE_NOT_CONFIGURED");
  const { uploadId, collectionName } = processSchema.parse(req.body);
  const archivePath = `game-archives/${uploadId}/archive.zip`;
  const uploadedPaths = [];
  try {
    const archive = await get(archivePath, { access: "public", useCache: false });
    if (!archive || archive.statusCode !== 200) throw new HttpError(404, "The uploaded ZIP was not found.", "GAME_ARCHIVE_NOT_FOUND");
    if (archive.blob.size > MAX_ZIP_BYTES) throw new HttpError(413, "The ZIP must be 50 MB or smaller.", "GAME_ZIP_TOO_LARGE");
    if (archive.blob.contentType !== "application/zip") throw new HttpError(422, "Upload a valid ZIP file.", "INVALID_GAME_ZIP");
    const bytes = new Uint8Array(await new Response(archive.stream).arrayBuffer());
    if (bytes.byteLength > MAX_ZIP_BYTES) throw new HttpError(413, "The ZIP must be 50 MB or smaller.", "GAME_ZIP_TOO_LARGE");

    let entries;
    try { entries = extractCollectionFiles(bytes); }
    catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(422, "The ZIP could not be opened. Check the archive and try again.", "INVALID_GAME_ZIP");
    }
    const root = sourceRootFor(entries);
    const sourceName = collectionName || root || "Uploaded game ZIP";
    const discovered = collectionGames(entries, root, sourceName);
    if (!discovered.length) throw new HttpError(422, "No playable HTML games were found in this ZIP.", "GAME_COLLECTION_EMPTY");
    const uniqueBySlug = new Map(discovered.map((game) => [game.slug, game]));
    const games = [...uniqueBySlug.values()];
    const existing = await prisma.contentItem.findMany({
      where: { slug: { in: games.map((game) => game.slug) } },
      select: { slug: true },
    });
    const existingSlugs = new Set(existing.map((item) => item.slug));
    const pending = games.filter((game) => !existingSlugs.has(game.slug));
    if (!pending.length) {
      await del(archivePath).catch(() => {});
      return res.status(201).json({ created: 0, skipped: games.length, ignored: entries.length - discovered.length, items: [] });
    }

    const sourcePrefix = root ? `${root}/` : "";
    const sourceLicenseEntry = entries.find(({ path }) => {
      const base = path.split("/").at(-1).toLowerCase();
      return path.startsWith(sourcePrefix) && /^(license(?:\.[a-z0-9]+)?|copying(?:\.[a-z0-9]+)?|notice(?:\.[a-z0-9]+)?|copyright(?:\.[a-z0-9]+)?)$/i.test(base);
    }) || null;
    const readmeEntry = entries.find(({ path }) => {
      const base = path.split("/").at(-1).toLowerCase();
      return path.startsWith(sourcePrefix) && /^readme(?:\.[a-z0-9]+)?$/i.test(base);
    }) || null;
    const bundled = pending.map((game, index) => gameAssetBundle(game, entries, sourceLicenseEntry, readmeEntry, index));
    let cursor = 0;
    let failure;
    const uploadedGames = [];
    const workers = Array.from({ length: Math.min(4, bundled.length) }, async () => {
      while (!failure) {
        const index = cursor++;
        if (index >= bundled.length) return;
        try { uploadedGames[index] = await uploadCollectionGame(bundled[index], uploadedPaths); }
        catch (error) { failure = error; return; }
      }
    });
    await Promise.all(workers);
    if (failure) throw failure;

    const aggregate = await prisma.contentItem.aggregate({ where: { type: "GAME" }, _max: { sortOrder: true } });
    const firstSortOrder = (aggregate._max.sortOrder || 0) + 1;
    const created = await prisma.$transaction(async (tx) => {
      const rows = [];
      for (const [index, game] of uploadedGames.entries()) {
        const item = await tx.contentItem.create({
          data: {
            type: "GAME",
            slug: game.slug,
            status: "PUBLISHED",
            sortOrder: firstSortOrder + index,
            createdById: req.auth.user.id,
            updatedById: req.auth.user.id,
            data: {
              accessType: "ZIP_GAME",
              entryUrl: game.entryUrl,
              uploadId: game.uploadId,
              storagePrefix: game.storagePrefix,
              assetPaths: game.assetPaths,
              fileCount: game.assetPaths.length,
              thumbnailUrl: game.thumbnailUrl,
              grade: "All grades",
              durationMinutes: 5,
              subject: game.metadata.subjects.en,
              subjectTranslations: game.metadata.subjectTranslations,
              language: "en",
              sourceCollection: game.sourceName,
              sourceLicense: game.sourceLicense,
              sourceAttribution: game.sourceAttribution,
            },
            translations: { create: game.metadata.translations },
          },
          include: { translations: true },
        });
        await tx.auditLog.create({
          data: {
            actorId: req.auth.user.id,
            action: "CREATE",
            entityType: "CONTENT_ITEM",
            entityId: item.id,
            metadata: { type: "GAME", slug: item.slug, source: "ZIP_COLLECTION_IMPORT" },
          },
        });
        rows.push({ id: item.id, slug: item.slug, title: game.title, thumbnailUrl: game.thumbnailUrl });
      }
      return rows;
    }, { timeout: 30_000 });

    await del(archivePath).catch(() => {});
    res.status(201).json({ created: created.length, skipped: games.length - pending.length, ignored: entries.length - discovered.length, items: created });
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
