import { randomBytes } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { authPreferencesSchema } from "../lib/userPreferences.js";
import {
  cookieOptions,
  hashSessionToken,
  optionalAuth,
  publicUser,
  requireAuth,
  sessionCookieName,
} from "../middleware/auth.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_ATTEMPTS", message: "Too many sign-in attempts. Please try again later." } },
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

router.get("/me", optionalAuth, (req, res) => {
  res.json({ user: req.auth?.user ? publicUser(req.auth.user) : null });
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    const validPassword = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !validPassword || !user.isActive) {
      throw new HttpError(401, "Email or password is incorrect.", "INVALID_CREDENTIALS");
    }

    const rawToken = randomBytes(32).toString("base64url");
    const ttlDays = Math.min(Math.max(Number(process.env.SESSION_TTL_DAYS) || 7, 1), 30);
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

    await prisma.session.create({
      data: { tokenHash: hashSessionToken(rawToken), userId: user.id, expiresAt },
    });

    res.cookie(sessionCookieName, rawToken, {
      ...cookieOptions(),
      expires: expiresAt,
    });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.patch("/preferences", optionalAuth, requireAuth, async (req, res, next) => {
  try {
    const { preferredLanguage } = authPreferencesSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.auth.user.id },
      data: { preferredLanguage },
    });
    res.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const token = req.cookies?.[sessionCookieName];
    if (token) {
      await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
    }
    res.clearCookie(sessionCookieName, cookieOptions());
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/session", optionalAuth, requireAuth, (req, res) => {
  res.json({ user: publicUser(req.auth.user) });
});

export default router;
