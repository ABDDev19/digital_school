import { createHash } from "node:crypto";

const approvedPdfHosts = new Set(["moe.gov.af", "www.moe.gov.af", "raw.githubusercontent.com"]);
const githubFilesPrefix = "/LiaBooks/Afghan-CurriculumBooks/main/files/";

export function isApprovedAfghanPdfUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && approvedPdfHosts.has(url.hostname)
      && (!url.port || url.port === "443")
      && !url.username
      && !url.password
      && (url.hostname !== "raw.githubusercontent.com" || url.pathname.startsWith(githubFilesPrefix))
      && url.pathname.toLowerCase().endsWith(".pdf");
  } catch {
    return false;
  }
}

export function alternateAfghanPdfUrl(value) {
  if (!isApprovedAfghanPdfUrl(value)) return null;
  const url = new URL(value);
  if (url.hostname === "raw.githubusercontent.com") {
    return `https://moe.gov.af/sites/default/files/${url.pathname.slice(githubFilesPrefix.length)}`;
  }
  const ministryPrefix = "/sites/default/files/";
  if (!url.pathname.startsWith(ministryPrefix)) return null;
  return `https://raw.githubusercontent.com${githubFilesPrefix}${url.pathname.slice(ministryPrefix.length)}`;
}

export function textbookSourcePath(value) {
  const url = new URL(value);
  const decoded = decodeURIComponent(url.pathname);
  const marker = "/files/";
  const index = decoded.lastIndexOf(marker);
  return (index >= 0 ? decoded.slice(index + marker.length) : `${url.hostname}${decoded}`).replace(/^\/+/, "");
}

export function textbookExternalSourceId(path) {
  return `afg-${createHash("sha256").update(path).digest("hex").slice(0, 20)}`;
}
