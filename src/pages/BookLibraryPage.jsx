import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BookText, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Expand, Search, ZoomIn, ZoomOut } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import BookCover from "../components/BookCover.jsx";
import AcademyLoader from "../components/AcademyLoader.jsx";
import PageTitle from "../components/PageTitle.jsx";
import { apiAssetUrl, apiRequest } from "../lib/api.js";
import { languageLabels, libraryText } from "../lib/libraryCopy.js";

const textOf = (value) => typeof value === "string" ? value : value?.text || "";

export function StudentBooksPage() {
  const { language } = useApp();
  const t = (key, values) => libraryText(language, key, values);
  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ lang: language, limit: "100", page: "1" });
    apiRequest(`/api/books?${params}`)
      .then(async (firstPage) => {
        const pageCount = Math.ceil((firstPage.total || firstPage.items?.length || 0) / 100);
        const laterPages = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => {
          const nextParams = new URLSearchParams({ lang: language, limit: "100", page: String(index + 2) });
          return apiRequest(`/api/books?${nextParams}`);
        }));
        if (current) setBooks([...(firstPage.items || []), ...laterPages.flatMap((response) => response.items || [])]);
      })
      .catch((reason) => { if (current) setError(reason.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [language, retryCount]);

  const subjectOptions = useMemo(() => [...new Map(books.filter((book) => book.subject?.slug).map((book) => [book.subject.slug, book.subject])).values()], [books]);
  const typeOptions = useMemo(() => [...new Set(books.map((book) => book.bookType).filter(Boolean))].sort(), [books]);
  const visibleBooks = useMemo(() => books.filter((book) => {
    const matchesQuery = `${book.translation?.title || ""} ${book.translation?.summary || ""} ${book.subject?.translation?.name || ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    return matchesQuery && (subjectFilter === "ALL" || book.subject?.slug === subjectFilter) && (typeFilter === "ALL" || book.bookType === typeFilter);
  }), [books, query, subjectFilter, typeFilter]);

  return (
    <div className="space-y-7">
      <PageTitle eyebrow={t("books")} title={t("libraryTitle")} description={t("libraryIntro")} />
      <section className="rounded-3xl border border-[#eadfcf] bg-[#fffdf8] p-3 shadow-[0_5px_0_rgba(71,48,100,.06)] sm:p-4">
        <label className="relative mx-auto block w-full max-w-3xl">
          <span className="sr-only">{t("search")}</span>
          <Search className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#766b86]" size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search")} className="block h-14 w-full rounded-2xl border border-[#e7deeb] bg-white py-0 pe-4 ps-12 text-base leading-normal text-[#302349] outline-none transition placeholder:text-[#958ba0] focus:border-[#6654a6] focus:ring-2 focus:ring-[#6654a6]/15" />
        </label>
        <div className="mx-auto mt-3 grid w-full max-w-3xl gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-[#665d72]">{t("subject")}<select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} className="h-11 rounded-xl border border-[#e7deeb] bg-white px-3 text-sm font-medium text-[#302349] outline-none focus:border-[#6654a6]"><option value="ALL">{t("allSubjects")}</option>{subjectOptions.map((subject) => <option key={subject.slug} value={subject.slug}>{subject.translation?.name || subject.slug}</option>)}</select></label>
          <label className="grid gap-1.5 text-xs font-semibold text-[#665d72]">{t("catalogBookType")}<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-11 rounded-xl border border-[#e7deeb] bg-white px-3 text-sm font-medium text-[#302349] outline-none focus:border-[#6654a6]"><option value="ALL">{t("allBookTypes")}</option>{typeOptions.map((type) => <option key={type} value={type}>{t(`bookType_${type}`)}</option>)}</select></label>
        </div>
      </section>

      {loading && <div className="grid min-h-48 place-items-center rounded-3xl border border-dashed border-[#d8cde0] bg-white/60"><AcademyLoader variant="compact" label={t("loading")} /></div>}
      {!loading && error && <LibraryError error={error} onRetry={() => setRetryCount((value) => value + 1)} />}
      {!loading && !error && visibleBooks.length === 0 && <div className="grid min-h-56 place-items-center rounded-3xl border border-dashed border-[#d8cde0] bg-white/60 px-6 text-center"><div><BookText className="mx-auto mb-3 text-[#8c7bb1]" size={30} /><p className="max-w-md text-sm text-[#766b86]">{t("noBooks")}</p></div></div>}
      {!loading && !error && visibleBooks.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleBooks.map((book) => <article key={book.id} className="group overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_5px_0_rgba(71,48,100,.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_10px_22px_rgba(71,48,100,.1)]">
          <div className="relative grid h-48 place-items-center overflow-hidden bg-[#eee8fb] p-3">
            <BookCover coverUrl={book.coverUrl} title={book.translation?.title} subject={book.subject?.translation?.name || t("subject")} grade={book.grade} contentLanguage={book.contentLanguage} language={language} className="h-full w-32 transition duration-500 group-hover:scale-[1.03]" />
            <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="rounded-full bg-white/90 px-3 py-1.5 text-[#493b64] backdrop-blur">{t("gradeLabel", { grade: book.grade?.toLocaleString(language) || "—" })}</span>
              <span className="rounded-full bg-white/90 px-3 py-1.5 text-[#493b64] backdrop-blur" lang={book.contentLanguage?.toLowerCase()}>{languageLabels[language]?.[book.contentLanguage?.toLowerCase()] || book.contentLanguage}</span>
            </span>
          </div>
          <div className="grid gap-3 p-5">
            <div><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#9a7185]">{book.subject?.translation?.name || t("subject")}</p><h2 lang={book.contentLanguage?.toLowerCase()} dir={["FA", "PS"].includes(book.contentLanguage) ? "rtl" : "auto"} className="text-xl font-bold leading-snug text-[#32264d]">{book.translation?.title}</h2></div>
            {book.translation?.summary && <p className="line-clamp-3 text-sm leading-6 text-[#766b86]">{book.translation.summary}</p>}
            <div className="flex items-center justify-between gap-3 border-t border-[#eee5d9] pt-3 text-xs text-[#766b86]">
              <span>{t(`bookType_${book.bookType || "textbook"}`)}</span>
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

  if (loading) return <div className="grid min-h-52 place-items-center"><AcademyLoader variant="compact" label={t("loading")} /></div>;
  if (error) return <LibraryError error={error} onRetry={() => setRetryCount((value) => value + 1)} />;
  const translation = book?.translation;
  return <div className="mx-auto grid max-w-5xl gap-7">
    <Link to="/student/books" className="inline-flex items-center gap-2 text-sm font-semibold text-[#6654a6]"><ArrowLeft size={16} />{t("backToLibrary")}</Link>
    <section className="grid overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_7px_0_rgba(71,48,100,.07)] md:grid-cols-[260px_1fr]">
      <div className="grid min-h-56 place-items-center bg-[#eee8fb] p-5"><BookCover coverUrl={book.coverUrl} title={translation?.title} subject={book.subject?.translation?.name} grade={book.grade} contentLanguage={book.contentLanguage} language={language} className="h-64 w-44" /></div>
      <div className="grid content-center gap-4 p-6 md:p-9">
        <p className="text-xs font-bold uppercase tracking-wider text-[#9a7185]">{t("gradeLabel", { grade: book.grade?.toLocaleString(language) || "—" })} · {book.subject?.translation?.name}</p>
        <h1 lang={book.contentLanguage?.toLowerCase()} dir={["FA", "PS"].includes(book.contentLanguage) ? "rtl" : "auto"} className="text-3xl font-bold text-[#32264d] md:text-4xl">{translation?.title}</h1>
        {translation?.summary && <p className="max-w-2xl text-base leading-7 text-[#766b86]">{translation.summary}</p>}
        <p className="text-sm text-[#766b86]">{t("contentLanguage")}: {languageLabels[language]?.[book.contentLanguage?.toLowerCase()] || book.contentLanguage}</p>
        <div className="flex flex-wrap gap-3">
          {book.documentUrl ? <Link className="button inline-flex items-center gap-2" to={`/student/books/${encodeURIComponent(book.slug)}/read`}>{t("readBook")} <ArrowUpRight size={16} /></Link> : <p className="m-0 rounded-xl border border-[#eadfcf] bg-[#fffaf2] px-4 py-3 text-sm text-[#766b86]">{t("readerUnavailable")}</p>}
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

export function StudentBookReaderPage() {
  const { slug } = useParams();
  const { language } = useApp();
  const t = (key, values) => libraryText(language, key, values);
  const [book, setBook] = useState(null);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [zoom, setZoom] = useState("page-width");
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [frameLoading, setFrameLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const readerRef = useRef(null);
  const progressReady = useRef(false);
  const documentPath = book?.documentUrl;
  const viewerUrl = useMemo(() => documentPath
    ? `${apiAssetUrl(documentPath)}#toolbar=0&navpanes=0&page=${page}&zoom=${zoom}`
    : "", [documentPath, page, zoom]);

  useEffect(() => {
    let current = true;
    setLoading(true); setError(""); progressReady.current = false;
    Promise.all([
      apiRequest(`/api/books/${encodeURIComponent(slug)}?lang=${language}`),
      apiRequest(`/api/books/${encodeURIComponent(slug)}/progress`),
    ]).then(async ([bookResult, progressResult]) => {
      if (!current) return;
      setBook(bookResult.item);
      const savedPage = Math.max(1, Number(progressResult.progress?.lastPage) || 1);
      setPage(savedPage); setPageInput(String(savedPage));
      progressReady.current = true;
      try {
        const bookmarkResult = await apiRequest(`/api/books/${encodeURIComponent(slug)}/bookmarks`);
        if (current) setBookmarks(bookmarkResult.bookmarks || []);
      } catch { if (current) setBookmarks([]); }
    }).catch((reason) => { if (current) setError(reason.message || t("apiError")); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug, language]);

  useEffect(() => {
    if (!progressReady.current || !book?.documentUrl) return undefined;
    const timeout = window.setTimeout(() => {
      apiRequest(`/api/books/${encodeURIComponent(slug)}/progress`, { method: "PUT", body: { page } })
        .then(() => setSaveError(""))
        .catch(() => setSaveError(t("progressSaveError")));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [page, slug, book?.documentUrl]);

  function navigateToPage(value) {
    const next = Math.max(1, Math.min(100_000, Number(value) || 1));
    setPage(next); setPageInput(String(next)); setFrameLoading(true);
  }

  async function toggleBookmark() {
    const existing = bookmarks.find((bookmark) => bookmark.page === page);
    try {
      if (existing) {
        await apiRequest(`/api/books/${encodeURIComponent(slug)}/bookmarks/${page}`, { method: "DELETE" });
        setBookmarks((rows) => rows.filter((bookmark) => bookmark.page !== page));
      } else {
        const response = await apiRequest(`/api/books/${encodeURIComponent(slug)}/bookmarks`, { method: "POST", body: { page } });
        setBookmarks((rows) => [...rows, response.bookmark].sort((a, b) => a.page - b.page));
      }
    } catch (reason) { setSaveError(reason.message || t("bookmarkSaveError")); }
  }

  async function toggleFullscreen() {
    if (!readerRef.current) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await readerRef.current.requestFullscreen?.();
  }

  function handleFrameLoad(event) {
    setFrameLoading(false);
    try {
      if (event.currentTarget.contentDocument?.contentType?.includes("json")) setError(t("readerError"));
    } catch {
      // A successful private PDF redirect changes origin; the browser PDF viewer owns that document.
    }
  }

  if (loading) return <div className="grid min-h-56 place-items-center"><AcademyLoader variant="compact" label={t("loading")} /></div>;
  if (error) return <div className="grid min-h-52 place-items-center rounded-3xl border border-rose-200 bg-rose-50 px-6 py-8 text-center"><div className="max-w-xl"><p className="font-bold text-rose-900">{t("errorTitle")}</p><p className="mt-2 text-sm text-rose-800">{error}</p><Link to="/student/books" className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-semibold text-rose-900">{t("backToLibrary")}</Link></div></div>;
  const translation = book?.translation;
  if (!book?.documentUrl) return <div className="mx-auto grid min-h-64 max-w-3xl place-items-center rounded-3xl border border-dashed border-[#d8cde0] bg-[#fffdf8] p-6 text-center"><div><BookText size={32} className="mx-auto mb-3 text-[#8c7bb1]" /><h1 className="text-2xl font-bold text-[#32264d]">{translation?.title || t("books")}</h1><p className="mt-2 text-sm text-[#766b86]">{t("readerUnavailable")}</p><Link to={`/student/books/${encodeURIComponent(slug)}`} className="mt-4 inline-flex rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white">{t("backToBook")}</Link></div></div>;

  return <div className="mx-auto grid max-w-7xl gap-4">
    <Link to={`/student/books/${encodeURIComponent(slug)}`} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#6654a6]"><ArrowLeft size={16} />{t("backToBook")}</Link>
    <section ref={readerRef} className="overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_7px_0_rgba(71,48,100,.07)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee5d9] bg-[#fffaf2] p-4">
        <div className="min-w-0"><h1 className="mb-1 truncate text-xl font-bold text-[#32264d]">{translation?.title || book.slug}</h1><p className="m-0 text-xs text-[#766b86]">{t("gradeLabel", { grade: book.grade })} · {book.subject?.translation?.name || book.subject?.slug}</p></div>
        <div className="flex flex-wrap items-center gap-2" aria-label={t("readerControls")}>
          <button type="button" onClick={() => navigateToPage(page - 1)} disabled={page <= 1} title={t("previousPage")} aria-label={t("previousPage")} className="grid size-10 place-items-center rounded-xl border border-[#ded4e7] bg-white text-[#6654a6] disabled:opacity-40"><ChevronLeft size={18} /></button>
          <form onSubmit={(event) => { event.preventDefault(); navigateToPage(pageInput); }} className="flex items-center gap-2"><label className="sr-only" htmlFor="reader-page">{t("pageNumber")}</label><input id="reader-page" inputMode="numeric" value={pageInput} onChange={(event) => setPageInput(event.target.value)} className="h-10 w-16 rounded-xl border border-[#ded4e7] bg-white px-2 text-center text-sm font-bold text-[#32264d]" /><span className="text-xs text-[#766b86]">{t("pageNumber")}</span><button type="submit" className="sr-only">{t("goToPage")}</button></form>
          <button type="button" onClick={() => navigateToPage(page + 1)} title={t("nextPage")} aria-label={t("nextPage")} className="grid size-10 place-items-center rounded-xl border border-[#ded4e7] bg-white text-[#6654a6]"><ChevronRight size={18} /></button>
          <button type="button" onClick={() => setZoom(zoom === "page-width" ? "90%" : "page-width")} title={t("fitWidth")} aria-label={t("fitWidth")} className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#ded4e7] bg-white px-3 text-xs font-bold text-[#6654a6]">{zoom === "page-width" ? t("fitWidth") : "90%"}</button>
          <button type="button" onClick={() => setZoom((value) => value === "page-width" ? "110%" : `${Math.min(200, Number.parseInt(value, 10) + 10)}%`)} title={t("zoomIn")} aria-label={t("zoomIn")} className="grid size-10 place-items-center rounded-xl border border-[#ded4e7] bg-white text-[#6654a6]"><ZoomIn size={17} /></button>
          <button type="button" onClick={() => setZoom((value) => value === "page-width" ? "90%" : `${Math.max(50, Number.parseInt(value, 10) - 10)}%`)} title={t("zoomOut")} aria-label={t("zoomOut")} className="grid size-10 place-items-center rounded-xl border border-[#ded4e7] bg-white text-[#6654a6]"><ZoomOut size={17} /></button>
          <button type="button" onClick={toggleBookmark} title={t(bookmarks.some((bookmark) => bookmark.page === page) ? "removeBookmark" : "bookmarkPage")} aria-label={t(bookmarks.some((bookmark) => bookmark.page === page) ? "removeBookmark" : "bookmarkPage")} className="grid size-10 place-items-center rounded-xl border border-[#ded4e7] bg-white text-[#6654a6]">{bookmarks.some((bookmark) => bookmark.page === page) ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}</button>
          <button type="button" onClick={toggleFullscreen} title={t("fullscreenReader")} aria-label={t("fullscreenReader")} className="grid size-10 place-items-center rounded-xl bg-[#6654a6] text-white"><Expand size={17} /></button>
        </div>
      </header>
      {saveError && <p role="status" className="m-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">{saveError}</p>}
      <div className="relative min-h-[60vh] bg-[#e8e5e1] sm:min-h-[72vh]">
        {frameLoading && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[#f7f5f2]/90"><AcademyLoader variant="compact" label={t("readerLoading")} /></div>}
        <iframe key={viewerUrl} src={viewerUrl} title={translation?.title || t("books")} allowFullScreen onLoad={handleFrameLoad} onError={() => { setFrameLoading(false); setError(t("readerError")); }} className="h-[70vh] min-h-[60vh] w-full border-0 sm:h-[78vh]" />
      </div>
      {bookmarks.length > 0 && <footer className="flex flex-wrap items-center gap-2 border-t border-[#eee5d9] bg-white p-3"><span className="me-1 text-xs font-bold text-[#6654a6]">{t("bookmarks")}:</span>{bookmarks.map((bookmark) => <button key={bookmark.id} type="button" onClick={() => navigateToPage(bookmark.page)} className="rounded-full border border-[#ded4e7] px-3 py-1.5 text-xs font-semibold text-[#493b64] hover:bg-[#f6f1fb]">{t("pageNumber")} {bookmark.page}</button>)}</footer>}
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
