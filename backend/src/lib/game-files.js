const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isSafeAssetPath(value) {
  if (typeof value !== "string" || !value || value.includes("\\") || value.startsWith("/") || value.startsWith("./")
    || /^[a-z][a-z0-9+.-]*:/i.test(value) || /[\0?#:]/.test(value)) return false;
  return value.split("/").every((part) => part && part !== "." && part !== ".." && part.length <= 180);
}

export function gameFileUrl(uploadId, assetPath) {
  if (!uuidPattern.test(uploadId || "") || !isSafeAssetPath(assetPath) || assetPath.length > 900) return null;
  const encodedPath = assetPath.split("/").map((part) => encodeURIComponent(part)).join("/");
  return "/api/game-files/" + uploadId + "/" + encodedPath;
}

export function gamePlayerUrl(data) {
  if (data?.accessType !== "ZIP_GAME" || !uuidPattern.test(data.uploadId || "")) return data?.entryUrl || null;
  const storagePrefix = "games/" + data.uploadId + "/";
  if (data.storagePrefix !== storagePrefix || !Array.isArray(data.assetPaths)) return data.entryUrl || null;

  let entryPath = "";
  try {
    const entryUrl = new URL(data.entryUrl);
    const prefixPath = "/" + storagePrefix;
    if (entryUrl.pathname.startsWith(prefixPath)) entryPath = decodeURIComponent(entryUrl.pathname.slice(prefixPath.length));
  } catch {
    const routePrefix = "/api/game-files/" + data.uploadId + "/";
    if (typeof data.entryUrl === "string" && data.entryUrl.startsWith(routePrefix)) {
      entryPath = decodeURIComponent(data.entryUrl.slice(routePrefix.length));
    }
  }

  if (!isSafeAssetPath(entryPath) || !data.assetPaths.includes(storagePrefix + entryPath)) return data.entryUrl || null;
  return gameFileUrl(data.uploadId, entryPath) || data.entryUrl || null;
}
