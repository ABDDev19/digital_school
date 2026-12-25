import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { alternateAfghanPdfUrl, isApprovedAfghanPdfUrl, textbookExternalSourceId, textbookSourcePath } from "../backend/src/lib/textbook-import.js";

const sources = [
  {
    id: "ministry-pashto",
    language: "ps",
    url: "https://moe.gov.af/index.php/ps/د-نصاب-کتابونه",
    type: "html",
  },
  {
    id: "ministry-dari",
    language: "fa",
    url: "https://www.moe.gov.af/dr/كتب-نصاب-تعليمى",
    type: "html",
  },
  {
    id: "github-index",
    url: "https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/README.md",
    type: "markdown",
  },
];

const rawBase = "https://raw.githubusercontent.com/LiaBooks/Afghan-CurriculumBooks/main/";
const outputPath = resolve(process.cwd(), "data/afghan-textbooks.import.json");
const now = () => new Date().toISOString();
const cleanText = (value) => decodeEntities(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
const subjectTranslations = {
  arabic: { en: "Arabic", fa: "عربی", ps: "عربي" },
  arts: { en: "Arts", fa: "هنر", ps: "هنرونه" },
  assessment: { en: "Student assessment", fa: "ارزیابی دانش‌آموز", ps: "د زده‌کوونکي ارزونه" },
  biology: { en: "Biology", fa: "زیست‌شناسی", ps: "بیولوژي" },
  chemistry: { en: "Chemistry", fa: "کیمیا", ps: "کیمیا" },
  civics: { en: "Civic education", fa: "تعلیمات مدنی", ps: "مدني زده‌کړې" },
  computer: { en: "Computer studies", fa: "کمپیوتر", ps: "کمپیوټر" },
  dari: { en: "Dari", fa: "دری", ps: "دري" },
  english: { en: "English", fa: "انگلیسی", ps: "انګلیسي" },
  geography: { en: "Geography", fa: "جغرافیه", ps: "جغرافیه" },
  geology: { en: "Geology", fa: "زمین‌شناسی", ps: "جیولوژي" },
  handwriting: { en: "Handwriting", fa: "خوش‌نویسی", ps: "حسن‌خط" },
  history: { en: "History", fa: "تاریخ", ps: "تاریخ" },
  "life-skills": { en: "Life skills", fa: "مهارت‌های زندگی", ps: "د ژوند مهارتونه" },
  mathematics: { en: "Mathematics", fa: "ریاضی", ps: "ریاضي" },
  pashto: { en: "Pashto", fa: "پشتو", ps: "پښتو" },
  patriotism: { en: "Patriotism", fa: "وطن‌دوستی", ps: "هېوادپالنه" },
  physics: { en: "Physics", fa: "فیزیک", ps: "فزیک" },
  "reading-help": { en: "Supplementary reading", fa: "کتاب‌های کمک‌خوانی", ps: "د لوست مرستندویه کتابونه" },
  "religious-studies": { en: "Religious studies", fa: "تعلیمات دینی", ps: "دیني زده‌کړې" },
  science: { en: "Science", fa: "علوم طبیعی", ps: "طبیعي علوم" },
  "social-studies": { en: "Social studies", fa: "مطالعات اجتماعی", ps: "ټولنیزې زده‌کړې" },
  "teacher-guides": { en: "Teacher guides", fa: "راهنمای معلم", ps: "د ښوونکي لارښود" },
  vocational: { en: "Vocational studies", fa: "آموزش‌های حرفه‌ای", ps: "مسلکي زده‌کړې" },
  workbooks: { en: "Workbooks", fa: "کتاب‌های تمرین", ps: "د تمرین کتابونه" },
};

export function subjectTitlesFor(slug) {
  return subjectTranslations[slug] || { en: slug.replaceAll("-", " ") };
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
    .replace(/&#x([\da-f]+);/gi, (_, number) => String.fromCodePoint(Number.parseInt(number, 16)));
}

function languageFromPath(path, fallback) {
  if (/(?:^|[-_])ps(?:[-_.]|$)|pashto/i.test(path)) return "ps";
  if (/(?:^|\/)p_g[-_]/i.test(path)) return "ps";
  if (/(?:^|[-_])dr(?:[-_.]|$)|dari|D[_-]G\d|(?:^|\/)d_g[-_]/i.test(path)) return "fa";
  if (/(?:^|[-_])en(?:[-_.]|$)|english/i.test(path)) return "en";
  if (/uzbek/i.test(path)) return "uz";
  if (/balochi/i.test(path)) return "bal";
  if (/pashai|pashaee|pashayee|pashaye/i.test(path)) return "psh";
  return fallback || "unknown";
}

function gradeFromPath(path) {
  const match = path.match(/(?:^|[^a-z])(?:d[_-])?g(?:rade)?[_-]?(1[0-2]|[1-9])(?:[-_.]|$)/i);
  return match ? Number(match[1]) : null;
}

function bookTypeFor(path, section = "") {
  const text = `${path} ${section}`.toLowerCase();
  if (/assess(?:e)?ment/.test(text)) return "assessment-book";
  if (/teacher.?guide|رهنمای معلم|راهنمای معلم/.test(text)) return "teacher-guide";
  if (/work.?book|practice|مشق|تمرین/.test(text)) return "workbook";
  if (/third language|دریمې ژبې|زبان سوم/.test(text)) return "third-language";
  if (/reading help|دلوستلو کمکي|کمکی خواندن/.test(text) || /2020-07/i.test(path)) return "supplementary-reader";
  if (/(?:^|[-_])s[1-4]-s[1-4](?:[-_.]|%20)/i.test(path)) return "supplementary-reader";
  if (/new curriculum|تعلیمي نصاب نوي/.test(text)) return "new-curriculum";
  if (/islamic teachings|کتب تعلیمات اسلامی/.test(text)) return "islamic-teachings";
  return "textbook";
}

function subjectFrom(path, label, type) {
  if (type === "supplementary-reader") return { slug: "reading-help", title: "Reading help books" };
  if (type === "teacher-guide") return { slug: "teacher-guides", title: "Teacher guides" };
  if (type === "assessment-book") return { slug: "assessment", title: "Student assessment" };
  if (type === "workbook") return { slug: "workbooks", title: "Workbooks" };
  const input = `${path} ${label}`.toLowerCase();
  const aliases = [
    [/islamic|quran|religious|\bis\b|akhlaq|aqayed|fiqah|seratul|tafseer|tajweed|دیني علوم|علوم دینی|اسلامی|قرآن|تفسیر|تجوید|فقه|عقاید|سیرت|اخلاق/, "religious-studies", "Religious studies"],
    [/math|ریاضی|رياضی/, "mathematics", "Mathematics"],
    [/life.?skills?|مهارتونه|مهارت‌ها/, "life-skills", "Life skills"],
    [/social.?studies|social readings|socialism|ټولنیز لوستونه|اجتماعیات|اجتماعی/, "social-studies", "Social studies"],
    [/arts|drawing|(?:^|[-_])art(?:[-_.]|$)|رسامۍ هنر|هنررسامی/, "arts", "Arts"],
    [/hand.?writ|calligraphy|حسن.?خط|خوش.?خط/, "handwriting", "Handwriting"],
    [/pashto|پښتو/, "pashto", "Pashto"],
    [/dari|دری|دري/, "dari", "Dari"],
    [/science|scence|ساینس|علوم طبیعی/, "science", "Science"],
    [/biology|بیولوژي|حیاتی/, "biology", "Biology"],
    [/chemistry|کیمیا|کيميا|کیمیا/, "chemistry", "Chemistry"],
    [/physic|physics|فزیک|فيزيک/, "physics", "Physics"],
    [/geology|جيولوژي|جیولوژی/, "geology", "Geology"],
    [/geography|جغرافیه|جغرافيا/, "geography", "Geography"],
    [/history|تاریخ|تاريخ/, "history", "History"],
    [/computer|کمپیوټر|کمپيوټر/, "computer", "Computer studies"],
    [/english/, "english", "English"],
    [/civic|مدنی|مدني/, "civics", "Civic education"],
    [/arabic|عربي|عربی/, "arabic", "Arabic"],
    [/profession|حرفه/, "vocational", "Vocational studies"],
    [/patriotism|watandosti|hewadpalana|وطندوستی|هېواد پالنه/, "patriotism", "Patriotism"],
    [/physical.?training|تربیت بدنی|ورزش/, "physical-education", "Physical education"],
  ];
  const found = aliases.find(([pattern]) => pattern.test(input));
  if (found) return { slug: found[1], title: found[2] };
  return { slug: type === "third-language" ? "third-language" : "other-curriculum", title: "Other curriculum" };
}

function titleLanguage(label, path, fallback) {
  if (/[^\u0000-\u007f]/.test(label)) return languageFromPath(path, fallback);
  return "en";
}

function catalogEntry({ url, label, source, section = "" }) {
  const path = textbookSourcePath(url);
  const language = languageFromPath(path, source.language);
  const type = bookTypeFor(path, section);
  const usableLabel = /^(?:download|دانلود|دریافت)$/i.test(label.trim()) ? "" : label;
  const subject = subjectFrom(path, usableLabel, type);
  const titleLocale = titleLanguage(usableLabel, path, source.language);
  const grade = gradeFromPath(path);
  return {
    sourcePath: path,
    language,
    grade,
    bookType: type,
    subject,
    title: usableLabel ? { [titleLocale]: usableLabel } : {},
    pdfSourceUrl: url,
    sourcePageUrl: source.type === "markdown" ? "https://github.com/LiaBooks/Afghan-CurriculumBooks/blob/main/README.md" : source.url,
    sourceIds: [source.id],
  };
}

async function fetchText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Could not fetch source ${url}: HTTP ${response.status}`);
  return response.text();
}

function parseHtml(text, source) {
  const headings = [...text.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((match) => ({
    index: match.index,
    text: cleanText(match[2]),
  }));
  const entries = [];
  const linkPattern = /<a\b[^>]*href\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of text.matchAll(linkPattern)) {
    if (!/\.pdf(?:[?#]|$)/i.test(match[2])) continue;
    let url;
    try { url = new URL(decodeEntities(match[2]), source.url).href; } catch { continue; }
    const section = [...headings].reverse().find((heading) => heading.index < match.index)?.text || "";
    const label = cleanText(match[3]);
    entries.push(catalogEntry({ url, label, source, section }));
  }
  return entries;
}

function parseMarkdown(text, source) {
  let section = "";
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^#{1,4}\s+(.+?)\s*#*$/);
    if (heading) section = cleanText(heading[1]);
    const links = /\[([^\]]+)\]\(([^)]+\.pdf(?:#[^)]*)?)\)/gi;
    for (const match of line.matchAll(links)) {
      try {
        const url = new URL(decodeEntities(match[2]), rawBase).href;
        entries.push(catalogEntry({ url, label: cleanText(match[1]), source, section }));
      } catch { /* Ignore malformed source links and count only valid records. */ }
    }
  }
  return entries;
}

function mergeRecords(entries) {
  const records = new Map();
  for (const entry of entries) {
    const key = entry.sourcePath.toLowerCase();
    const existing = records.get(key);
    if (!existing) {
      records.set(key, { ...entry, title: { ...entry.title }, sourceIds: [...entry.sourceIds] });
      continue;
    }
    if (existing.language === "unknown" && entry.language !== "unknown") {
      existing.language = entry.language;
      if (existing.title.unknown) existing.title[entry.language] ||= existing.title.unknown;
      delete existing.title.unknown;
    }
    for (const [language, title] of Object.entries(entry.title)) {
      const titleKey = language === "unknown" && existing.language !== "unknown" ? existing.language : language;
      if (title && (!existing.title[titleKey] || (titleKey === existing.language && entry.sourceIds[0] !== "github-index"))) {
        existing.title[titleKey] = title;
      }
    }
    if (existing.language !== "unknown") delete existing.title.unknown;
    if (entry.sourceIds.some((id) => id.startsWith("ministry-"))) {
      existing.sourcePageUrl = entry.sourcePageUrl;
      existing.pdfSourceUrl = entry.pdfSourceUrl;
    }
    if (existing.bookType === "textbook" && entry.bookType !== "textbook") existing.bookType = entry.bookType;
    for (const sourceId of entry.sourceIds) if (!existing.sourceIds.includes(sourceId)) existing.sourceIds.push(sourceId);
  }
  return [...records.values()];
}

async function readPdf(url) {
  try {
    const response = await fetch(url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(15_000) });
    const type = response.headers.get("content-type")?.split(";")[0].toLowerCase() || null;
    const lengthHeader = response.headers.get("content-length");
    const size = lengthHeader && /^\d+$/.test(lengthHeader) ? Number(lengthHeader) : null;
    if (response.ok && type === "application/pdf") {
      return { status: "verified", checkedAt: now(), httpStatus: response.status, contentType: type, fileSizeBytes: size };
    }
    if (response.status === 404 || response.status === 410) {
      return { status: "broken", checkedAt: now(), httpStatus: response.status, contentType: type, fileSizeBytes: size };
    }
    if (response.status === 405 || response.status === 501 || response.ok) {
      return await rangeCheck(url, response.status, type, size);
    }
    return { status: "pending", checkedAt: now(), httpStatus: response.status, contentType: type, fileSizeBytes: size };
  } catch {
    return await rangeCheck(url, null, null, null);
  }
}

export async function checkCatalogRecord(record, previousVerification = null) {
  const originalUrl = record.originalPdfSourceUrl || record.pdfSourceUrl;
  if (!isApprovedAfghanPdfUrl(originalUrl)) {
    return { pdfSourceUrl: originalUrl, verification: previousVerification || { status: "pending", checkedAt: now(), httpStatus: null, contentType: null, fileSizeBytes: null } };
  }
  const verification = previousVerification || await readPdf(originalUrl);
  const original = { pdfSourceUrl: originalUrl, verification };
  if (verification.status === "verified") return original;
  const alternateUrl = alternateAfghanPdfUrl(originalUrl);
  if (!alternateUrl) return original;
  const alternateVerification = await readPdf(alternateUrl);
  return alternateVerification.status === "verified"
    ? { pdfSourceUrl: alternateUrl, originalPdfSourceUrl: originalUrl, verification: alternateVerification }
    : original;
}

async function rangeCheck(url, priorStatus, priorType, priorSize) {
  try {
    const response = await fetch(url, {
      headers: { Range: "bytes=0-15" },
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
    const reader = response.body?.getReader();
    const first = reader ? await reader.read() : { value: new Uint8Array() };
    await reader?.cancel();
    const signature = new TextDecoder().decode(first.value?.subarray(0, 5) || new Uint8Array());
    const contentRange = response.headers.get("content-range");
    const rangeSize = contentRange?.match(/\/(\d+)$/)?.[1];
    const type = response.headers.get("content-type")?.split(";")[0].toLowerCase() || priorType;
    const statusCode = response.status || priorStatus;
    if ((response.ok || response.status === 206) && signature === "%PDF-") {
      return { status: "verified", checkedAt: now(), httpStatus: statusCode, contentType: type, fileSizeBytes: rangeSize ? Number(rangeSize) : priorSize };
    }
    if (response.status === 404 || response.status === 410 || (response.ok && /text\/html/i.test(type || ""))) {
      return { status: "broken", checkedAt: now(), httpStatus: statusCode, contentType: type, fileSizeBytes: priorSize };
    }
    return { status: "pending", checkedAt: now(), httpStatus: statusCode, contentType: type, fileSizeBytes: priorSize };
  } catch {
    return { status: "pending", checkedAt: now(), httpStatus: priorStatus, contentType: priorType, fileSizeBytes: priorSize };
  }
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await callback(items[index], index);
      if ((index + 1) % 50 === 0) console.log(`Verified ${index + 1}/${items.length} PDF URLs`);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

export { parseHtml, parseMarkdown, mergeRecords, gradeFromPath, languageFromPath, bookTypeFor };

async function main() {
const sourceTexts = await Promise.all(sources.map(async (source) => ({ source, text: await fetchText(source.url) })));
const entries = sourceTexts.flatMap(({ source, text }) => source.type === "html" ? parseHtml(text, source) : parseMarkdown(text, source));
const merged = mergeRecords(entries).sort((a, b) => (a.grade || 99) - (b.grade || 99) || a.language.localeCompare(b.language) || a.subject.slug.localeCompare(b.subject.slug) || a.sourcePath.localeCompare(b.sourcePath));
let checks;
if (process.argv.includes("--skip-verification")) {
  const previous = JSON.parse(await readFile(outputPath, "utf8"));
  const previousChecks = new Map(previous.books.map((book) => [book.sourcePath, book]));
  checks = merged.map((record) => {
    const prior = previousChecks.get(record.sourcePath);
    if (prior && (prior.originalPdfSourceUrl || prior.pdfSourceUrl) === record.pdfSourceUrl) {
      return { pdfSourceUrl: prior.pdfSourceUrl, originalPdfSourceUrl: prior.originalPdfSourceUrl, verification: prior.verification };
    }
    return { pdfSourceUrl: record.pdfSourceUrl, verification: { status: "pending", checkedAt: now(), httpStatus: null, contentType: null, fileSizeBytes: null } };
  });
  console.log("Reusing prior URL checks; new source paths remain pending.");
} else {
  checks = await mapLimit(merged, 10, (record) => checkCatalogRecord(record));
}
const books = merged.map((record, index) => {
  const { verification, pdfSourceUrl, originalPdfSourceUrl } = checks[index];
  const languageSupported = ["fa", "ps"].includes(record.language);
  const titles = record.title;
  const firstTitle = titles[record.language] || "";
  return {
    externalSourceId: textbookExternalSourceId(record.sourcePath),
    title: titles,
    description: {},
    grade: record.grade,
    subject: record.subject.slug,
    subjectTitle: subjectTitlesFor(record.subject.slug),
    language: record.language,
    bookType: record.bookType,
    publisher: "Afghanistan Ministry of Education",
    pdfSourceUrl,
    originalPdfSourceUrl,
    sourcePageUrl: record.sourcePageUrl,
    sourcePath: record.sourcePath,
    sourceIds: record.sourceIds,
    cover: { type: "little-academy-designed", url: null, label: "Generated by Little Academy; not an official Ministry cover." },
    verification: { ...verification, status: verification.status },
    publicationStatus: "DRAFT",
    rightsReviewRequired: true,
    importEligible: languageSupported && record.grade >= 1 && record.grade <= 12 && Boolean(firstTitle) && isApprovedAfghanPdfUrl(pdfSourceUrl) && verification.status === "verified",
    importWarning: !languageSupported
      ? "This language is not supported by the existing Little Academy book schema."
      : record.grade == null
        ? "The source link does not identify a grade."
        : !isApprovedAfghanPdfUrl(pdfSourceUrl)
          ? "The PDF URL is not HTTPS on an approved Ministry or catalog file host."
          : verification.status !== "verified"
            ? "No working PDF could be verified at the source or its catalog copy."
            : undefined,
  };
});

const verificationCounts = books.reduce((counts, book) => {
  counts[book.verification.status] += 1;
  return counts;
}, { verified: 0, broken: 0, pending: 0 });
const summary = {
  sourceOccurrences: entries.length,
  duplicateLinksMerged: entries.length - merged.length,
  discovered: books.length,
  importEligible: books.filter((book) => book.importEligible).length,
  invalidPdfUrls: books.filter((book) => !isApprovedAfghanPdfUrl(book.pdfSourceUrl)).length,
  unsupportedLanguage: books.filter((book) => !["fa", "ps"].includes(book.language)).length,
  missingGrade: books.filter((book) => book.grade == null).length,
  ...verificationCounts,
  byGrade: Object.fromEntries([...new Set(books.map((book) => book.grade ?? "unknown"))].sort((a, b) => Number(a) - Number(b)).map((grade) => [grade, books.filter((book) => (book.grade ?? "unknown") === grade).length])),
  byLanguage: Object.fromEntries([...new Set(books.map((book) => book.language))].sort().map((language) => [language, books.filter((book) => book.language === language).length])),
  byBookType: Object.fromEntries([...new Set(books.map((book) => book.bookType))].sort().map((type) => [type, books.filter((book) => book.bookType === type).length])),
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify({
  sourceCatalog: {
    primary: "https://moe.gov.af/index.php/ps/د-نصاب-کتابونه",
    dari: "https://www.moe.gov.af/dr/كتب-نصاب-تعليمى",
    supplementaryIndex: "https://github.com/LiaBooks/Afghan-CurriculumBooks/blob/main/README.md",
    generatedAt: now(),
  },
  summary,
  books,
}, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ outputPath, summary }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  });
}
