import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { alternateAfghanPdfUrl, isApprovedAfghanPdfUrl, textbookExternalSourceId, textbookSourcePath } from "../src/lib/textbook-import.js";
import { bookTypeFor, gradeFromPath, languageFromPath, mergeRecords, parseHtml, parseMarkdown, subjectTitlesFor } from "../../scripts/build-afghan-textbooks-catalog.mjs";

const pashtoSource = { id: "ministry-pashto", language: "ps", url: "https://moe.gov.af/index.php/ps/books", type: "html" };
const githubSource = { id: "github-index", url: "https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/README.md", type: "markdown" };

test("catalog parser reads official grade, language, title and PDF URL", () => {
  const rows = parseHtml('<h2>د نصاب کتابونه</h2><table><tr><td><a href="/sites/default/files/2020-03/G1-Ps-Math.pdf">ریاضی</a></td></tr></table>', pashtoSource);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].grade, 1);
  assert.equal(rows[0].language, "ps");
  assert.equal(rows[0].title.ps, "ریاضی");
  assert.equal(rows[0].bookType, "textbook");
  assert.equal(rows[0].pdfSourceUrl, "https://moe.gov.af/sites/default/files/2020-03/G1-Ps-Math.pdf");
});

test("supplementary and teacher material stay separate from textbooks", () => {
  assert.equal(bookTypeFor("files/2020-07/G1-S1-S1-Read.pdf"), "supplementary-reader");
  assert.equal(bookTypeFor("2019-12/P_G-1_Teacher-Guide.pdf"), "teacher-guide");
  assert.equal(bookTypeFor("2019-12/D_G-2_Assessment-Book.pdf"), "assessment-book");
  assert.equal(languageFromPath("2019-12/P_G-1_Teacher-Guide.pdf"), "ps");
  assert.equal(languageFromPath("2019-12/D_G-2_Assessment-Book.pdf"), "fa");
  assert.equal(gradeFromPath("2019-12/D_G-2_Assessment-Book.pdf"), 2);
});

test("imported subject labels use subject names rather than a book's title", () => {
  assert.deepEqual(subjectTitlesFor("mathematics"), { en: "Mathematics", fa: "ریاضی", ps: "ریاضي" });
  assert.deepEqual(subjectTitlesFor("reading-help"), { en: "Supplementary reading", fa: "کتاب‌های کمک‌خوانی", ps: "د لوست مرستندویه کتابونه" });
});

test("README parser and duplicate merge keep language editions and English labels", () => {
  const markdown = [
    "## Textbooks",
    "| [ریاضی](files/2020-03/G1-Ps-Math.pdf) |",
    "| [Mathematics](files/2020-03/G1-Ps-Math.pdf) |",
  ].join("\n");
  const records = mergeRecords(parseMarkdown(markdown, githubSource));
  assert.equal(records.length, 1);
  assert.equal(records[0].title.ps, "ریاضی");
  assert.equal(records[0].title.en, "Mathematics");
  assert.equal(records[0].bookType, "textbook");
});

test("source URL validation only accepts HTTPS PDF links from approved hosts", () => {
  assert.equal(isApprovedAfghanPdfUrl("https://moe.gov.af/sites/default/files/book.pdf"), true);
  assert.equal(isApprovedAfghanPdfUrl("https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/files/book.pdf"), true);
  assert.equal(isApprovedAfghanPdfUrl("http://moe.gov.af/sites/default/files/book.pdf"), false);
  assert.equal(isApprovedAfghanPdfUrl("https://example.com/book.pdf"), false);
  assert.equal(isApprovedAfghanPdfUrl("https://moe.gov.af/book.pdf.html"), false);
  assert.equal(isApprovedAfghanPdfUrl("https://moe.gov.af:8443/book.pdf"), false);
  assert.equal(isApprovedAfghanPdfUrl("https://raw.githubusercontent.com/other/repo/main/book.pdf"), false);
});

test("alternate source URLs preserve the exact encoded file path", () => {
  const ministry = "https://moe.gov.af/sites/default/files/2020-03/G1-Ps-Math.pdf";
  const github = "https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/files/2020-03/G1-Ps-Math.pdf";
  assert.equal(alternateAfghanPdfUrl(ministry), github);
  assert.equal(alternateAfghanPdfUrl(github), ministry);
  assert.equal(alternateAfghanPdfUrl("http://old.moe.gov.af/book.pdf"), null);
});

test("official and GitHub copies normalize to one stable external record id", () => {
  const ministry = textbookSourcePath("https://moe.gov.af/sites/default/files/2020-03/G1-Ps-Math.pdf");
  const github = textbookSourcePath("https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/files/2020-03/G1-Ps-Math.pdf");
  assert.equal(ministry, github);
  assert.equal(textbookExternalSourceId(ministry), textbookExternalSourceId(github));
});

test("generated catalog has unique IDs and explicit verification state", async () => {
  const data = JSON.parse(await readFile(fileURLToPath(new URL("../../data/afghan-textbooks.import.json", import.meta.url)), "utf8"));
  const ids = data.books.map((book) => book.externalSourceId);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(data.summary.discovered, data.books.length);
  assert.equal(data.summary.invalidPdfUrls, data.books.filter((book) => !isApprovedAfghanPdfUrl(book.pdfSourceUrl)).length);
  assert.equal(data.summary.importEligible, data.books.filter((book) => book.importEligible).length);
  for (const book of data.books) {
    assert.ok(["verified", "broken", "pending"].includes(book.verification.status));
    if (book.importEligible) {
      assert.equal(book.verification.status, "verified");
      assert.ok(isApprovedAfghanPdfUrl(book.pdfSourceUrl));
      assert.ok(["fa", "ps"].includes(book.language));
      assert.ok(Number.isInteger(book.grade) && book.grade >= 1 && book.grade <= 12);
      assert.ok(book.title[book.language]);
      assert.ok(["en", "fa", "ps"].every((language) => book.subjectTitle?.[language]));
      assert.ok(Object.keys(book.title).every((language) => ["en", "fa", "ps"].includes(language)));
    }
  }
});

test("every eligible catalog record and batch passes the actual API schema", async () => {
  process.env.DATABASE_URL ||= "postgresql://postgres:postgres@127.0.0.1:5432/little_academy";
  const { importedBookSchema, importBatchSchema } = await import("../src/routes/library.routes.js");
  const catalog = JSON.parse(await readFile(fileURLToPath(new URL("../../data/afghan-textbooks.import.json", import.meta.url)), "utf8"));
  const eligible = catalog.books.filter((book) => book.importEligible);
  assert.ok(eligible.length > 0);
  for (let start = 0; start < eligible.length; start += 50) {
    const result = importBatchSchema.safeParse({ records: eligible.slice(start, start + 50) });
    assert.equal(result.success, true, result.success ? undefined : JSON.stringify(result.error.issues.slice(0, 3)));
  }
  const sourceOnlyTitle = { ...eligible[0], title: { [eligible[0].language]: eligible[0].title[eligible[0].language] } };
  assert.equal(importedBookSchema.safeParse(sourceOnlyTitle).success, true);
  assert.equal(importedBookSchema.safeParse({ ...sourceOnlyTitle, verification: { ...sourceOnlyTitle.verification, status: "broken" } }).success, false);
});
