import { Router } from "express";
import { z } from "zod";
import { del, issueSignedToken, presignUrl } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import { isApprovedAfghanPdfUrl } from "../lib/textbook-import.js";
import { optionalAuth, requireRole } from "../middleware/auth.js";

const router = Router();
const languageMap = { en: "EN", fa: "FA", ps: "PS" };
const languageSchema = z.enum(["en", "fa", "ps"]);
const statusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
const rightsSchema = z.enum(["UNREVIEWED", "LINK_ONLY", "AUTHORIZED", "PUBLIC_DOMAIN"]);
const pdfVerificationSchema = z.enum(["PENDING", "VERIFIED", "BROKEN"]);
const secureUrl = z.string().url().max(2048).refine((value) => URL.canParse(value) && new URL(value).protocol === "https:", "Use an HTTPS link.");
const coverStorageKeySchema = z.string().trim().min(1).max(512).regex(/^library\/covers\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpe?g|webp)$/i, "Use an uploaded cover image.");
const documentStorageKeySchema = z.string().trim().min(1).max(512).regex(/^library\/documents\/[A-Za-z0-9][A-Za-z0-9._-]*\.pdf$/i, "Use an uploaded PDF.");
const uploadPayloadSchema = z.object({ kind: z.enum(["cover", "document"]), rightsStatus: rightsSchema });

const translationSchema = z.object({
  language: languageSchema,
  title: z.string().trim().min(1).max(220),
  summary: z.string().trim().max(8000).optional().nullable(),
  body: z.unknown().optional().nullable(),
});
const translationsSchema = z.array(translationSchema).min(1).max(3).superRefine(assertUniqueLanguages);
const subjectTranslationsSchema = z.array(z.object({
  language: languageSchema,
  name: z.string().trim().min(1).max(180),
  description: z.string().trim().max(3000).optional().nullable(),
})).min(1).max(3).superRefine(assertUniqueLanguages);

function assertUniqueLanguages(values, context) {
  if (new Set(values.map((item) => item.language)).size !== values.length) {
    context.addIssue({ code: "custom", message: "Use each language only once." });
  }
}

function titleTranslationsAreComplete(translations) {
  const languages = new Set(translations.map((entry) => entry.language));
  return ["en", "fa", "ps"].every((language) => languages.has(language));
}

function validatePublish(values, context) {
  if (values.status === "PUBLISHED" && !titleTranslationsAreComplete(values.translations)) {
    context.addIssue({ code: "custom", path: ["translations"], message: "Add English, Dari, and Pashto translations before publishing." });
  }
  if (values.status === "PUBLISHED" && values.rightsStatus === "UNREVIEWED") {
    context.addIssue({ code: "custom", path: ["rightsStatus"], message: "Review the source and distribution rights before publishing." });
  }
  if (values.status === "PUBLISHED" && !values.documentStorageKey) {
    context.addIssue({ code: "custom", path: ["documentStorageKey"], message: "Upload an approved PDF to Little Academy private storage before publishing." });
  }
  if (values.documentUrl && values.rightsStatus === "UNREVIEWED") {
    context.addIssue({ code: "custom", path: ["documentUrl"], message: "A document link needs a reviewed rights status." });
  }
  if (values.documentStorageKey && !["AUTHORIZED", "PUBLIC_DOMAIN"].includes(values.rightsStatus)) {
    context.addIssue({ code: "custom", path: ["documentStorageKey"], message: "Uploading a PDF requires confirmed permission or public-domain status." });
  }
}

function validateStorageKey(value, expectedPrefix) {
  return value.startsWith(expectedPrefix) && !value.split("/").some((segment) => segment === ".." || segment === "");
}

function assertUploadRights(payload) {
  if (!["AUTHORIZED", "PUBLIC_DOMAIN"].includes(payload.rightsStatus)) {
    throw new HttpError(422, "Confirm permission or public-domain status before uploading a book file.", "RIGHTS_REVIEW_REQUIRED");
  }
}

function blobStorageConfigured() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

async function deleteStoredFiles(keys) {
  const paths = [...new Set(keys.filter(Boolean))];
  if (!paths.length) return;
  try {
    await del(paths);
  } catch (error) {
    console.warn("Could not remove an unused library file", { name: error?.name });
  }
}

async function redirectToPrivateBlob(res, pathname) {
  if (!blobStorageConfigured()) {
    throw new HttpError(503, "Book file storage is not connected yet.", "STORAGE_NOT_CONFIGURED");
  }
  const validUntil = Date.now() + 10 * 60 * 1000;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, {
    operation: "get",
    pathname,
    access: "private",
    validUntil,
  });
  res.set("Cache-Control", "private, no-store");
  res.redirect(302, presignedUrl);
}

const bookFields = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  gradeNumber: z.number().int().min(1).max(12),
  subjectId: z.string().cuid(),
  contentLanguage: languageSchema,
  status: statusSchema.default("DRAFT"),
  rightsStatus: rightsSchema.default("UNREVIEWED"),
  sortOrder: z.number().int().min(0).default(0),
  edition: z.string().trim().max(120).optional().nullable(),
  publisher: z.string().trim().max(180).optional().nullable(),
  publicationInfo: z.string().trim().max(5000).optional().nullable(),
  coverUrl: secureUrl.optional().nullable(),
  coverStorageKey: coverStorageKeySchema.optional().nullable(),
  documentUrl: secureUrl.optional().nullable(),
  documentStorageKey: documentStorageKeySchema.optional().nullable(),
  sourceUrl: secureUrl.optional().nullable(),
  translations: translationsSchema,
});
const createBookSchema = bookFields.superRefine(validatePublish);
const patchBookSchema = bookFields.partial().superRefine((values, context) => {
  if (!Object.keys(values).length) {
    context.addIssue({ code: "custom", message: "Provide at least one field to update." });
  }
  if ((values.gradeNumber === undefined) !== (values.subjectId === undefined)) {
    context.addIssue({ code: "custom", message: "Choose both a grade and a subject." });
  }
  if (values.translations) assertUniqueLanguages(values.translations, context);
});

const subjectSchema = z.object({
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  translations: subjectTranslationsSchema,
});
const chapterSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: statusSchema.default("DRAFT"),
  sortOrder: z.number().int().min(0).default(0),
  translations: translationsSchema,
});
const patchChapterSchema = chapterSchema.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");
const lessonSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  status: statusSchema.default("DRAFT"),
  sortOrder: z.number().int().min(0).default(0),
  translations: translationsSchema,
});
const patchLessonSchema = lessonSchema.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.");

const importedBookSchema = z.object({
  externalSourceId: z.string().trim().regex(/^afg-[a-f0-9]{20}$/),
  title: z.partialRecord(z.enum(["en", "fa", "ps"]), z.string().trim().min(1).max(220)).refine((titles) => Object.keys(titles).length > 0),
  language: z.enum(["fa", "ps"]),
  grade: z.number().int().min(1).max(12),
  subject: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  subjectTitle: z.partialRecord(z.enum(["en", "fa", "ps"]), z.string().trim().min(1).max(180)).optional(),
  bookType: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
  publisher: z.string().trim().max(180).optional(),
  pdfSourceUrl: secureUrl.refine(isApprovedAfghanPdfUrl, "Use a PDF URL from an approved source."),
  originalPdfSourceUrl: secureUrl.refine(isApprovedAfghanPdfUrl, "Use a PDF URL from an approved source.").optional(),
  sourcePageUrl: secureUrl.refine((value) => URL.canParse(value) && ["moe.gov.af", "www.moe.gov.af", "github.com"].includes(new URL(value).hostname), "Use an approved source catalog page."),
  verification: z.object({
    status: z.literal("verified"),
    checkedAt: z.string().datetime(),
    httpStatus: z.number().int().min(100).max(599).nullable(),
    contentType: z.string().max(160).nullable(),
    fileSizeBytes: z.number().int().nonnegative().max(2_147_483_647).nullable(),
  }),
}).superRefine((record, context) => {
  if (!record.title[record.language]) context.addIssue({ code: "custom", path: ["title", record.language], message: "Include the source-language title." });
});
const importBatchSchema = z.object({ records: z.array(importedBookSchema).min(1).max(50) });
const readingProgressSchema = z.object({ page: z.number().int().min(1).max(100_000) });
const bookmarkSchema = z.object({ page: z.number().int().min(1).max(100_000), label: z.string().trim().max(180).optional().nullable() });

function translatedCreates(translations) {
  return translations.map(({ language, ...fields }) => ({ ...fields, language: languageMap[language] }));
}

async function requireCompleteTranslations(translations, status, entityName) {
  if (status !== "PUBLISHED") return;
  const present = new Set(translations.map((item) => item.language));
  if (!["EN", "FA", "PS"].every((language) => present.has(language))) {
    throw new HttpError(422, `Add English, Dari, and Pashto translations before publishing this ${entityName}.`, "TRANSLATIONS_REQUIRED");
  }
}

async function requireSubjectTranslations(tx, subjectId, status) {
  if (status !== "PUBLISHED") return;
  const entries = await tx.subjectTranslation.findMany({ where: { subjectId }, select: { language: true } });
  if (!["EN", "FA", "PS"].every((language) => entries.some((entry) => entry.language === language))) {
    throw new HttpError(422, "Add English, Dari, and Pashto subject names before publishing this book.", "SUBJECT_TRANSLATIONS_REQUIRED");
  }
}

async function writeAudit(tx, req, action, entityType, entityId, metadata = {}) {
  await tx.auditLog.create({
    data: { actorId: req.auth.user.id, action, entityType, entityId, metadata },
  });
}

function languageFromQuery(value) {
  return languageSchema.default("en").parse(value).toLowerCase();
}

function studentGrade(req, requestedGrade) {
  if (req.auth?.user?.role !== "STUDENT") return requestedGrade;
  const match = String(req.auth.user.grade || "").match(/\d{1,2}/);
  if (!match) throw new HttpError(403, "A grade must be set on this student account before accessing books.", "GRADE_REQUIRED");
  const ownGrade = Number(match[0]);
  if (requestedGrade && requestedGrade !== ownGrade) {
    throw new HttpError(403, "This book is outside the grade assigned to your account.", "GRADE_RESTRICTED");
  }
  return ownGrade;
}

function studentPreferredBookLanguage(req) {
  if (req.auth?.user?.role !== "STUDENT") return null;
  const preferred = String(req.auth.user.bookLanguage || "").toLowerCase();
  return ["fa", "ps"].includes(preferred) ? preferred : null;
}

function requirePreferredBookLanguage(req, contentLanguage) {
  const preferred = studentPreferredBookLanguage(req);
  if (preferred && contentLanguage !== languageMap[preferred]) {
    throw new HttpError(403, "This book is not in the language selected for your student account.", "BOOK_LANGUAGE_RESTRICTED");
  }
}

function publicBook(item, language) {
  const translation = item.translations?.find((entry) => entry.language === languageMap[language])
    ?? item.translations?.find((entry) => entry.language === item.contentLanguage)
    ?? item.translations?.[0]
    ?? null;
  const { gradeSubject, translations, coverStorageKey, documentStorageKey, sourceUrl, sourcePageUrl, pdfSourceUrl, externalSourceId, pdfHttpStatus, pdfContentType, pdfFileSizeBytes, ...book } = item;
  return {
    ...book,
    coverUrl: coverStorageKey ? `/api/books/${encodeURIComponent(book.slug)}/cover` : book.coverUrl,
    documentUrl: documentStorageKey ? `/api/books/${encodeURIComponent(book.slug)}/document` : null,
    translation,
    grade: gradeSubject?.grade?.number,
    subject: gradeSubject?.subject ? {
      id: gradeSubject.subject.id,
      slug: gradeSubject.subject.slug,
      translation: gradeSubject.subject.translations?.find((entry) => entry.language === languageMap[language])
        ?? gradeSubject.subject.translations?.find((entry) => entry.language === item.contentLanguage)
        ?? gradeSubject.subject.translations?.[0]
        ?? null,
    } : null,
  };
}

router.get("/grades", async (req, res) => {
  const grades = await prisma.grade.findMany({
    where: {
      gradeSubjects: {
        some: {
          books: {
            some: {
              status: "PUBLISHED",
              documentStorageKey: { not: null },
            },
          },
        },
      },
    },
    select: { id: true, number: true },
    orderBy: { number: "asc" },
  });
  res.json({ grades });
});

router.get("/subjects", optionalAuth, async (req, res) => {
  const query = z.object({
    lang: languageSchema.default("en"),
    grade: z.coerce.number().int().min(1).max(12).optional(),
  }).parse(req.query);
  const displayLanguage = query.lang;
  const contentLanguage = studentPreferredBookLanguage(req);
  const grade = studentGrade(req, query.grade);
  const subjects = await prisma.subject.findMany({
    where: {
      gradeSubjects: {
        some: {
          ...(grade ? { grade: { number: grade } } : {}),
          books: { some: {
            status: "PUBLISHED",
            documentStorageKey: { not: null },
            ...(contentLanguage ? { contentLanguage: languageMap[contentLanguage] } : {}),
          } },
        },
      },
    },
    select: { id: true, slug: true, translations: true },
    orderBy: { slug: "asc" },
  });
  res.json({ items: subjects.map((subject) => ({
    ...subject,
    translation: subject.translations.find((entry) => entry.language === languageMap[displayLanguage])
      ?? subject.translations.find((entry) => entry.language === languageMap[contentLanguage])
      ?? subject.translations[0]
      ?? null,
  })) });
});

router.get("/books", optionalAuth, async (req, res) => {
  const query = z.object({
    lang: languageSchema.default("en"),
    contentLanguage: languageSchema.optional(),
    grade: z.coerce.number().int().min(1).max(12).optional(),
    subject: z.string().trim().max(140).optional(),
    q: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(24),
  }).parse(req.query);
  const displayLanguage = query.lang;
  const contentLanguage = studentPreferredBookLanguage(req) || query.contentLanguage;
  const grade = studentGrade(req, query.grade);
  const where = {
    status: "PUBLISHED",
    documentStorageKey: { not: null },
    ...(contentLanguage ? { contentLanguage: languageMap[contentLanguage] } : {}),
    ...(grade ? { gradeSubject: { grade: { number: grade } } } : {}),
    ...(query.subject ? { gradeSubject: { ...(grade ? { grade: { number: grade } } : {}), subject: { slug: query.subject } } } : {}),
    ...(query.q ? { translations: { some: { title: { contains: query.q, mode: "insensitive" } } } } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.book.findMany({
      where,
      include: {
        gradeSubject: { include: { grade: { select: { number: true } }, subject: { include: { translations: true } } } },
        translations: true,
        _count: { select: { chapters: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.book.count({ where }),
  ]);
  res.json({ items: items.map((item) => publicBook(item, displayLanguage)), page: query.page, limit: query.limit, total });
});

router.get("/books/:slug", optionalAuth, async (req, res) => {
  const language = languageFromQuery(req.query.lang);
  const contentLanguage = studentPreferredBookLanguage(req);
  const item = await prisma.book.findFirst({
    where: {
      slug: req.params.slug,
      status: "PUBLISHED",
      documentStorageKey: { not: null },
      ...(contentLanguage ? { contentLanguage: languageMap[contentLanguage] } : {}),
    },
    include: {
      gradeSubject: { include: { grade: { select: { number: true } }, subject: { include: { translations: true } } } },
      translations: true,
      chapters: {
        where: { status: "PUBLISHED", translations: { some: { language: languageMap[language] } } },
        include: {
          translations: { where: { language: languageMap[language] } },
          lessons: {
            where: { status: "PUBLISHED", translations: { some: { language: languageMap[language] } } },
            include: { translations: { where: { language: languageMap[language] } } },
            orderBy: { sortOrder: "asc" },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!item) throw new HttpError(404, "Published book not found in this language.", "BOOK_NOT_FOUND");
  const grade = studentGrade(req, undefined);
  if (grade && item.gradeSubject?.grade?.number !== grade) {
    throw new HttpError(403, "This book is outside the grade assigned to your account.", "GRADE_RESTRICTED");
  }
  requirePreferredBookLanguage(req, item.contentLanguage);
  res.json({ item: publicBook(item, language) });
});

router.get("/books/:slug/cover", optionalAuth, async (req, res) => {
  const item = await prisma.book.findUnique({
    where: { slug: req.params.slug },
    select: { status: true, contentLanguage: true, coverStorageKey: true, gradeSubject: { select: { grade: { select: { number: true } } } } },
  });
  if (!item?.coverStorageKey || (item.status !== "PUBLISHED" && req.auth?.user?.role !== "ADMIN")) {
    throw new HttpError(404, "Book cover not found.", "ASSET_NOT_FOUND");
  }
  const grade = studentGrade(req, undefined);
  if (grade && item.gradeSubject?.grade?.number !== grade) {
    throw new HttpError(403, "This book is outside the grade assigned to your account.", "GRADE_RESTRICTED");
  }
  requirePreferredBookLanguage(req, item.contentLanguage);
  await redirectToPrivateBlob(res, item.coverStorageKey);
});

async function readableBookForStudent(req, slug) {
  const item = await prisma.book.findFirst({
    where: { slug, status: "PUBLISHED", documentStorageKey: { not: null } },
    select: {
      id: true,
      contentLanguage: true,
      gradeSubject: { select: { grade: { select: { number: true } } } },
    },
  });
  if (!item) throw new HttpError(404, "This book is not available in the Little Academy reader.", "BOOK_NOT_AVAILABLE");
  const grade = studentGrade(req, undefined);
  if (grade && item.gradeSubject?.grade?.number !== grade) {
    throw new HttpError(403, "This book is outside the grade assigned to your account.", "GRADE_RESTRICTED");
  }
  requirePreferredBookLanguage(req, item.contentLanguage);
  return item;
}

router.get("/books/:slug/progress", optionalAuth, requireRole("STUDENT"), async (req, res) => {
  const item = await readableBookForStudent(req, req.params.slug);
  const progress = await prisma.bookReadingProgress.findUnique({
    where: { userId_bookId: { userId: req.auth.user.id, bookId: item.id } },
    select: { lastPage: true, updatedAt: true },
  });
  res.json({ progress: progress || { lastPage: 1, updatedAt: null } });
});

router.put("/books/:slug/progress", optionalAuth, requireRole("STUDENT"), async (req, res) => {
  const values = readingProgressSchema.parse(req.body);
  const item = await readableBookForStudent(req, req.params.slug);
  const progress = await prisma.bookReadingProgress.upsert({
    where: { userId_bookId: { userId: req.auth.user.id, bookId: item.id } },
    create: { userId: req.auth.user.id, bookId: item.id, lastPage: values.page },
    update: { lastPage: values.page },
    select: { lastPage: true, updatedAt: true },
  });
  res.json({ progress });
});

router.get("/books/:slug/bookmarks", optionalAuth, requireRole("STUDENT"), async (req, res) => {
  const item = await readableBookForStudent(req, req.params.slug);
  const bookmarks = await prisma.bookBookmark.findMany({
    where: { userId: req.auth.user.id, bookId: item.id },
    orderBy: { page: "asc" },
    select: { id: true, page: true, label: true, createdAt: true },
  });
  res.json({ bookmarks });
});

router.post("/books/:slug/bookmarks", optionalAuth, requireRole("STUDENT"), async (req, res) => {
  const values = bookmarkSchema.parse(req.body);
  const item = await readableBookForStudent(req, req.params.slug);
  const bookmark = await prisma.bookBookmark.upsert({
    where: { userId_bookId_page: { userId: req.auth.user.id, bookId: item.id, page: values.page } },
    create: { userId: req.auth.user.id, bookId: item.id, page: values.page, label: values.label || null },
    update: { label: values.label || null },
    select: { id: true, page: true, label: true, createdAt: true },
  });
  res.status(201).json({ bookmark });
});

router.delete("/books/:slug/bookmarks/:page", optionalAuth, requireRole("STUDENT"), async (req, res) => {
  const item = await readableBookForStudent(req, req.params.slug);
  const page = z.coerce.number().int().min(1).max(100_000).parse(req.params.page);
  await prisma.bookBookmark.deleteMany({ where: { userId: req.auth.user.id, bookId: item.id, page } });
  res.status(204).end();
});

router.get("/books/:slug/document", optionalAuth, requireRole("STUDENT", "ADMIN"), async (req, res) => {
  const item = await prisma.book.findUnique({
    where: { slug: req.params.slug },
    select: { status: true, rightsStatus: true, contentLanguage: true, documentStorageKey: true, gradeSubject: { select: { grade: { select: { number: true } } } } },
  });
  if (!item?.documentStorageKey || !["AUTHORIZED", "PUBLIC_DOMAIN"].includes(item.rightsStatus) || (item.status !== "PUBLISHED" && req.auth?.user?.role !== "ADMIN")) {
    throw new HttpError(404, "Book PDF not found.", "ASSET_NOT_FOUND");
  }
  const grade = studentGrade(req, undefined);
  if (grade && item.gradeSubject?.grade?.number !== grade) {
    throw new HttpError(403, "This book is outside the grade assigned to your account.", "GRADE_RESTRICTED");
  }
  requirePreferredBookLanguage(req, item.contentLanguage);
  await redirectToPrivateBlob(res, item.documentStorageKey);
});

router.get("/admin/library", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const [grades, subjects, items] = await Promise.all([
    prisma.grade.findMany({ select: { id: true, number: true }, orderBy: { number: "asc" } }),
    prisma.subject.findMany({ include: { translations: true }, orderBy: { slug: "asc" } }),
    prisma.book.findMany({
      include: {
        gradeSubject: { include: { grade: { select: { number: true } }, subject: { include: { translations: true } } } },
        translations: true,
        _count: { select: { chapters: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    }),
  ]);
  res.json({ grades, subjects, items });
});

router.post("/admin/library/import", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const { records } = importBatchSchema.parse(req.body);
  const result = await prisma.$transaction(async (tx) => {
    let createdCount = 0;
    let updatedCount = 0;
    for (const record of records) {
      const subject = await tx.subject.upsert({
        where: { slug: record.subject },
        create: { slug: record.subject },
        update: {},
        select: { id: true },
      });
      for (const [language, name] of Object.entries(record.subjectTitle || {})) {
        await tx.subjectTranslation.upsert({
          where: { subjectId_language: { subjectId: subject.id, language: languageMap[language] } },
          create: { subjectId: subject.id, language: languageMap[language], name },
          update: {},
        });
      }
      const grade = await tx.grade.upsert({ where: { number: record.grade }, create: { number: record.grade }, update: {}, select: { id: true } });
      const gradeSubject = await tx.gradeSubject.upsert({
        where: { gradeId_subjectId: { gradeId: grade.id, subjectId: subject.id } },
        create: { gradeId: grade.id, subjectId: subject.id },
        update: {},
        select: { id: true },
      });
      const titles = Object.entries(record.title).map(([language, title]) => ({ language: languageMap[language], title }));
      const metadata = {
        gradeSubjectId: gradeSubject.id,
        contentLanguage: languageMap[record.language],
        sourceUrl: record.originalPdfSourceUrl || record.pdfSourceUrl,
        externalSourceId: record.externalSourceId,
        sourcePageUrl: record.sourcePageUrl,
        pdfSourceUrl: record.pdfSourceUrl,
        pdfVerificationStatus: record.verification.status.toUpperCase(),
        pdfVerifiedAt: record.verification.status === "verified" && record.verification.checkedAt ? new Date(record.verification.checkedAt) : null,
        pdfHttpStatus: record.verification.httpStatus,
        pdfContentType: record.verification.contentType,
        pdfFileSizeBytes: record.verification.fileSizeBytes,
        bookType: record.bookType,
        publisher: record.publisher || "Afghanistan Ministry of Education",
      };
      const existing = await tx.book.findUnique({ where: { externalSourceId: record.externalSourceId }, select: { id: true } });
      if (existing) {
        await tx.book.update({ where: { id: existing.id }, data: metadata });
        updatedCount += 1;
      } else {
        await tx.book.create({
          data: {
            ...metadata,
            slug: record.externalSourceId,
            status: "DRAFT",
            rightsStatus: "UNREVIEWED",
            coverAttribution: "LITTLE_ACADEMY_DESIGNED",
            translations: { create: titles },
          },
        });
        createdCount += 1;
      }
    }
    await writeAudit(tx, req, "IMPORT", "BOOK_CATALOG", null, { createdCount, updatedCount, source: "Afghan Ministry catalog" });
    return { createdCount, updatedCount };
  }, { timeout: 30_000 });
  res.json({ ...result, total: records.length });
});

router.post("/admin/library/upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  if (!blobStorageConfigured()) {
    throw new HttpError(503, "Create a private Vercel Blob store and connect it to the API project before uploading files.", "STORAGE_NOT_CONFIGURED");
  }

  const request = new Request(new URL(req.originalUrl, `${req.protocol}://${req.get("host")}`), {
    method: req.method,
    headers: req.headers,
    body: JSON.stringify(req.body),
  });
  const response = await handleUploadPresigned({
    body: req.body,
    request,
    getSignedToken: async (pathname, clientPayload) => {
      let payload;
      try { payload = uploadPayloadSchema.parse(JSON.parse(clientPayload || "{}")); }
      catch { throw new HttpError(400, "The upload request is invalid.", "INVALID_UPLOAD"); }
      assertUploadRights(payload);

      const coverPath = /^library\/covers\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:png|jpe?g|webp)$/i;
      const documentPath = /^library\/documents\/[A-Za-z0-9][A-Za-z0-9._-]*\.pdf$/i;
      const isCover = payload.kind === "cover" && coverPath.test(pathname) && validateStorageKey(pathname, "library/covers/");
      const isDocument = payload.kind === "document" && documentPath.test(pathname) && validateStorageKey(pathname, "library/documents/");
      if (!isCover && !isDocument) throw new HttpError(400, "The selected file type is not allowed.", "INVALID_UPLOAD");

      const allowedContentTypes = isCover ? ["image/jpeg", "image/png", "image/webp"] : ["application/pdf"];
      const maximumSizeInBytes = isCover ? 8 * 1024 * 1024 : 50 * 1024 * 1024;
      const validUntil = Date.now() + 15 * 60 * 1000;
      const token = await issueSignedToken({ pathname, operations: ["put"], allowedContentTypes, maximumSizeInBytes, validUntil });
      return {
        token,
        urlOptions: { allowedContentTypes, maximumSizeInBytes, addRandomSuffix: true, allowOverwrite: false, validUntil },
      };
    },
  });
  res.json(response);
});

router.delete("/admin/library/upload", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const pathname = z.string().min(1).max(512).parse(req.body?.pathname);
  const coverPath = coverStorageKeySchema.safeParse(pathname).success;
  const documentPath = documentStorageKeySchema.safeParse(pathname).success;
  if (!coverPath && !documentPath) throw new HttpError(400, "The uploaded file path is invalid.", "INVALID_UPLOAD");

  const usedByBook = await prisma.book.count({
    where: { OR: [{ coverStorageKey: pathname }, { documentStorageKey: pathname }] },
  });
  if (usedByBook) throw new HttpError(409, "This file is already attached to a book.", "FILE_IN_USE");
  await deleteStoredFiles([pathname]);
  res.status(204).end();
});

router.post("/admin/library/subjects", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = subjectSchema.parse(req.body);
  const { translations, ...subject } = values;
  const item = await prisma.$transaction(async (tx) => {
    const created = await tx.subject.create({
      data: { ...subject, translations: { create: translatedCreates(translations).map(({ title, ...fields }) => ({ ...fields, name: fields.name || title })) } },
      include: { translations: true },
    });
    await writeAudit(tx, req, "CREATE", "SUBJECT", created.id, { slug: created.slug });
    return created;
  });
  res.status(201).json({ item });
});

router.post("/admin/library/books", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = createBookSchema.parse(req.body);
  await requireCompleteTranslations(translatedCreates(values.translations), values.status, "book");
  const { gradeNumber, subjectId, translations, ...book } = values;
  const item = await prisma.$transaction(async (tx) => {
    if (!(await tx.subject.findUnique({ where: { id: subjectId }, select: { id: true } }))) throw new HttpError(404, "Subject not found.", "NOT_FOUND");
    await requireSubjectTranslations(tx, subjectId, book.status);
    const grade = await tx.grade.upsert({ where: { number: gradeNumber }, create: { number: gradeNumber }, update: {} });
    const gradeSubject = await tx.gradeSubject.upsert({
      where: { gradeId_subjectId: { gradeId: grade.id, subjectId } },
      create: { gradeId: grade.id, subjectId },
      update: {},
    });
    const created = await tx.book.create({
      data: { ...book, gradeSubjectId: gradeSubject.id, contentLanguage: languageMap[book.contentLanguage], translations: { create: translatedCreates(translations) } },
      include: { gradeSubject: { include: { grade: true, subject: { include: { translations: true } } } }, translations: true, _count: { select: { chapters: true } } },
    });
    await writeAudit(tx, req, "CREATE", "BOOK", created.id, { slug: created.slug, status: created.status });
    return created;
  });
  res.status(201).json({ item });
});

router.get("/admin/library/books/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const item = await prisma.book.findUnique({
    where: { id: req.params.id },
    include: {
      gradeSubject: { include: { grade: true, subject: { include: { translations: true } } } },
      translations: true,
      chapters: {
        include: { translations: true, lessons: { include: { translations: true }, orderBy: { sortOrder: "asc" } } },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  if (!item) throw new HttpError(404, "Book not found.", "NOT_FOUND");
  res.json({ item });
});

router.patch("/admin/library/books/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = patchBookSchema.parse(req.body);
  const item = await prisma.$transaction(async (tx) => {
    const existing = await tx.book.findUnique({ where: { id: req.params.id }, include: { translations: true, gradeSubject: { include: { grade: true } } } });
    if (!existing) throw new HttpError(404, "Book not found.", "NOT_FOUND");
    const mergedTranslations = values.translations
      ? [...existing.translations.filter((old) => !values.translations.some((next) => languageMap[next.language] === old.language)), ...translatedCreates(values.translations)]
      : existing.translations;
    const nextStatus = values.status ?? existing.status;
    const rightsStatus = values.rightsStatus ?? existing.rightsStatus;
    const nextSubjectId = values.subjectId ?? existing.gradeSubject.subjectId;
    const nextDocumentUrl = values.documentUrl !== undefined ? values.documentUrl : existing.documentUrl;
    const nextDocumentStorageKey = values.documentStorageKey !== undefined ? values.documentStorageKey : existing.documentStorageKey;
    await requireCompleteTranslations(mergedTranslations, nextStatus, "book");
    await requireSubjectTranslations(tx, nextSubjectId, nextStatus);
    if (nextStatus === "PUBLISHED" && rightsStatus === "UNREVIEWED") {
      throw new HttpError(422, "Review the source and distribution rights before publishing.", "RIGHTS_REVIEW_REQUIRED");
    }
    if ((values.documentUrl ?? existing.documentUrl) && rightsStatus === "UNREVIEWED") {
      throw new HttpError(422, "A document link needs a reviewed rights status.", "RIGHTS_REVIEW_REQUIRED");
    }
    if (nextStatus === "PUBLISHED" && !nextDocumentStorageKey) {
      throw new HttpError(422, "Upload an approved PDF to Little Academy private storage before publishing.", "DOCUMENT_UPLOAD_REQUIRED");
    }
    if (nextDocumentStorageKey && !["AUTHORIZED", "PUBLIC_DOMAIN"].includes(rightsStatus)) {
      throw new HttpError(422, "Uploading a PDF requires confirmed permission or public-domain status.", "RIGHTS_REVIEW_REQUIRED");
    }
    if (values.translations) {
      for (const translated of translatedCreates(values.translations)) {
        const { language, ...fields } = translated;
        await tx.bookTranslation.upsert({ where: { bookId_language: { bookId: existing.id, language } }, create: { bookId: existing.id, language, ...fields }, update: fields });
      }
    }
    let gradeSubjectId;
    if (values.gradeNumber !== undefined && values.subjectId !== undefined) {
      const grade = await tx.grade.upsert({ where: { number: values.gradeNumber }, create: { number: values.gradeNumber }, update: {} });
      gradeSubjectId = (await tx.gradeSubject.upsert({
        where: { gradeId_subjectId: { gradeId: grade.id, subjectId: values.subjectId } },
        create: { gradeId: grade.id, subjectId: values.subjectId },
        update: {},
      })).id;
    }
    const { translations, gradeNumber, subjectId, contentLanguage, ...fields } = values;
    const updated = await tx.book.update({
      where: { id: existing.id },
      data: { ...fields, ...(gradeSubjectId ? { gradeSubjectId } : {}), ...(contentLanguage ? { contentLanguage: languageMap[contentLanguage] } : {}) },
      include: { gradeSubject: { include: { grade: true, subject: { include: { translations: true } } } }, translations: true, _count: { select: { chapters: true } } },
    });
    await writeAudit(tx, req, "UPDATE", "BOOK", updated.id, { slug: updated.slug, status: updated.status });
    return {
      updated,
      replacedKeys: [
        existing.coverStorageKey !== updated.coverStorageKey ? existing.coverStorageKey : null,
        existing.documentStorageKey !== updated.documentStorageKey ? existing.documentStorageKey : null,
      ],
    };
  });
  await deleteStoredFiles(item.replacedKeys);
  res.json({ item: item.updated });
});

router.delete("/admin/library/books/:id", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const item = await prisma.$transaction(async (tx) => {
    const item = await tx.book.findUnique({ where: { id: req.params.id }, select: { id: true, slug: true, coverStorageKey: true, documentStorageKey: true } });
    if (!item) throw new HttpError(404, "Book not found.", "NOT_FOUND");
    await tx.book.delete({ where: { id: item.id } });
    await writeAudit(tx, req, "DELETE", "BOOK", item.id, { slug: item.slug });
    return item;
  });
  await deleteStoredFiles([item.coverStorageKey, item.documentStorageKey]);
  res.status(204).end();
});

router.post("/admin/library/books/:bookId/chapters", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = chapterSchema.parse(req.body);
  await requireCompleteTranslations(translatedCreates(values.translations), values.status, "chapter");
  const { translations, ...fields } = values;
  const item = await prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: req.params.bookId }, select: { id: true, status: true } });
    if (!book) throw new HttpError(404, "Book not found.", "NOT_FOUND");
    if (fields.status === "PUBLISHED" && book.status !== "PUBLISHED") throw new HttpError(422, "Publish the book before publishing its chapters.", "PARENT_NOT_PUBLISHED");
    const created = await tx.chapter.create({ data: { ...fields, bookId: req.params.bookId, translations: { create: translatedCreates(translations) } }, include: { translations: true } });
    await writeAudit(tx, req, "CREATE", "CHAPTER", created.id, { slug: created.slug, bookId: req.params.bookId });
    return created;
  });
  res.status(201).json({ item });
});

router.patch("/admin/library/chapters/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = patchChapterSchema.parse(req.body);
  const { translations, ...fields } = values;
  const item = await prisma.$transaction(async (tx) => {
    const existing = await tx.chapter.findUnique({ where: { id: req.params.id }, include: { translations: true, book: { select: { status: true } } } });
    if (!existing) throw new HttpError(404, "Chapter not found.", "NOT_FOUND");
    const merged = translations ? [...existing.translations.filter((old) => !translations.some((next) => languageMap[next.language] === old.language)), ...translatedCreates(translations)] : existing.translations;
    await requireCompleteTranslations(merged, fields.status ?? existing.status, "chapter");
    if (fields.status === "PUBLISHED" && existing.book.status !== "PUBLISHED") throw new HttpError(422, "Publish the book before publishing its chapters.", "PARENT_NOT_PUBLISHED");
    if (translations) for (const row of translatedCreates(translations)) { const { language, ...data } = row; await tx.chapterTranslation.upsert({ where: { chapterId_language: { chapterId: existing.id, language } }, create: { chapterId: existing.id, language, ...data }, update: data }); }
    const updated = await tx.chapter.update({ where: { id: existing.id }, data: fields, include: { translations: true } });
    await writeAudit(tx, req, "UPDATE", "CHAPTER", updated.id, { slug: updated.slug });
    return updated;
  });
  res.json({ item });
});

router.delete("/admin/library/chapters/:id", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const item = await prisma.chapter.findUnique({ where: { id: req.params.id }, select: { id: true, slug: true } });
  if (!item) throw new HttpError(404, "Chapter not found.", "NOT_FOUND");
  await prisma.chapter.delete({ where: { id: item.id } });
  await prisma.auditLog.create({ data: { actorId: req.auth.user.id, action: "DELETE", entityType: "CHAPTER", entityId: item.id, metadata: { slug: item.slug } } });
  res.status(204).end();
});

router.post("/admin/library/chapters/:chapterId/lessons", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = lessonSchema.parse(req.body);
  await requireCompleteTranslations(translatedCreates(values.translations), values.status, "lesson");
  const { translations, ...fields } = values;
  const item = await prisma.$transaction(async (tx) => {
    const chapter = await tx.chapter.findUnique({ where: { id: req.params.chapterId }, select: { id: true, book: { select: { status: true } } } });
    if (!chapter) throw new HttpError(404, "Chapter not found.", "NOT_FOUND");
    if (fields.status === "PUBLISHED" && chapter.book.status !== "PUBLISHED") throw new HttpError(422, "Publish the book before publishing its lessons.", "PARENT_NOT_PUBLISHED");
    const created = await tx.lesson.create({ data: { ...fields, chapterId: chapter.id, translations: { create: translatedCreates(translations) } }, include: { translations: true } });
    await writeAudit(tx, req, "CREATE", "LESSON", created.id, { slug: created.slug, chapterId: chapter.id });
    return created;
  });
  res.status(201).json({ item });
});

router.patch("/admin/library/lessons/:id", optionalAuth, requireRole("ADMIN", "EDITOR"), async (req, res) => {
  const values = patchLessonSchema.parse(req.body);
  const { translations, ...fields } = values;
  const item = await prisma.$transaction(async (tx) => {
    const existing = await tx.lesson.findUnique({ where: { id: req.params.id }, include: { translations: true, chapter: { include: { book: { select: { status: true } } } } } });
    if (!existing) throw new HttpError(404, "Lesson not found.", "NOT_FOUND");
    const merged = translations ? [...existing.translations.filter((old) => !translations.some((next) => languageMap[next.language] === old.language)), ...translatedCreates(translations)] : existing.translations;
    await requireCompleteTranslations(merged, fields.status ?? existing.status, "lesson");
    if (fields.status === "PUBLISHED" && existing.chapter.book.status !== "PUBLISHED") throw new HttpError(422, "Publish the book before publishing its lessons.", "PARENT_NOT_PUBLISHED");
    if (translations) for (const row of translatedCreates(translations)) { const { language, ...data } = row; await tx.lessonTranslation.upsert({ where: { lessonId_language: { lessonId: existing.id, language } }, create: { lessonId: existing.id, language, ...data }, update: data }); }
    const updated = await tx.lesson.update({ where: { id: existing.id }, data: fields, include: { translations: true } });
    await writeAudit(tx, req, "UPDATE", "LESSON", updated.id, { slug: updated.slug });
    return updated;
  });
  res.json({ item });
});

router.delete("/admin/library/lessons/:id", optionalAuth, requireRole("ADMIN"), async (req, res) => {
  const item = await prisma.lesson.findUnique({ where: { id: req.params.id }, select: { id: true, slug: true } });
  if (!item) throw new HttpError(404, "Lesson not found.", "NOT_FOUND");
  await prisma.lesson.delete({ where: { id: item.id } });
  await prisma.auditLog.create({ data: { actorId: req.auth.user.id, action: "DELETE", entityType: "LESSON", entityId: item.id, metadata: { slug: item.slug } } });
  res.status(204).end();
});

export { createBookSchema, patchBookSchema, importedBookSchema, importBatchSchema };
export default router;
