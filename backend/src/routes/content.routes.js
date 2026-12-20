import { Router } from "express";
import { del } from "@vercel/blob";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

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

function validatePublishedGame(type, status, data, translations = []) {
  if (type !== "GAME" || status !== "PUBLISHED") return;
  let url;
  try { url = new URL(data?.entryUrl); } catch { url = null; }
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
  const indexPath = `${prefix}index.html`;
  let entryPath = "";
  try { entryPath = decodeURIComponent(url.pathname); } catch { entryPath = ""; }
  if (!assetPaths.includes(indexPath) || !entryPath.endsWith(`/${indexPath}`)) {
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

  res.json({ items, page: query.page, limit: query.limit, total });
});

router.post("/", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = createContentSchema.parse(req.body);
  const { translations, ...content } = values;

  if (content.status === "PUBLISHED" && translations.length !== 3) {
    throw new HttpError(422, "Add English, Dari, and Pashto translations before publishing.", "TRANSLATIONS_REQUIRED");
  }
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

    if (updated.status === "PUBLISHED") {
      const present = new Set(updated.translations.map((entry) => entry.language));
      if (!["EN", "FA", "PS"].every((language) => present.has(language))) {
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
