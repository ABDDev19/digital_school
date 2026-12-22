function secureUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const ipv4 = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)?.slice(1).map(Number);
    const privateIpv4 = ipv4 && (
      ipv4[0] === 0 || ipv4[0] === 10 || ipv4[0] === 127
      || (ipv4[0] === 169 && ipv4[1] === 254)
      || (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31)
      || (ipv4[0] === 192 && ipv4[1] === 168)
    );
    const localHostname = hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal");
    if (url.protocol !== "https:" || url.username || url.password || !hostname || privateIpv4 || localHostname || hostname === "[::1]" || hostname === "::1") return null;
    return url;
  } catch {
    return null;
  }
}

function hostMatches(hostname, approvedHostname) {
  return hostname === approvedHostname || hostname.endsWith(`.${approvedHostname}`);
}

export function isSecureGameUrl(value) {
  return Boolean(secureUrl(value));
}

export function isApprovedGameEmbed(originalUrl, embedUrl, permissionStatus) {
  if (permissionStatus !== "ALLOWED") return false;
  const original = secureUrl(originalUrl);
  const embed = secureUrl(embedUrl);
  if (!original || !embed) return false;
  const frontendOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => {
      try { return new URL(origin.trim()).origin; } catch { return ""; }
    })
    .filter(Boolean);
  if (frontendOrigins.includes(embed.origin)) return false;
  if (hostMatches(embed.hostname, original.hostname)) return true;

  const configuredHosts = (process.env.GAME_EMBED_ALLOWED_HOSTS || "")
    .split(",")
    .map((hostname) => hostname.trim().toLowerCase().replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
  return configuredHosts.some((hostname) => hostMatches(embed.hostname, hostname));
}
