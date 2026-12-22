import assert from "node:assert/strict";
import test from "node:test";
import { isApprovedGameEmbed, isSecureGameUrl } from "../src/lib/game-security.js";

test("requires an HTTPS URL without credentials or local/private hosts", () => {
  assert.equal(isSecureGameUrl("https://scratch.mit.edu/projects/123/embed"), true);
  assert.equal(isSecureGameUrl("http://scratch.mit.edu/projects/123/embed"), false);
  assert.equal(isSecureGameUrl("https://student:secret@scratch.mit.edu/embed"), false);
  assert.equal(isSecureGameUrl("https://localhost/embed"), false);
  assert.equal(isSecureGameUrl("https://192.168.1.10/embed"), false);
});

test("allows same-host official embeds across different game providers only with permission", () => {
  const allowedExamples = [
    ["https://scratch.mit.edu/explore/projects/games/", "https://scratch.mit.edu/projects/123/embed"],
    ["https://www.mathplayground.com/", "https://www.mathplayground.com/embed/sample-game"],
  ];
  for (const [originalUrl, embedUrl] of allowedExamples) {
    assert.equal(isApprovedGameEmbed(originalUrl, embedUrl, "ALLOWED"), true);
    assert.equal(isApprovedGameEmbed(originalUrl, embedUrl, "UNKNOWN"), false);
    assert.equal(isApprovedGameEmbed(originalUrl, embedUrl, "BLOCKED"), false);
  }
});

test("allows a separate provider embed host only when explicitly configured", () => {
  const previous = process.env.GAME_EMBED_ALLOWED_HOSTS;
  const previousFrontendOrigins = process.env.FRONTEND_ORIGINS;
  process.env.GAME_EMBED_ALLOWED_HOSTS = "widgets.mathplayground.com,arcademics.com";
  process.env.FRONTEND_ORIGINS = "https://little-academy.test,http://localhost:5173";
  try {
    assert.equal(isApprovedGameEmbed("https://mathplayground.com/", "https://widgets.mathplayground.com/game/1", "ALLOWED"), true);
    assert.equal(isApprovedGameEmbed("https://roomrecess.com/", "https://arcademics.com/game/1", "ALLOWED"), true);
    assert.equal(isApprovedGameEmbed("https://mathplayground.com/", "https://widgets.mathplayground.com.attacker.test/game/1", "ALLOWED"), false);
    assert.equal(isApprovedGameEmbed("https://roomrecess.com/", "https://unlisted-game-host.test/game/1", "ALLOWED"), false);
    assert.equal(isApprovedGameEmbed("https://little-academy.test/", "https://little-academy.test/games/1", "ALLOWED"), false);
  } finally {
    if (previous === undefined) delete process.env.GAME_EMBED_ALLOWED_HOSTS;
    else process.env.GAME_EMBED_ALLOWED_HOSTS = previous;
    if (previousFrontendOrigins === undefined) delete process.env.FRONTEND_ORIGINS;
    else process.env.FRONTEND_ORIGINS = previousFrontendOrigins;
  }
});
