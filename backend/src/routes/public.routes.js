import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { isApprovedGameEmbed } from "../lib/game-security.js";
import { gamePlayerUrl } from "../lib/game-files.js";

const router = Router();
const languageMap = { en: "EN", fa: "FA", ps: "PS" };
const querySchema = z.object({
  lang: z.enum(["en", "fa", "ps"]).default("en"),
  type: z.enum(["PAGE", "SITE_SECTION", "SUBJECT", "CHAPTER", "LESSON", "QUIZ", "GAME"]).optional(),
  parentId: z.string().cuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

function toPublicItem(item, language = "en") {
  const { data, translations, createdById, updatedById, ...visible } = item;
  const subjectTranslations = data?.subjectTranslations && typeof data.subjectTranslations === "object" ? data.subjectTranslations : {};
  const subject = subjectTranslations[language] || data?.subject || data?.category || "";
  const isExternalGame = item.type === "GAME" && data?.accessType === "EXTERNAL_LINK";
  const entryUrl = item.type === "GAME" ? gamePlayerUrl(data) : data?.entryUrl || null;
  const originalUrl = data?.originalUrl || entryUrl;
  const playingMethod = data?.playingMethod || (isExternalGame ? "EXTERNAL" : "EMBEDDED");
  const embeddingPermissionStatus = data?.embeddingPermissionStatus || "UNKNOWN";
  const approvedEmbedUrl = isExternalGame
    ? (isApprovedGameEmbed(originalUrl, data?.embedUrl, embeddingPermissionStatus) ? data.embedUrl : null)
    : entryUrl;
  return {
    ...visible,
    ...(item.type === "GAME" ? {
      game: {
        subject,
        category: subject,
        grade: data?.grade || "All grades",
        durationMinutes: data?.durationMinutes || null,
        entryUrl: entryUrl || (isExternalGame ? originalUrl : null),
        accessType: data?.accessType || "ZIP_GAME",
        provider: data?.provider || null,
        language: data?.language || "en",
        minGrade: data?.minGrade || null,
        maxGrade: data?.maxGrade || null,
        thumbnailUrl: data?.thumbnailUrl || null,
        originalUrl,
        embedUrl: approvedEmbedUrl,
        playingMethod: isExternalGame && !approvedEmbedUrl ? "EXTERNAL" : playingMethod,
        embeddingPermissionStatus,
      },
    } : {}),
    ...(item.type === "SUBJECT" ? {
      subject: { grade: data?.grade || "All grades" },
    } : {}),
    translation: translations.find((entry) => entry.language?.toLowerCase() === language)
      || translations.find((entry) => entry.language === "EN")
      || translations[0]
      || null,
  };
}

router.get("/", async (req, res) => {
  const query = querySchema.parse(req.query);
  const language = languageMap[query.lang];
  const where = {
    status: "PUBLISHED",
    ...(query.type ? { type: query.type } : {}),
    ...(query.parentId ? { parentId: query.parentId } : {}),
    ...(query.type === "GAME"
      ? { translations: { some: {} } }
      : { translations: { some: { language } } }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.contentItem.findMany({
      where,
      select: {
        id: true,
        type: true,
        slug: true,
        status: true,
        sortOrder: true,
        isFeatured: true,
        parentId: true,
        data: true,
        createdAt: true,
        updatedAt: true,
        translations: { where: query.type === "GAME" ? { language: { in: [language, "EN"] } } : { language } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.contentItem.count({ where }),
  ]);

  res.json({ items: items.map((item) => toPublicItem(item, query.lang)), page: query.page, limit: query.limit, total });
});

router.get("/:slug", async (req, res) => {
  const languageValue = z.enum(["en", "fa", "ps"]).default("en").parse(req.query.lang);
  const item = await prisma.contentItem.findFirst({
    where: {
      slug: req.params.slug,
      status: "PUBLISHED",
      OR: [
        { type: { not: "GAME" }, translations: { some: { language: languageMap[languageValue] } } },
        { type: "GAME", translations: { some: { language: { in: [languageMap[languageValue], "EN"] } } } },
      ],
    },
    select: {
      id: true,
      type: true,
      slug: true,
      status: true,
      sortOrder: true,
      isFeatured: true,
      parentId: true,
      data: true,
      createdAt: true,
      updatedAt: true,
      translations: { where: { language: { in: [languageMap[languageValue], "EN"] } } },
      parent: { select: { id: true, slug: true, type: true } },
      children: {
        where: { status: "PUBLISHED", translations: { some: { language: languageMap[languageValue] } } },
        select: {
          id: true,
          type: true,
          slug: true,
          sortOrder: true,
          data: true,
          translations: { where: { language: { in: [languageMap[languageValue], "EN"] } } },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!item) throw new HttpError(404, "Published content was not found in this language.", "CONTENT_NOT_FOUND");
  res.json({ item: { ...toPublicItem(item, languageValue), children: item.children.map((child) => toPublicItem(child, languageValue)) } });
});

export default router;
