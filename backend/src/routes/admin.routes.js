import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

const router = Router();
const settingSchema = z.object({ value: z.unknown() });
const mediaSchema = z.object({
  url: z.string().url().max(2048),
  storageKey: z.string().trim().max(500).optional().nullable(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  fileSize: z.number().int().positive().optional().nullable(),
  translations: z.array(z.object({
    language: z.enum(["en", "fa", "ps"]),
    altText: z.string().trim().min(1).max(300),
  })).min(1).max(3),
}).superRefine((value, context) => {
  if (new Set(value.translations.map(({ language }) => language)).size !== value.translations.length) {
    context.addIssue({ code: "custom", path: ["translations"], message: "Add only one alt text per language." });
  }
});

router.get("/dashboard", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const startToday = new Date();
  startToday.setUTCHours(0, 0, 0, 0);
  const startWindow = new Date(startToday);
  startWindow.setUTCDate(startWindow.getUTCDate() - 29);
  const [students, newStudents, subjects, lessons, games, pages, drafts, media, viewsToday, viewsLast30Days, viewsTotal, recentStudents, dailyRows] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT", isActive: true } }),
    prisma.user.count({ where: { role: "STUDENT", createdAt: { gte: startWindow } } }),
    prisma.contentItem.count({ where: { type: "SUBJECT", status: "PUBLISHED" } }),
    prisma.contentItem.count({ where: { type: "LESSON", status: "PUBLISHED" } }),
    prisma.contentItem.count({ where: { type: "GAME", status: "PUBLISHED" } }),
    prisma.contentItem.count({ where: { type: "PAGE", status: "PUBLISHED" } }),
    prisma.contentItem.count({ where: { status: "DRAFT" } }),
    prisma.mediaAsset.count(),
    prisma.sitePageView.count({ where: { createdAt: { gte: startToday } } }),
    prisma.sitePageView.count({ where: { createdAt: { gte: startWindow } } }),
    prisma.sitePageView.count(),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      select: { id: true, name: true, grade: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.$queryRaw`
      SELECT to_char("createdAt", 'YYYY-MM-DD') AS "date",
        COUNT(*)::int AS "views"
      FROM "SitePageView"
      WHERE "createdAt" >= ${startWindow}
      GROUP BY 1
      ORDER BY 1 ASC
    `,
  ]);
  const viewByDate = new Map(dailyRows.map((row) => [row.date, Number(row.views)]));
  const dailyViews = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(startWindow);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, views: viewByDate.get(key) || 0 };
  });
  res.json({
    students,
    newStudents,
    subjects,
    lessons,
    games,
    pages,
    drafts,
    media,
    views: { today: viewsToday, last30Days: viewsLast30Days, allTime: viewsTotal, daily: dailyViews },
    recentStudents,
  });
});

router.get("/settings", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const settings = await prisma.siteSetting.findMany({ orderBy: { key: "asc" } });
  res.json({ settings });
});

router.put("/settings/:key", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const key = z.string().trim().min(2).max(120).regex(/^[a-zA-Z0-9._-]+$/).parse(req.params.key);
  const { value } = settingSchema.parse(req.body);
  const setting = await prisma.siteSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
  await prisma.auditLog.create({
    data: { actorId: req.auth.user.id, action: "UPDATE_SETTING", entityType: "SITE_SETTING", entityId: key },
  });
  res.json({ setting });
});

router.get("/media", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
  const limit = z.coerce.number().int().min(1).max(100).default(30).parse(req.query.limit);
  const [items, total] = await prisma.$transaction([
    prisma.mediaAsset.findMany({
      include: { translations: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.mediaAsset.count(),
  ]);
  res.json({ items, page, limit, total });
});

router.post("/media", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = mediaSchema.parse(req.body);
  const { translations, ...asset } = values;
  const item = await prisma.mediaAsset.create({
    data: {
      ...asset,
      uploadedById: req.auth.user.id,
      translations: { create: translations.map(({ language, ...fields }) => ({ ...fields, language: language.toUpperCase() })) },
    },
    include: { translations: true },
  });
  await prisma.auditLog.create({
    data: { actorId: req.auth.user.id, action: "CREATE", entityType: "MEDIA_ASSET", entityId: item.id },
  });
  res.status(201).json({ item });
});

router.delete("/media/:id", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const item = await prisma.mediaAsset.findUnique({ where: { id: req.params.id }, select: { id: true } });
  if (!item) throw new HttpError(404, "Media asset was not found.", "NOT_FOUND");
  await prisma.mediaAsset.delete({ where: { id: item.id } });
  await prisma.auditLog.create({
    data: { actorId: req.auth.user.id, action: "DELETE", entityType: "MEDIA_ASSET", entityId: item.id },
  });
  res.status(204).end();
});

export default router;
