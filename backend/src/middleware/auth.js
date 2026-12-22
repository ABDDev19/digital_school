import { createHash } from "node:crypto";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";

export const sessionCookieName = "digital_school_session";

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    grade: user.grade,
    preferredLanguage: user.preferredLanguage.toLowerCase(),
    bookLanguage: user.bookLanguage?.toLowerCase() ?? null,
  };
}

export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.[sessionCookieName];
    if (!token) return next();

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: { user: true },
    });

    if (!session || session.expiresAt <= new Date() || !session.user.isActive) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      res.clearCookie(sessionCookieName, cookieOptions());
      return next();
    }

    req.auth = { user: session.user, sessionId: session.id };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAuth(req, res, next) {
  if (!req.auth?.user) {
    return next(new HttpError(401, "Please sign in to continue.", "UNAUTHENTICATED"));
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth?.user) {
      return next(new HttpError(401, "Please sign in to continue.", "UNAUTHENTICATED"));
    }
    if (!roles.includes(req.auth.user.role)) {
      return next(new HttpError(403, "You do not have access to this area.", "FORBIDDEN"));
    }
    return next();
  };
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}
