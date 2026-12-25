import { createHash } from "node:crypto";

const approvedPdfHosts = new Set(["moe.gov.af", "www.moe.gov.af", "raw.githubusercontent.com"]);

export function isApprovedAfghanPdfUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:"
      && approvedPdfHosts.has(url.hostname)
      && (!url.port || url.port === "443")
      && !url.username
      && !url.password
      && url.pathname.toLowerCase().endsWith(".pdf");
  } catch {
    return false;
  }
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
