import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db.js";

const router = Router();
const pageViewLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
});
const pageViewSchema = z.object({
  path: z.string().trim().min(1).max(512).regex(/^\/(?!\/)[^?#\s]*$/),
});

router.post("/page-view", pageViewLimiter, async (req, res) => {
  const { path } = pageViewSchema.parse(req.body);
  if (/^\/(?:admin|student|api)(?:\/|$)/i.test(path)) {
    return res.status(204).end();
  }
  await prisma.sitePageView.create({ data: { path } });
  return res.status(204).end();
});

export default router;
