import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";

const router = Router();
const languageMap = { en: "EN", fa: "FA", ps: "PS" };
const querySchema = z.object({
  lang: z.enum(["en", "fa", "ps"]).default("en"),
  type: z.enum(["PAGE", "SITE_SECTION", "SUBJECT", "CHAPTER", "LESSON", "QUIZ", "GAME"]).optional(),
  parentId: z.string().cuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

function toPublicItem(item) {
  const { data, translations, createdById, updatedById, ...visible } = item;
  return { ...visible, translation: translations[0] ?? null };
}

router.get("/", async (req, res) => {
  const query = querySchema.parse(req.query);
  const language = languageMap[query.lang];
  const where = {
    status: "PUBLISHED",
    ...(query.type ? { type: query.type } : {}),
    ...(query.parentId ? { parentId: query.parentId } : {}),
    translations: { some: { language } },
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
        createdAt: true,
        updatedAt: true,
        translations: { where: { language } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.contentItem.count({ where }),
  ]);

  res.json({ items: items.map(toPublicItem), page: query.page, limit: query.limit, total });
});

router.get("/:slug", async (req, res) => {
  const languageValue = z.enum(["en", "fa", "ps"]).default("en").parse(req.query.lang);
  const item = await prisma.contentItem.findFirst({
    where: {
      slug: req.params.slug,
      status: "PUBLISHED",
      translations: { some: { language: languageMap[languageValue] } },
    },
    select: {
      id: true,
      type: true,
      slug: true,
      status: true,
      sortOrder: true,
      isFeatured: true,
      parentId: true,
      createdAt: true,
      updatedAt: true,
      translations: { where: { language: languageMap[languageValue] } },
      parent: { select: { id: true, slug: true, type: true } },
      children: {
        where: { status: "PUBLISHED", translations: { some: { language: languageMap[languageValue] } } },
        select: {
          id: true,
          type: true,
          slug: true,
          sortOrder: true,
          translations: { where: { language: languageMap[languageValue] } },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!item) throw new HttpError(404, "Published content was not found in this language.", "CONTENT_NOT_FOUND");
  res.json({ item: { ...toPublicItem(item), children: item.children.map(toPublicItem) } });
});

export default router;
