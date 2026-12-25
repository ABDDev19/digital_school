import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL ||= "postgresql://postgres:postgres@127.0.0.1:5432/little_academy?schema=public";
const { createBookSchema } = await import("../src/routes/library.routes.js");

const baseBook = () => ({
  slug: "grade-1-pashto-school",
  gradeNumber: 1,
  subjectId: `c${"a".repeat(24)}`,
  contentLanguage: "ps",
  status: "DRAFT",
  rightsStatus: "UNREVIEWED",
  translations: [{ language: "ps", title: "ښوونځی" }],
});

test("an unreviewed source can be saved as a draft without a public document link", () => {
  const result = createBookSchema.safeParse(baseBook());
  assert.equal(result.success, true);
});

test("a published book requires all website translations, a private PDF, and reviewed rights", () => {
  const candidate = baseBook();
  candidate.status = "PUBLISHED";
  const result = createBookSchema.safeParse(candidate);
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "translations"));
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "rightsStatus"));
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "documentStorageKey"));
});

test("an external link cannot substitute for a Little Academy hosted PDF", () => {
  const candidate = {
    ...baseBook(),
    status: "PUBLISHED",
    rightsStatus: "LINK_ONLY",
    documentUrl: "https://moe.gov.af/books/grade-1.pdf",
    translations: [
      { language: "en", title: "School" },
      { language: "fa", title: "مکتب" },
      { language: "ps", title: "ښوونځی" },
    ],
  };
  const result = createBookSchema.safeParse(candidate);
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "documentStorageKey"));
});

test("unreviewed document links are rejected", () => {
  const candidate = { ...baseBook(), documentUrl: "https://example.com/book.pdf" };
  const result = createBookSchema.safeParse(candidate);
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "documentUrl"));
});

test("an authorized uploaded PDF can be published without a public document URL", () => {
  const candidate = {
    ...baseBook(),
    status: "PUBLISHED",
    rightsStatus: "AUTHORIZED",
    documentStorageKey: "library/documents/grade-1-school-123456.pdf",
    translations: [
      { language: "en", title: "School" },
      { language: "fa", title: "مکتب" },
      { language: "ps", title: "ښوونځی" },
    ],
  };
  assert.equal(createBookSchema.safeParse(candidate).success, true);
});

test("uploaded book PDFs cannot be attached without permission or public-domain status", () => {
  const candidate = {
    ...baseBook(),
    rightsStatus: "LINK_ONLY",
    documentStorageKey: "library/documents/grade-1-school-123456.pdf",
  };
  const result = createBookSchema.safeParse(candidate);
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "documentStorageKey"));
});

test("uploaded book files must stay inside the correct private storage folder", () => {
  const candidate = {
    ...baseBook(),
    rightsStatus: "AUTHORIZED",
    documentStorageKey: "library/covers/not-a-pdf.png",
  };
  const result = createBookSchema.safeParse(candidate);
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.path[0] === "documentStorageKey"));
});
