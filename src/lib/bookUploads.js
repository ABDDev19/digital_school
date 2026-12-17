import { uploadPresigned } from "@vercel/blob/client";
import { API_BASE_URL, apiRequest } from "./api.js";

const coverTypes = ["image/jpeg", "image/png", "image/webp"];
const documentTypes = ["application/pdf"];
const limits = { cover: 8 * 1024 * 1024, document: 50 * 1024 * 1024 };

function uploadName(file) {
  const name = file.name.normalize("NFKD").toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-100);
  return name || (file.type === "application/pdf" ? "book.pdf" : "cover.png");
}

export async function uploadBookFile(file, kind, rightsStatus, onProgress, t) {
  if (!file || !["cover", "document"].includes(kind)) {
    throw new Error(t("chooseFile"));
  }
  if (!["AUTHORIZED", "PUBLIC_DOMAIN"].includes(rightsStatus)) {
    throw new Error(t("rightsUploadRequired"));
  }
  const allowedTypes = kind === "cover" ? coverTypes : documentTypes;
  if (!allowedTypes.includes(file.type)) {
    throw new Error(t(kind === "cover" ? "coverFileType" : "pdfFileType"));
  }
  if (file.size > limits[kind]) {
    throw new Error(t(kind === "cover" ? "coverTooLarge" : "pdfTooLarge"));
  }

  const folder = kind === "cover" ? "covers" : "documents";
  const pathname = `library/${folder}/${crypto.randomUUID()}-${uploadName(file)}`;
  const result = await uploadPresigned(pathname, file, {
    access: "private",
    handleUploadUrl: `${API_BASE_URL}/api/admin/library/upload`,
    clientPayload: JSON.stringify({ kind, rightsStatus }),
    contentType: file.type,
    onUploadProgress: (event) => onProgress?.(event.percentage),
  });
  return result.pathname;
}

export async function discardBookUpload(pathname) {
  if (!pathname) return;
  await apiRequest("/api/admin/library/upload", { method: "DELETE", body: { pathname } });
}

export function bookAssetUrl(book, kind) {
  if (kind === "cover" && book.coverStorageKey) {
    return `${API_BASE_URL}/api/books/${encodeURIComponent(book.slug)}/cover`;
  }
  if (kind === "document" && book.documentStorageKey) {
    return `${API_BASE_URL}/api/books/${encodeURIComponent(book.slug)}/document`;
  }
  return kind === "cover" ? book.coverUrl : book.documentUrl;
}
