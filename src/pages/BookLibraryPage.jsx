import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookText, ExternalLink, Search } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import BookCover from "../components/BookCover.jsx";
import PageTitle from "../components/PageTitle.jsx";
import { apiAssetUrl, apiRequest } from "../lib/api.js";
import { languageLabels, libraryText } from "../lib/libraryCopy.js";

const gradeNumber = (value) => Number(String(value || "").match(/\d{1,2}/)?.[0]) || "";
const textOf = (value) => typeof value === "string" ? value : value?.text || "";

export function StudentBooksPage() {
  const { language, user } = useApp();
  const t = (key, values) => libraryText(language, key, values);
  const selectedAccountLanguage = String(user?.preferredLanguage || language || "").toLowerCase();
  const preferredContentLanguage = user?.role === "student" && ["fa", "ps"].includes(selectedAccountLanguage) ? selectedAccountLanguage : "";
  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState(String(gradeNumber(user?.grade) || ""));
  const [subject, setSubject] = useState("");
  const [contentLanguage, setContentLanguage] = useState(preferredContentLanguage);
  const [subjectOptions, setSubjectOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!grade && user?.grade) setGrade(String(gradeNumber(user.grade)));
  }, [grade, user?.grade]);

  useEffect(() => {
    setContentLanguage(preferredContentLanguage);
  }, [preferredContentLanguage]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ lang: language, limit: "100" });
    if (grade) params.set("grade", grade);
    if (subject) params.set("subject", subject);
    if (contentLanguage) params.set("contentLanguage", contentLanguage);
    if (query.trim()) params.set("q", query.trim());
    const subjectParams = new URLSearchParams({ lang: language });
    if (grade) subjectParams.set("grade", grade);
    Promise.all([apiRequest(`/api/books?${params}`), apiRequest(`/api/subjects?${subjectParams}`)])
      .then(([{ items }, { items: subjects }]) => { if (current) { setBooks(items || []); setSubjectOptions(subjects || []); } })
      .catch((reason) => { if (current) setError(reason.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [language, grade, subject, contentLanguage, query, retryCount]);

  return (
    <div className="space-y-7">
      <PageTitle eyebrow={t("books")} title={t("libraryTitle")} description={t("libraryIntro")} />
      <section className="grid gap-3 rounded-3xl border border-[#eadfcf] bg-[#fffdf8] p-4 shadow-[0_5px_0_rgba(71,48,100,.06)] md:grid-cols-[minmax(190px,1.4fr)_repeat(3,minmax(130px,1fr))] md:p-5">
        <label className="relative block">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#766b86]" size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search")} className="w-full rounded-xl border border-[#e7deeb] bg-white py-3 pe-3 ps-10 text-sm outline-none transition focus:border-[#6654a6] focus:ring-2 focus:ring-[#6654a6]/15" />
        </label>
        <label className="grid gap-1 text-xs font-semibold text-[#695f77]">
          {t("grade")}
          <select value={grade} onChange={(event) => setGrade(event.target.value)} className="rounded-xl border border-[#e7deeb] bg-white px-3 py-3 text-sm text-[#302349] outline-none focus:border-[#6654a6]">
            <option value="">{t("allGrades")}</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{t("gradeLabel", { grade: item.toLocaleString(language) })}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-[#695f77]">
          {t("subject")}
          <select value={subject} onChange={(event) => setSubject(event.target.value)} className="rounded-xl border border-[#e7deeb] bg-white px-3 py-3 text-sm text-[#302349] outline-none focus:border-[#6654a6]">
            <option value="">{t("allSubjects")}</option>
            {subjectOptions.map((item) => <option key={item.slug} value={item.slug}>{item.translation?.name || item.slug}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold text-[#695f77]">
          {t("contentLanguage")}
          <select value={contentLanguage} disabled={!!preferredContentLanguage} onChange={(event) => setContentLanguage(event.target.value)} className="rounded-xl border border-[#e7deeb] bg-white px-3 py-3 text-sm text-[#302349] outline-none focus:border-[#6654a6] disabled:cursor-not-allowed disabled:bg-[#f7f4fa]">
            {!preferredContentLanguage && <option value="">{t("allLanguages")}</option>}
            {Object.entries(languageLabels[language] || languageLabels.en).filter(([code]) => !preferredContentLanguage || code === preferredContentLanguage).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          {preferredContentLanguage && <span className="text-[10px] font-normal text-[#82778f]">{t("bookLanguageFromLogin")}</span>}
        </label>
      </section>

      {loading && <div className="grid min-h-48 place-items-center rounded-3xl border border-dashed border-[#d8cde0] bg-white/60 text-sm text-[#766b86]" role="status">{t("loading")}</div>}
      {!loading && error && <LibraryError error={error} onRetry={() => setRetryCount((value) => value + 1)} />}
      {!loading && !error && books.length === 0 && <div className="grid min-h-56 place-items-center rounded-3xl border border-dashed border-[#d8cde0] bg-white/60 px-6 text-center"><div><BookText className="mx-auto mb-3 text-[#8c7bb1]" size={30} /><p className="max-w-md text-sm text-[#766b86]">{t("noBooks")}</p></div></div>}
      {!loading && !error && books.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {books.map((book) => <article key={book.id} className="group overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_5px_0_rgba(71,48,100,.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_10px_22px_rgba(71,48,100,.1)]">
          <div className="relative grid h-48 place-items-center overflow-hidden bg-[#eee8fb] p-3">
            <BookCover coverUrl={book.coverUrl} title={book.translation?.title} subject={book.subject?.translation?.name || t("subject")} grade={book.grade} contentLanguage={book.contentLanguage} language={language} className="h-full w-32 transition duration-500 group-hover:scale-[1.03]" />
            <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="rounded-full bg-white/90 px-3 py-1.5 text-[#493b64] backdrop-blur">{t("gradeLabel", { grade: book.grade?.toLocaleString(language) || "—" })}</span>
              <span className="rounded-full bg-white/90 px-3 py-1.5 text-[#493b64] backdrop-blur" lang={book.contentLanguage?.toLowerCase()}>{languageLabels[language]?.[book.contentLanguage?.toLowerCase()] || book.contentLanguage}</span>
            </span>
          </div>
          <div className="grid gap-3 p-5">
            <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#9a7185]">{book.subject?.translation?.name || t("subject")}</p><h2 className="text-xl font-bold leading-snug text-[#32264d]">{book.translation?.title}</h2></div>
            {book.translation?.summary && <p className="line-clamp-3 text-sm leading-6 text-[#766b86]">{book.translation.summary}</p>}
            <div className="flex items-center justify-between gap-3 border-t border-[#eee5d9] pt-3 text-xs text-[#766b86]">
              <span>{t("chapters")}: {book._count?.chapters ?? 0}</span>
              <Link to={`/student/books/${book.slug}`} className="inline-flex items-center gap-2 rounded-full bg-[#6654a6] px-4 py-2.5 font-semibold text-white transition hover:bg-[#514080] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6654a6]">{t("readBook")} <ArrowUpRight size={15} /></Link>
            </div>
          </div>
        </article>)}
      </div>}
    </div>
  );
}

export function StudentBookDetailPage() {
  const { slug } = useParams();
  const { language } = useApp();
  const t = (key, values) => libraryText(language, key, values);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    apiRequest(`/api/books/${encodeURIComponent(slug)}?lang=${language}`)
      .then(({ item }) => { if (current) setBook(item); })
      .catch((reason) => { if (current) setError(reason.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug, language, retryCount]);

  if (loading) return <div className="grid min-h-52 place-items-center text-sm text-[#766b86]">{t("loading")}</div>;
  if (error) return <LibraryError error={error} onRetry={() => setRetryCount((value) => value + 1)} />;
  const translation = book?.translation;
  return <div className="mx-auto grid max-w-5xl gap-7">
    <Link to="/student/books" className="inline-flex items-center gap-2 text-sm font-semibold text-[#6654a6]"><ArrowLeft size={16} />{t("backToLibrary")}</Link>
    <section className="grid overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_7px_0_rgba(71,48,100,.07)] md:grid-cols-[260px_1fr]">
      <div className="grid min-h-56 place-items-center bg-[#eee8fb] p-5"><BookCover coverUrl={book.coverUrl} title={translation?.title} subject={book.subject?.translation?.name} grade={book.grade} contentLanguage={book.contentLanguage} language={language} className="h-64 w-44" /></div>
      <div className="grid content-center gap-4 p-6 md:p-9">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9a7185]">{t("gradeLabel", { grade: book.grade?.toLocaleString(language) || "—" })} · {book.subject?.translation?.name}</p>
        <h1 className="text-3xl font-bold text-[#32264d] md:text-4xl">{translation?.title}</h1>
        {translation?.summary && <p className="max-w-2xl text-base leading-7 text-[#766b86]">{translation.summary}</p>}
        <p className="text-sm text-[#766b86]">{t("contentLanguage")}: {languageLabels[language]?.[book.contentLanguage?.toLowerCase()] || book.contentLanguage}</p>
        <div className="flex flex-wrap gap-3">
          {book.documentUrl && <a className="button" href={apiAssetUrl(book.documentUrl)} target="_blank" rel="noreferrer">{t("readBook")} <ExternalLink size={16} /></a>}
          {book.sourceUrl && <a className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#ded4e7] px-4 text-sm font-semibold text-[#6654a6] hover:bg-[#f6f1fb]" href={book.sourceUrl} target="_blank" rel="noreferrer">{t("officialSource")} <ExternalLink size={15} /></a>}
        </div>
      </div>
    </section>
    <section className="grid gap-4">
      <h2 className="text-2xl font-bold text-[#32264d]">{t("bookContents")}</h2>
      {book.chapters?.length ? book.chapters.map((chapter, chapterIndex) => <article key={chapter.id} className="rounded-2xl border border-[#eadfcf] bg-[#fffdf8] p-5">
        <h3 className="font-bold text-[#32264d]">{chapterIndex + 1}. {chapter.translations?.[0]?.title}</h3>
        {chapter.translations?.[0]?.summary && <p className="mt-1 text-sm text-[#766b86]">{chapter.translations[0].summary}</p>}
        {chapter.lessons?.length ? <ol className="mt-4 grid gap-3 border-s border-[#e6dce9] ps-4">{chapter.lessons.map((lesson, lessonIndex) => <li key={lesson.id} className="text-sm"><b className="text-[#493b64]">{lessonIndex + 1}. {lesson.translations?.[0]?.title}</b>{lesson.translations?.[0]?.summary && <p className="mb-1 mt-1">{lesson.translations[0].summary}</p>}{textOf(lesson.translations?.[0]?.body) && <p className="whitespace-pre-wrap">{textOf(lesson.translations[0].body)}</p>}</li>)}</ol> : <p className="mt-2 text-sm text-[#766b86]">{t("noLessons")}</p>}
      </article>) : <p className="rounded-2xl border border-dashed border-[#d8cde0] p-6 text-sm text-[#766b86]">{t("noChapters")}</p>}
    </section>
  </div>;
}

function LibraryError({ error, onRetry }) {
  const { language } = useApp();
  const t = (key) => libraryText(language, key);
  const isSetup = error.includes("same-origin /api") || error.includes("VITE_API_URL");
  return <div className="grid min-h-52 place-items-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-8 text-center">
    <div className="max-w-xl"><p className="font-bold text-rose-900">{t("errorTitle")}</p><p className="mt-2 text-sm leading-6 text-rose-800">{isSetup ? t("apiSetup") : t("apiError")}</p>{!isSetup && <button onClick={onRetry} className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-rose-900 shadow">{t("retry")}</button>}</div>
  </div>;
}
