import { Router } from "express";
import { del } from "@vercel/blob";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";
import { starterGames } from "../data/starter-games.js";
import { isApprovedGameEmbed, isSecureGameUrl } from "../lib/game-security.js";
import { gamePlayerUrl } from "../lib/game-files.js";

const router = Router();
const contentTypeSchema = z.enum(["PAGE", "SITE_SECTION", "SUBJECT", "CHAPTER", "LESSON", "QUIZ", "GAME"]);
const statusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
const languageSchema = z.enum(["en", "fa", "ps"]);
const translationSchema = z.object({
  language: languageSchema,
  title: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(5000).optional().nullable(),
  body: z.record(z.string(), z.unknown()).optional(),
  seoTitle: z.string().trim().max(180).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});
const contentFieldsSchema = z.object({
  type: contentTypeSchema,
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: statusSchema.optional(),
  sortOrder: z.number().int().min(0).optional(),
  isFeatured: z.boolean().optional(),
  parentId: z.string().cuid().optional().nullable(),
  data: z.record(z.string(), z.unknown()).optional(),
});

function validateUniqueLanguages(value, context) {
  const languages = value.translations.map((entry) => entry.language);
  if (new Set(languages).size !== languages.length) {
    context.addIssue({ code: "custom", path: ["translations"], message: "Add only one translation per language." });
  }
}

const createContentSchema = contentFieldsSchema.extend({
  translations: z.array(translationSchema).min(1).max(3),
}).superRefine(validateUniqueLanguages);
const patchContentSchema = contentFieldsSchema.partial().extend({
  translations: z.array(translationSchema).max(3).optional(),
}).superRefine((value, context) => {
  if (Object.keys(value).length === 0) {
    context.addIssue({ code: "custom", message: "Provide at least one field to update." });
  }
  if (value.translations) validateUniqueLanguages(value, context);
});
const listQuerySchema = z.object({
  type: contentTypeSchema.optional(),
  status: statusSchema.optional(),
  parentId: z.string().cuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

function toPrismaTranslations(translations) {
  return translations.map(({ language, ...values }) => ({
    ...values,
    language: language.toUpperCase(),
  }));
}

function validateGameData(type, data) {
  if (type !== "GAME" || data?.accessType !== "EXTERNAL_LINK") return;
  const originalUrl = data.originalUrl || data.entryUrl;
  if (!isSecureGameUrl(originalUrl)) {
    throw new HttpError(422, "Use a valid HTTPS URL for the original game.", "INVALID_GAME_ORIGINAL_URL");
  }
  const playingMethod = data.playingMethod || "EXTERNAL";
  if (!["EMBEDDED", "EXTERNAL"].includes(playingMethod)) {
    throw new HttpError(422, "Choose embedded or external game playback.", "INVALID_GAME_PLAYING_METHOD");
  }
  const permissionStatus = data.embeddingPermissionStatus || "UNKNOWN";
  if (!["UNKNOWN", "ALLOWED", "BLOCKED"].includes(permissionStatus)) {
    throw new HttpError(422, "Choose a valid embedding permission status.", "INVALID_EMBED_PERMISSION");
  }
  if (data.embedUrl && !isSecureGameUrl(data.embedUrl)) {
    throw new HttpError(422, "Use a valid HTTPS URL for the official embed.", "INVALID_GAME_EMBED_URL");
  }
  if (playingMethod === "EMBEDDED" && !isApprovedGameEmbed(originalUrl, data.embedUrl, permissionStatus)) {
    throw new HttpError(422, "Embedded playback needs an HTTPS embed URL from the original game host or a backend-approved host, and provider permission must be marked allowed.", "GAME_EMBED_NOT_APPROVED");
  }
}

function validatePublishedGame(type, status, data, translations = []) {
  if (type !== "GAME" || status !== "PUBLISHED") return;
  let url;
  try { url = new URL(data?.entryUrl); } catch { url = null; }
  if (data?.accessType === "EXTERNAL_LINK") {
    if (!url || url.protocol !== "https:" || url.username || url.password || !data?.linkChecked) {
      throw new HttpError(422, "Open and check the external game link before publishing it.", "EXTERNAL_GAME_REVIEW_REQUIRED");
    }
    const english = translations.find((translation) => translation.language.toLowerCase() === "en");
    if (!english?.title?.trim() || !english?.summary?.trim() || !data?.subject?.trim()) {
      throw new HttpError(422, "Add an English title, description, and subject before publishing this external game.", "EXTERNAL_GAME_DETAILS_REQUIRED");
    }
    return;
  }
  const isVercelPublicBlob = url && (url.hostname === "public.blob.vercel-storage.com" || url.hostname.endsWith(".public.blob.vercel-storage.com"));
  if (!url || url.protocol !== "https:" || !isVercelPublicBlob) {
    throw new HttpError(422, "Upload a playable ZIP game before publishing it.", "GAME_UPLOAD_REQUIRED");
  }
  const prefix = data?.storagePrefix;
  const validPrefix = typeof prefix === "string" && /^games\/[a-zA-Z0-9-]+\/(?:[a-zA-Z0-9-]+\/)?$/.test(prefix);
  const assetPaths = data?.assetPaths;
  if (!validPrefix || !Array.isArray(assetPaths) || assetPaths.length < 1 || assetPaths.length > 250
    || assetPaths.some((path) => typeof path !== "string" || !path.startsWith(prefix) || path.slice(prefix.length).split("/").some((part) => !part || part === "." || part === ".."))) {
    throw new HttpError(422, "The uploaded game files are missing.", "GAME_UPLOAD_REQUIRED");
  }
  let entryPath = "";
  try { entryPath = decodeURIComponent(url.pathname).replace(/^\/+/, ""); } catch { entryPath = ""; }
  if (!entryPath.startsWith(prefix) || !assetPaths.includes(entryPath) || !/\.html?$/i.test(entryPath.slice(prefix.length))) {
    throw new HttpError(422, "The uploaded game entry file is missing.", "GAME_UPLOAD_REQUIRED");
  }
  const translationByLanguage = new Map(translations.map((translation) => [translation.language.toLowerCase(), translation]));
  const subjectTranslations = data?.subjectTranslations;
  if (["en", "fa", "ps"].some((language) => !translationByLanguage.get(language)?.summary?.trim())
    || ["en", "fa", "ps"].some((language) => typeof subjectTranslations?.[language] !== "string" || !subjectTranslations[language].trim())) {
    throw new HttpError(422, "Add a title, description, and subject in English, Dari, and Pashto before publishing.", "GAME_DETAILS_REQUIRED");
  }
}

async function deleteGameAssets(item) {
  if (item.type !== "GAME" || !Array.isArray(item.data?.assetPaths)) return;
  const prefix = typeof item.data.storagePrefix === "string" ? item.data.storagePrefix : `games/${item.id}/`;
  if (!/^games\/[a-zA-Z0-9-]+\/(?:[a-zA-Z0-9-]+\/)?$/.test(prefix)) return;
  const paths = [...new Set(item.data.assetPaths.filter((path) => typeof path === "string" && path.startsWith(prefix)))];
  if (!paths.length) return;
  try {
    await del(paths);
  } catch (error) {
    console.warn("Could not remove uploaded game files", { name: error?.name });
  }
}

async function writeAudit(tx, req, action, entityId, metadata) {
  await tx.auditLog.create({
    data: {
      actorId: req.auth.user.id,
      action,
      entityType: "CONTENT_ITEM",
      entityId,
      metadata,
    },
  });
}

router.get("/", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const where = {
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.parentId ? { parentId: query.parentId } : {}),
    ...(query.q ? { OR: [{ slug: { contains: query.q, mode: "insensitive" } }, { translations: { some: { title: { contains: query.q, mode: "insensitive" } } } }] } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.contentItem.findMany({
      where,
      include: { translations: true },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.contentItem.count({ where }),
  ]);

  res.json({
    items: items.map((item) => item.type === "GAME" && item.data?.accessType === "ZIP_GAME"
      ? { ...item, data: { ...item.data, playUrl: gamePlayerUrl(item.data) } }
      : item),
    page: query.page,
    limit: query.limit,
    total,
  });
});

router.post("/starter-games", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const existing = await prisma.contentItem.findMany({
    where: { slug: { in: starterGames.map((game) => game.slug) } },
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((item) => item.slug));
  const pending = starterGames.filter((game) => !existingSlugs.has(game.slug));
  const created = await prisma.$transaction(async (tx) => {
    const rows = [];
    for (const [index, game] of pending.entries()) {
      const item = await tx.contentItem.create({
        data: {
          type: "GAME",
          slug: game.slug,
          status: "DRAFT",
          sortOrder: index + 1,
          createdById: req.auth.user.id,
          updatedById: req.auth.user.id,
          data: {
            accessType: "EXTERNAL_LINK",
            provider: game.title,
            originalUrl: game.url,
            entryUrl: game.url,
            language: "en",
            playingMethod: "EXTERNAL",
            embeddingPermissionStatus: "UNKNOWN",
            grade: game.grade,
            minGrade: game.minGrade,
            maxGrade: game.maxGrade,
            subject: game.subject,
            subjectTranslations: { en: game.subject },
            linkChecked: false,
          },
          translations: {
            create: [{ language: "EN", title: game.title, summary: game.description }],
          },
        },
        include: { translations: true },
      });
      await writeAudit(tx, req, "CREATE", item.id, { type: "GAME", slug: item.slug, source: "STARTER_EXTERNAL_LINK" });
      rows.push(item);
    }
    return rows;
  });
  res.status(201).json({ created: created.length, skipped: existingSlugs.size, items: created });
});

router.post("/", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = createContentSchema.parse(req.body);
  const { translations, ...content } = values;

  const requiredTranslationCount = content.type === "GAME" && content.data?.accessType === "EXTERNAL_LINK" ? 1 : 3;
  if (content.status === "PUBLISHED" && translations.length !== requiredTranslationCount) {
    throw new HttpError(422, "Add English, Dari, and Pashto translations before publishing.", "TRANSLATIONS_REQUIRED");
  }
  validateGameData(content.type, content.data);
  validatePublishedGame(content.type, content.status || "DRAFT", content.data, translations);

  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.contentItem.create({
      data: {
        ...content,
        createdById: req.auth.user.id,
        updatedById: req.auth.user.id,
        translations: { create: toPrismaTranslations(translations) },
      },
      include: { translations: true },
    });
    await writeAudit(tx, req, "CREATE", created.id, { type: created.type, slug: created.slug });
    return created;
  });

  res.status(201).json({ item });
});

router.get("/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const item = await prisma.contentItem.findUnique({
    where: { id: req.params.id },
    include: { translations: true, parent: { select: { id: true, slug: true, type: true } } },
  });
  if (!item) throw new HttpError(404, "Content was not found.", "NOT_FOUND");
  res.json({ item });
});

router.patch("/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = patchContentSchema.parse(req.body);
  const { translations, ...content } = values;

  const item = await prisma.$transaction(async (tx) => {
    const existing = await tx.contentItem.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "Content was not found.", "NOT_FOUND");

    if (translations) {
      for (const translation of toPrismaTranslations(translations)) {
        const { language, ...translatedFields } = translation;
        await tx.contentTranslation.upsert({
          where: { contentItemId_language: { contentItemId: existing.id, language } },
          create: { contentItemId: existing.id, language, ...translatedFields },
          update: translatedFields,
        });
      }
    }

    const updated = await tx.contentItem.update({
      where: { id: existing.id },
      data: { ...content, updatedById: req.auth.user.id },
      include: { translations: true },
    });

    validateGameData(updated.type, updated.data);
    if (updated.status === "PUBLISHED") {
      const present = new Set(updated.translations.map((entry) => entry.language));
      const requiredLanguages = updated.type === "GAME" && updated.data?.accessType === "EXTERNAL_LINK" ? ["EN"] : ["EN", "FA", "PS"];
      if (!requiredLanguages.every((language) => present.has(language))) {
        throw new HttpError(422, "Add English, Dari, and Pashto translations before publishing.", "TRANSLATIONS_REQUIRED");
      }
    }
    validatePublishedGame(updated.type, updated.status, updated.data, updated.translations);

    await writeAudit(tx, req, "UPDATE", updated.id, { status: updated.status, slug: updated.slug });
    return updated;
  });

  res.json({ item });
});

router.delete("/:id", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const deletedItem = await prisma.$transaction(async (tx) => {
    const item = await tx.contentItem.findUnique({
      where: { id: req.params.id },
      select: { id: true, slug: true, type: true, data: true, _count: { select: { children: true } } },
    });
    if (!item) throw new HttpError(404, "Content was not found.", "NOT_FOUND");
    if (item._count.children > 0) {
      throw new HttpError(409, "Move or remove its child content before deleting this item.", "HAS_CHILDREN");
    }
    await tx.contentItem.delete({ where: { id: item.id } });
    await writeAudit(tx, req, "DELETE", item.id, { slug: item.slug });
    return item;
  });

  await deleteGameAssets(deletedItem);

  res.status(204).end();
});

export { createContentSchema };
export default router;
