import { uploadPresigned } from "@vercel/blob/client";
import { API_BASE_URL, apiRequest } from "./api.js";

const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const archiveContentType = "application/zip";

export async function uploadGameZip(file, onProgress) {
  if (!file || !file.name.toLowerCase().endsWith(".zip")) throw new Error("chooseZip");
  if (file.size > MAX_ZIP_BYTES) throw new Error("zipTooLarge");

  const uploadId = crypto.randomUUID();
  const archivePath = `game-archives/${uploadId}/archive.zip`;
  try {
    await uploadPresigned(archivePath, file, {
      access: "public",
      handleUploadUrl: `${API_BASE_URL}/api/admin/games/archive-upload`,
      clientPayload: JSON.stringify({ uploadId }),
      contentType: archiveContentType,
      addRandomSuffix: false,
      allowOverwrite: false,
      onUploadProgress: ({ percentage }) => onProgress?.(Math.min(70, Math.floor(percentage * 0.7)), "upload"),
    });
    onProgress?.(72, "processing");
    const result = await apiRequest("/api/admin/games/process", {
      method: "POST",
      body: { uploadId },
    });
    onProgress?.(100, "ready");
    return result;
  } catch (error) {
    await discardGameUploads(uploadId, []).catch(() => {});
    throw error;
  }
}

export async function importGameCollection(file, onProgress) {
  if (!file || !file.name.toLowerCase().endsWith(".zip")) throw new Error("chooseZip");
  if (file.size > MAX_ZIP_BYTES) throw new Error("zipTooLarge");

  const uploadId = crypto.randomUUID();
  const archivePath = `game-archives/${uploadId}/archive.zip`;
  try {
    await uploadPresigned(archivePath, file, {
      access: "public",
      handleUploadUrl: `${API_BASE_URL}/api/admin/games/archive-upload`,
      clientPayload: JSON.stringify({ uploadId }),
      contentType: archiveContentType,
      addRandomSuffix: false,
      allowOverwrite: false,
      onUploadProgress: ({ percentage }) => onProgress?.(Math.min(70, Math.floor(percentage * 0.7)), "upload"),
    });
    onProgress?.(72, "processing");
    const result = await apiRequest("/api/admin/games/import-collection", {
      method: "POST",
      body: { uploadId },
    });
    onProgress?.(100, "ready");
    return result;
  } catch (error) {
    await discardGameUploads(uploadId, []).catch(() => {});
    throw error;
  }
}

export function discardGameUploads(uploadId, paths = []) {
  return apiRequest("/api/admin/games/upload", {
    method: "DELETE",
    body: { uploadId, paths },
  });
}
