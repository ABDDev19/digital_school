import { cloneElement, useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Check, CircleAlert, FileUp, FolderTree, LoaderCircle, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, X } from "lucide-react";
import PageTitle from "../components/PageTitle.jsx";
import Button from "../components/Button.jsx";
import BookCover from "../components/BookCover.jsx";
import { useApp } from "../context/AppContext.jsx";
import { apiRequest } from "../lib/api.js";
import { bookAssetUrl, discardBookUpload, uploadBookFile } from "../lib/bookUploads.js";
import { languageLabels, libraryText } from "../lib/libraryCopy.js";
import textbookImport from "../../data/afghan-textbooks.import.json";

const languages = ["en", "fa", "ps"];
const statusOptions = ["DRAFT", "PUBLISHED", "ARCHIVED"];
const rightsOptions = ["UNREVIEWED", "LINK_ONLY", "AUTHORIZED", "PUBLIC_DOMAIN"];
const languageEnum = (language) => language?.toLowerCase();
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const errorCopy = {
  STORAGE_NOT_CONFIGURED: "storageSetup",
  RIGHTS_REVIEW_REQUIRED: "rightsUploadRequired",
  INVALID_UPLOAD: "invalidUpload",
};
const messageFor = (error, language) => errorCopy[error?.code]
  ? libraryText(language, errorCopy[error.code])
  : error?.message || "The request could not be completed.";

function localTranslations(rows = []) {
  return Object.fromEntries(languages.map((language) => {
    const value = rows.find((row) => languageEnum(row.language) === language);
    return [language, { title: value?.title || value?.name || "", summary: value?.summary || value?.description || "", body: typeof value?.body === "string" ? value.body : value?.body?.text || "" }];
  }));
}

function StatusPill({ status, language }) {
  const t = (key) => libraryText(language, key);
  const label = status === "PUBLISHED" ? "published" : status === "ARCHIVED" ? "archived" : "draft";
  const color = status === "PUBLISHED" ? "bg-[#e2f4e5] text-[#328657]" : status === "ARCHIVED" ? "bg-slate-100 text-slate-600" : "bg-[#fff0c8] text-[#92702b]";
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${color}`}>{t(label)}</span>;
}

export function AdminBooksPage() {
  const { language } = useApp();
  const t = (key, values) => libraryText(language, key, values);
  const [catalog, setCatalog] = useState({ grades: [], subjects: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [editor, setEditor] = useState(null);
  const [subjectEditor, setSubjectEditor] = useState(false);
  const [contentBook, setContentBook] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCatalog(await apiRequest("/api/admin/library"));
    } catch (reason) {
      setError(messageFor(reason, language));
    } finally {
      setLoading(false);
    }
  }, [language]);
  useEffect(() => { refresh(); }, [refresh]);

  const visibleItems = useMemo(() => (catalog.items || []).filter((item) => {
    const translated = localTranslations(item.translations);
    const matchesSearch = `${item.slug} ${translated.en.title} ${translated.fa.title} ${translated.ps.title}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (status === "ALL" || item.status === status);
  }), [catalog.items, search, status]);

  const remove = async (book) => {
    if (!window.confirm(t("confirmDelete"))) return;
    try {
      await apiRequest(`/api/admin/library/books/${book.id}`, { method: "DELETE" });
      setNotice(t("saved"));
      await refresh();
    } catch (reason) { setError(messageFor(reason, language)); }
  };

  return <div className="space-y-6">
    <PageTitle eyebrow={t("books")} title={t("adminTitle")} description={t("adminIntro")} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setImportOpen(true)} icon={FolderTree}>{t("importCatalog")}</Button><Button variant="outline" onClick={() => setSubjectEditor(true)} icon={Plus}>{t("createSubject")}</Button><Button onClick={() => setEditor({ mode: "create", item: null })} icon={Plus}>{t("addBook")}</Button></div>} />
    {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check size={16} />{notice}<button className="ms-auto" aria-label={t("cancel")} onClick={() => setNotice("")}><X size={15} /></button></div>}
    {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900"><div className="flex items-start gap-3"><CircleAlert size={18} className="mt-0.5" /><div><b>{t("errorTitle")}</b><p className="mb-0 mt-1">{error.includes("same-origin /api") || error.includes("VITE_API_URL") ? t("apiSetup") : error}</p></div><button className="ms-auto rounded-lg bg-white p-2" onClick={refresh} aria-label={t("retry")}><RefreshCw size={15} /></button></div></div>}
    <p className="flex items-start gap-2 rounded-2xl border border-[#efdb9e] bg-[#fff7dd] px-4 py-3 text-xs leading-5 text-[#6c5721]"><ShieldCheck size={16} className="mt-0.5" />{t("rightsNotice")}</p>
    <section className="overflow-hidden rounded-3xl border border-[#eadfcf] bg-[#fffdf8] shadow-[0_5px_0_rgba(71,48,100,.06)]">
      <div className="grid gap-3 border-b border-[#eee5d9] bg-[#fff7eb] p-4 md:grid-cols-[1fr_190px_auto]">
        <label className="relative"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-[#8b8293]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="w-full rounded-xl border border-[#e7deeb] bg-white py-3 pe-3 ps-10 text-sm outline-none focus:border-[#6654a6]" /></label>
        <label className="sr-only" htmlFor="book-status">{t("status")}</label><select id="book-status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-[#e7deeb] bg-white px-3 py-3 text-sm outline-none"><option value="ALL">{t("all")}</option>{statusOptions.map((value) => <option key={value} value={value}>{t(value.toLowerCase())}</option>)}</select>
        <span className="self-center text-xs text-[#766b86]">{visibleItems.length} / {catalog.items?.length || 0}</span>
      </div>
      {loading ? <div className="grid min-h-52 place-items-center text-sm text-[#766b86]"><LoaderCircle className="mb-2 animate-spin" />{t("loading")}</div> : visibleItems.length === 0 ? <div className="grid min-h-56 place-items-center px-5 text-center"><div><BookOpen size={30} className="mx-auto mb-3 text-[#8c7bb1]" /><p className="max-w-md text-sm text-[#766b86]">{catalog.items?.length ? t("noBooks") : t("noAdminBooks")}</p></div></div> : <div className="divide-y divide-[#eee5d9]">
        {visibleItems.map((book) => {
          const translated = localTranslations(book.translations);
          const chosen = translated[language]?.title || translated.en.title || translated.fa.title || translated.ps.title || book.slug;
          const subjectName = book.gradeSubject?.subject?.translations?.find((row) => languageEnum(row.language) === language)?.name || book.gradeSubject?.subject?.translations?.[0]?.name || "—";
          return <article key={book.id} className="grid gap-4 p-4 md:grid-cols-[72px_minmax(0,1fr)_auto] md:items-center md:p-5">
            <div className="grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-2xl bg-[#eee8fb] text-[#6654a6]">{book.coverStorageKey || book.coverUrl ? <img src={bookAssetUrl(book, "cover")} alt="" className="h-full w-full object-cover" /> : <BookCover title={chosen} subject={subjectName} grade={book.gradeSubject?.grade?.number} contentLanguage={languageEnum(book.contentLanguage)} language={language} className="h-full w-full rounded-none text-[6px]" />}</div>
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="m-0 truncate text-lg font-bold text-[#32264d]">{chosen}</h2><StatusPill status={book.status} language={language} /></div><p className="mb-0 mt-1 text-sm text-[#766b86]">{t("gradeLabel", { grade: book.gradeSubject?.grade?.number })} · {subjectName} · {languageLabels[language]?.[languageEnum(book.contentLanguage)]}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#766b86]"><span>{t(`bookType_${book.bookType || "textbook"}`)}</span><span>{book._count?.chapters || 0} {t("chapters").toLowerCase()}</span><span>{t("rightsStatus")}: {t(book.rightsStatus === "LINK_ONLY" ? "linkOnly" : book.rightsStatus === "AUTHORIZED" ? "authorized" : book.rightsStatus === "PUBLIC_DOMAIN" ? "publicDomain" : "unreviewed")}</span>{book.externalSourceId && <span>{t("catalogVerification")}: {t(`verification_${String(book.pdfVerificationStatus || "PENDING").toLowerCase()}`)}</span>}{book.coverAttribution && <span>{t("designedCover")}</span>}</div></div>
            <div className="flex flex-wrap gap-2 md:justify-end"><button onClick={() => setContentBook(book)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#ded4e7] px-3 text-xs font-bold text-[#6654a6] hover:bg-[#f6f1fb]"><FolderTree size={15} />{t("manageContent")}</button><button onClick={() => setEditor({ mode: "edit", item: book })} aria-label={t("editBook")} className="grid h-10 w-10 place-items-center rounded-xl border border-[#ded4e7] text-[#6654a6] hover:bg-[#f6f1fb]"><Pencil size={15} /></button><button onClick={() => remove(book)} aria-label={t("delete")} className="grid h-10 w-10 place-items-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50"><Trash2 size={15} /></button></div>
          </article>;
        })}
      </div>}
    </section>
    {editor && <BookEditor item={editor.item} grades={catalog.grades} subjects={catalog.subjects} language={language} onClose={() => setEditor(null)} onSaved={async () => { setEditor(null); setNotice(t("saved")); await refresh(); }} />}
    {subjectEditor && <SubjectEditor language={language} onClose={() => setSubjectEditor(false)} onSaved={async () => { setSubjectEditor(false); setNotice(t("saved")); await refresh(); }} />}
    {contentBook && <BookContentsManager bookId={contentBook.id} language={language} onClose={() => setContentBook(null)} />}
    {importOpen && <BookCatalogImportModal language={language} onClose={() => setImportOpen(false)} onImported={async (result) => { setImportOpen(false); setNotice(t("catalogImportComplete", { created: result.createdCount, updated: result.updatedCount })); await refresh(); }} />}
  </div>;
}

function BookCatalogImportModal({ language, onClose, onImported }) {
  const t = (key, values) => libraryText(language, key, values);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const books = textbookImport.books || [];
  const eligible = books.filter((book) => book.importEligible && ["fa", "ps"].includes(book.language));
  const filtered = books.filter((book) => {
    const title = Object.values(book.title || {}).join(" ");
    const haystack = `${title} ${book.subject} ${book.bookType} ${book.grade} ${book.language}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const countsBy = (key) => Object.entries(eligible.reduce((counts, book) => {
    const value = key === "grade" ? (book.grade ?? "?") : book[key] || "unknown";
    counts[value] = (counts[value] || 0) + 1;
    return counts;
  }, {})).sort(([a], [b]) => String(a).localeCompare(String(b), undefined, { numeric: true }));
  const countLabel = (key, value) => {
    if (key === "language") return languageLabels[language]?.[value] || value;
    if (key === "bookType") return t(`bookType_${value}`);
    if (key === "subject") {
      const names = eligible.find((book) => book.subject === value)?.subjectTitle;
      return names?.[language] || names?.fa || value;
    }
    return value;
  };

  async function importRecords() {
    if (!window.confirm(t("confirmCatalogImport", { count: eligible.length }))) return;
    setBusy(true); setProgress(0); setError(""); setResult(null);
    const totals = { createdCount: 0, updatedCount: 0 };
    const batchSize = 50;
    try {
      for (let start = 0; start < eligible.length; start += batchSize) {
        const records = eligible.slice(start, start + batchSize);
        const response = await apiRequest("/api/admin/library/import", { method: "POST", body: { records } });
        totals.createdCount += response.createdCount || 0;
        totals.updatedCount += response.updatedCount || 0;
        setProgress(Math.min(start + records.length, eligible.length));
      }
      setResult(totals);
      await onImported(totals);
    } catch (reason) {
      setError(reason?.message || t("catalogImportFailed"));
    } finally { setBusy(false); }
  }

  return <Modal title={t("catalogImportTitle")} onClose={busy ? () => {} : onClose} language={language} wide>
    <div className="grid gap-4">
      <p className="m-0 text-sm leading-6 text-[#766b86]">{t("catalogImportIntro")}</p>
      <div className="grid gap-2 rounded-2xl border border-[#efdb9e] bg-[#fff7dd] p-4 text-sm text-[#6c5721]"><p className="m-0 font-bold">{t("catalogRightsTitle")}</p><p className="m-0 leading-6">{t("catalogRightsNotice")}</p></div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {[["catalogDiscovered", books.length], ["catalogImportable", eligible.length], ["catalogVerified", books.filter((book) => book.verification?.status === "verified").length], ["catalogBroken", books.filter((book) => book.verification?.status === "broken").length], ["catalogPending", books.filter((book) => book.verification?.status === "pending").length], ["catalogDuplicates", textbookImport.summary?.duplicateLinksMerged || 0]].map(([key, value]) => <div key={key} className="rounded-2xl border border-[#eadfcf] bg-white p-3"><small className="block text-[#766b86]">{t(key)}</small><b className="mt-1 block text-xl text-[#32264d]">{value.toLocaleString(language)}</b></div>)}
      </div>
      <p className="m-0 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{t("catalogWarnings", { missing: books.filter((book) => !book.pdfSourceUrl).length, broken: books.filter((book) => book.verification?.status === "broken").length, pending: books.filter((book) => book.verification?.status === "pending").length, invalid: textbookImport.summary?.invalidPdfUrls || 0, duplicates: textbookImport.summary?.duplicateLinksMerged || 0, metadata: books.filter((book) => !["fa", "ps"].includes(book.language) || !Number.isInteger(book.grade) || !book.title?.[book.language]).length })}</p>
      <div className="grid gap-3 rounded-2xl border border-[#eadfcf] bg-[#fffaf2] p-4 md:grid-cols-2 xl:grid-cols-4">
        {[['grade', 'catalogByGrade'], ['language', 'catalogByLanguage'], ['subject', 'catalogBySubject'], ['bookType', 'catalogByType']].map(([key, label]) => <div key={key}><b className="text-xs text-[#6654a6]">{t(label)}</b><div className="mt-2 flex flex-wrap gap-1.5">{countsBy(key).map(([value, count]) => <span key={value} className="rounded-full bg-white px-2.5 py-1 text-[11px] text-[#493b64]">{countLabel(key, value)}: {count}</span>)}</div></div>)}
      </div>
      <label className="relative"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-[#8b8293]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("catalogSearch")} className="w-full rounded-xl border border-[#e7deeb] bg-white py-3 pe-3 ps-10 text-sm outline-none focus:border-[#6654a6]" /></label>
      <div className="max-h-64 overflow-auto rounded-2xl border border-[#eadfcf]"><table className="w-full min-w-[560px] text-start text-xs"><thead className="sticky top-0 bg-[#fff7eb] text-[#6654a6]"><tr><th className="p-3">{t("title")}</th><th className="p-3">{t("grade")}</th><th className="p-3">{t("contentLanguage")}</th><th className="p-3">{t("catalogBookType")}</th><th className="p-3">{t("catalogVerification")}</th></tr></thead><tbody>{filtered.slice(0, 100).map((book) => <tr key={book.externalSourceId} className="border-t border-[#eee5d9] text-[#493b64]"><td className="max-w-64 truncate p-3" dir="auto">{book.title?.[book.language] || Object.values(book.title || {})[0] || book.externalSourceId}</td><td className="p-3">{book.grade ?? "—"}</td><td className="p-3">{languageLabels[language]?.[book.language] || book.language}</td><td className="p-3">{t(`bookType_${book.bookType}`)}</td><td className="p-3">{t(`verification_${book.verification?.status || "pending"}`)}</td></tr>)}</tbody></table></div>
      {filtered.length > 100 && <p className="m-0 text-xs text-[#766b86]">{t("catalogPreviewLimit", { count: filtered.length })}</p>}
      {busy && <div className="rounded-xl bg-[#f6f1fb] p-3 text-sm text-[#493b64]" role="status">{t("catalogImportProgress", { current: progress, total: eligible.length })}</div>}
      {error && <p className="m-0 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error}</p>}
      {result && <p className="m-0 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{t("catalogImportComplete", { created: result.createdCount, updated: result.updatedCount })}</p>}
      <div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={onClose} className="rounded-xl border border-[#ded4e7] px-4 py-2.5 text-sm font-semibold disabled:opacity-50">{t("cancel")}</button><button type="button" disabled={busy || eligible.length === 0} onClick={importRecords} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <FolderTree size={16} />}{busy ? t("catalogImportProgress", { current: progress, total: eligible.length }) : t("catalogImportAction", { count: eligible.length })}</button></div>
    </div>
  </Modal>;
}

function BookEditor({ item, grades, subjects, language, onClose, onSaved }) {
  const t = (key) => libraryText(language, key);
  const original = localTranslations(item?.translations);
  const [form, setForm] = useState(() => ({
    slug: item?.slug || "",
    gradeNumber: String(item?.gradeSubject?.grade?.number || ""),
    subjectId: item?.gradeSubject?.subjectId || "",
    contentLanguage: languageEnum(item?.contentLanguage) || language,
    status: item?.status || "DRAFT",
    rightsStatus: item?.rightsStatus || "UNREVIEWED",
    edition: item?.edition || "",
    publisher: item?.publisher || "",
    publicationInfo: item?.publicationInfo || "",
    coverUrl: item?.coverUrl || "",
    coverStorageKey: item?.coverStorageKey || null,
    documentUrl: item?.documentUrl || "",
    documentStorageKey: item?.documentStorageKey || null,
    sourceUrl: item?.sourceUrl || "",
    translations: original,
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [uploading, setUploading] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const updateTranslation = (code, key, value) => setForm((old) => ({ ...old, slug: key === "title" && !old.slug ? slugify(value) : old.slug, translations: { ...old.translations, [code]: { ...old.translations[code], [key]: value } } }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError("");
    const newUploads = [];
    try {
      let coverStorageKey = form.coverStorageKey;
      let documentStorageKey = form.documentStorageKey;
      if (coverFile) {
        setUploading(t("coverUpload"));
        coverStorageKey = await uploadBookFile(coverFile, "cover", form.rightsStatus, setUploadProgress, t);
        newUploads.push(coverStorageKey);
      }
      if (documentFile) {
        setUploading(t("documentUpload"));
        setUploadProgress(0);
        documentStorageKey = await uploadBookFile(documentFile, "document", form.rightsStatus, setUploadProgress, t);
        newUploads.push(documentStorageKey);
      }
      setUploading("");
      const translations = languages.filter((code) => form.translations[code].title.trim()).map((code) => ({ language: code, title: form.translations[code].title.trim(), summary: form.translations[code].summary.trim() || null }));
      const payload = {
        slug: form.slug.trim() || slugify(form.translations.en.title || form.translations.fa.title || form.translations.ps.title),
        gradeNumber: Number(form.gradeNumber),
        subjectId: form.subjectId,
        contentLanguage: form.contentLanguage,
        status: form.status,
        rightsStatus: form.rightsStatus,
        edition: form.edition.trim() || null,
        publisher: form.publisher.trim() || null,
        publicationInfo: form.publicationInfo.trim() || null,
        coverUrl: coverFile ? null : form.coverUrl.trim() || null,
        coverStorageKey: coverStorageKey || null,
        documentStorageKey: documentStorageKey || null,
        sourceUrl: form.sourceUrl.trim() || null,
        translations,
      };
      await apiRequest(item ? `/api/admin/library/books/${item.id}` : "/api/admin/library/books", { method: item ? "PATCH" : "POST", body: payload });
      newUploads.length = 0;
      await onSaved();
    } catch (reason) {
      await Promise.allSettled(newUploads.map(discardBookUpload));
      setError(messageFor(reason, language));
    } finally { setSaving(false); setUploading(""); setUploadProgress(0); }
  }

  return <Modal title={item ? t("editBook") : t("addBook")} onClose={onClose} language={language}>
    <form className="grid gap-4" onSubmit={submit}>
      {item?.externalSourceId && <div className="rounded-2xl border border-[#efdb9e] bg-[#fff7dd] p-4 text-xs leading-5 text-[#6c5721]"><b>{t("sourceCatalogRecord")}</b><p className="mb-2 mt-1">{t("pdfVerification")}: {t(`verification_${String(item.pdfVerificationStatus || "PENDING").toLowerCase()}`)}{item.pdfHttpStatus ? ` · HTTP ${item.pdfHttpStatus}` : ""}{item.pdfFileSizeBytes ? ` · ${(item.pdfFileSizeBytes / (1024 * 1024)).toFixed(1)} MB` : ""}</p><div className="flex flex-wrap gap-3">{item.sourcePageUrl && <a href={item.sourcePageUrl} target="_blank" rel="noreferrer" className="underline">{t("sourcePage")}</a>}{item.pdfSourceUrl && <a href={item.pdfSourceUrl} target="_blank" rel="noreferrer" className="underline">{t("sourcePdf")}</a>}</div><p className="mb-0 mt-2">{t("catalogRightsNotice")}</p></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label={t("grade")}><select required value={form.gradeNumber} onChange={(event) => update("gradeNumber", event.target.value)}><option value="">—</option>{grades.map((grade) => <option key={grade.id} value={grade.number}>{t("gradeLabel").replace("{grade}", grade.number.toLocaleString(language))}</option>)}</select></TextField>
        <TextField label={t("subject")}><select required value={form.subjectId} onChange={(event) => update("subjectId", event.target.value)}><option value="">—</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.translations?.find((row) => languageEnum(row.language) === language)?.name || subject.translations?.[0]?.name || subject.slug}</option>)}</select></TextField>
        <TextField label={t("contentLanguage")}><select value={form.contentLanguage} onChange={(event) => update("contentLanguage", event.target.value)}>{languages.map((code) => <option key={code} value={code}>{languageLabels[language]?.[code]}</option>)}</select></TextField>
        <TextField label={t("status")}><select value={form.status} onChange={(event) => update("status", event.target.value)}>{statusOptions.map((value) => <option key={value} value={value}>{t(value.toLowerCase())}</option>)}</select></TextField>
        <TextField label={t("rightsStatus")}><select value={form.rightsStatus} onChange={(event) => update("rightsStatus", event.target.value)}>{rightsOptions.map((value) => <option key={value} value={value}>{t(value === "LINK_ONLY" ? "linkOnly" : value === "AUTHORIZED" ? "authorized" : value === "PUBLIC_DOMAIN" ? "publicDomain" : "unreviewed")}</option>)}</select></TextField>
        <TextField label={t("slug")}><input required value={form.slug} onChange={(event) => update("slug", slugify(event.target.value))} placeholder="grade-1-mathematics" /></TextField>
        <TextField label={t("edition")}><input value={form.edition} onChange={(event) => update("edition", event.target.value)} /></TextField>
        <TextField label={t("publisher")}><input value={form.publisher} onChange={(event) => update("publisher", event.target.value)} /></TextField>
        <TextField label={t("coverUpload")}><input type="file" accept="image/png,image/jpeg,image/webp" disabled={!(["AUTHORIZED", "PUBLIC_DOMAIN"].includes(form.rightsStatus))} onChange={(event) => { const file = event.target.files?.[0] || null; setCoverFile(file); if (file) update("coverUrl", ""); }} /></TextField>
        <TextField label={t("documentUpload")}><input type="file" accept="application/pdf,.pdf" disabled={!(["AUTHORIZED", "PUBLIC_DOMAIN"].includes(form.rightsStatus))} onChange={(event) => { const file = event.target.files?.[0] || null; setDocumentFile(file); if (file) update("documentUrl", ""); }} /></TextField>
        <TextField label={t("coverUrl")}><input type="url" value={form.coverUrl} onChange={(event) => { update("coverUrl", event.target.value); if (event.target.value) update("coverStorageKey", null); }} /></TextField>
        <TextField label={t("sourceUrl")}><input type="url" value={form.sourceUrl} onChange={(event) => update("sourceUrl", event.target.value)} /></TextField>
        <TextField label={t("publicationInfo")}><input value={form.publicationInfo} onChange={(event) => update("publicationInfo", event.target.value)} /></TextField>
      </div>
      <div className="rounded-2xl border border-[#eadfcf] bg-[#fffaf2] p-4"><h3 className="mb-1 font-bold text-[#32264d]">{t("translations")}</h3><p className="text-xs text-[#766b86]">{t("requiredForPublish")}</p><div className="grid gap-4 md:grid-cols-3">{languages.map((code) => <div key={code} className="grid content-start gap-2 rounded-xl border border-[#eadfcf] bg-white p-3"><b className="text-xs text-[#6654a6]">{languageLabels[language]?.[code]}</b><input value={form.translations[code].title} onChange={(event) => updateTranslation(code, "title", event.target.value)} placeholder={t("title")} className="w-full rounded-lg border border-[#e7deeb] px-3 py-2 text-sm" /><textarea value={form.translations[code].summary} onChange={(event) => updateTranslation(code, "summary", event.target.value)} placeholder={t("summary")} rows="3" className="w-full resize-y rounded-lg border border-[#e7deeb] px-3 py-2 text-sm" /></div>)}</div></div>
      <div className="rounded-xl border border-[#ded4e7] bg-[#f8f5fb] p-3 text-xs text-[#6654a6]">
        <p className="mb-1 flex items-center gap-2 font-bold"><FileUp size={15} />{t("privateUploads")}</p>
        <p className="mb-1">{t("uploadRules")}</p>
        {(coverFile || documentFile) && <p className="mb-0 font-semibold">{uploading ? `${uploading} · ${uploadProgress}%` : [coverFile?.name, documentFile?.name].filter(Boolean).join(" · ")}</p>}
        {!uploading && !coverFile && !documentFile && item?.coverStorageKey && <p className="mb-0">{t("coverAttached")}</p>}
        {!uploading && !coverFile && !documentFile && item?.documentStorageKey && <p className="mb-0">{t("pdfAttached")}</p>}
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-[#ded4e7] px-4 py-2.5 text-sm font-semibold">{t("cancel")}</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{saving ? uploading ? `${t("uploading")} ${uploadProgress}%` : t("saving") : t("save")}</button></div>
    </form>
  </Modal>;
}

function SubjectEditor({ language, onClose, onSaved }) {
  const t = (key) => libraryText(language, key);
  const [names, setNames] = useState({ en: "", fa: "", ps: "" });
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiRequest("/api/admin/library/subjects", { method: "POST", body: { slug: slug || slugify(names.en || names.fa || names.ps), translations: languages.map((code) => ({ language: code, name: names[code] })) } });
      await onSaved();
    } catch (reason) { setError(messageFor(reason, language)); } finally { setSaving(false); }
  }
  return <Modal title={t("createSubject")} onClose={onClose} language={language}><form onSubmit={submit} className="grid gap-4"><p className="text-sm text-[#766b86]">{t("subjectNames")}</p><TextField label={t("subjectSlug")}><input required value={slug} onChange={(event) => setSlug(slugify(event.target.value))} /></TextField><div className="grid gap-3 sm:grid-cols-3">{languages.map((code) => <TextField key={code} label={languageLabels[language]?.[code]}><input required value={names[code]} onChange={(event) => { setNames((old) => ({ ...old, [code]: event.target.value })); if (code === "en" && !slug) setSlug(slugify(event.target.value)); }} /></TextField>)}</div>{error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}<div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-[#ded4e7] px-4 py-2.5 text-sm font-semibold">{t("cancel")}</button><button disabled={saving} className="rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white">{saving ? t("savingSubject") : t("saveSubject")}</button></div></form></Modal>;
}

function BookContentsManager({ bookId, language, onClose }) {
  const t = (key) => libraryText(language, key);
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setBook((await apiRequest(`/api/admin/library/books/${bookId}`)).item); }
    catch (reason) { setError(messageFor(reason, language)); }
    finally { setLoading(false); }
  }, [bookId]);
  useEffect(() => { load(); }, [load]);
  const remove = async (kind, id) => {
    if (!window.confirm(t("confirmDeleteEntry"))) return;
    try { await apiRequest(`/api/admin/library/${kind}/${id}`, { method: "DELETE" }); await load(); }
    catch (reason) { setError(messageFor(reason, language)); }
  };
  return <Modal title={book?.translations?.find((row) => languageEnum(row.language) === language)?.title || book?.slug || t("manageContent")} onClose={onClose} language={language} wide>
    {loading ? <div className="grid min-h-36 place-items-center text-sm">{t("loading")}</div> : error ? <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}<button className="ms-3 underline" onClick={load}>{t("retry")}</button></div> : <div className="grid max-h-[70vh] gap-4 overflow-y-auto pe-1">
      <button onClick={() => setEditor({ kind: "chapter", parentId: bookId, record: null })} className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white"><Plus size={16} />{t("addChapter")}</button>
      {!book.chapters?.length && <p className="rounded-xl border border-dashed border-[#d8cde0] p-4 text-sm text-[#766b86]">{t("noChapters")}</p>}
      {book.chapters?.map((chapter, index) => <article key={chapter.id} className="rounded-2xl border border-[#eadfcf] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="mb-1 text-[11px] uppercase tracking-wide text-[#9a7185]">{t("chapters")} {index + 1} · {chapter.status === "PUBLISHED" ? t("published") : t("draft")}</p><h3 className="mb-0 font-bold text-[#32264d]">{chapter.translations?.find((row) => languageEnum(row.language) === language)?.title || chapter.translations?.[0]?.title || chapter.slug}</h3></div><div className="flex gap-2"><button className="rounded-lg border p-2 text-[#6654a6]" onClick={() => setEditor({ kind: "chapter", parentId: bookId, record: chapter })} aria-label={t("editBook")}><Pencil size={15} /></button><button className="rounded-lg border border-rose-200 p-2 text-rose-700" onClick={() => remove("chapters", chapter.id)} aria-label={t("delete")}><Trash2 size={15} /></button><button onClick={() => setEditor({ kind: "lesson", parentId: chapter.id, record: null })} className="inline-flex items-center gap-1 rounded-lg border border-[#ded4e7] px-3 text-xs font-bold text-[#6654a6]"><Plus size={13} />{t("addLesson")}</button></div></div>
        <div className="mt-3 grid gap-2">{chapter.lessons?.map((lesson) => <div key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#faf7f1] px-3 py-2"><span className="text-sm text-[#493b64]">{lesson.translations?.find((row) => languageEnum(row.language) === language)?.title || lesson.translations?.[0]?.title || lesson.slug}</span><span className="flex gap-1"><button className="rounded-lg p-2 text-[#6654a6]" onClick={() => setEditor({ kind: "lesson", parentId: chapter.id, record: lesson })} aria-label={t("editBook")}><Pencil size={14} /></button><button className="rounded-lg p-2 text-rose-700" onClick={() => remove("lessons", lesson.id)} aria-label={t("delete")}><Trash2 size={14} /></button></span></div>)}{!chapter.lessons?.length && <p className="mb-0 text-xs text-[#766b86]">{t("noLessons")}</p>}</div>
      </article>)}
    </div>}
    {editor && <ContentEditor {...editor} language={language} onClose={() => setEditor(null)} onSaved={async () => { setEditor(null); await load(); }} />}
  </Modal>;
}

function ContentEditor({ kind, parentId, record, language, onClose, onSaved }) {
  const t = (key) => libraryText(language, key);
  const [form, setForm] = useState(() => ({
    slug: record?.slug || "",
    status: record?.status || "DRAFT",
    sortOrder: String(record?.sortOrder ?? 0),
    translations: localTranslations(record?.translations),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = (code, key, value) => setForm((old) => ({ ...old, slug: key === "title" && !old.slug ? slugify(value) : old.slug, translations: { ...old.translations, [code]: { ...old.translations[code], [key]: value } } }));
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const translations = languages.filter((code) => form.translations[code].title.trim()).map((code) => ({ language: code, title: form.translations[code].title.trim(), summary: form.translations[code].summary.trim() || null, ...(kind === "lesson" ? { body: form.translations[code].body || null } : {}) }));
      const payload = { slug: form.slug || slugify(form.translations.en.title || form.translations.fa.title || form.translations.ps.title), status: form.status, sortOrder: Number(form.sortOrder), translations };
      const path = kind === "chapter" ? record ? `/api/admin/library/chapters/${record.id}` : `/api/admin/library/books/${parentId}/chapters` : record ? `/api/admin/library/lessons/${record.id}` : `/api/admin/library/chapters/${parentId}/lessons`;
      await apiRequest(path, { method: record ? "PATCH" : "POST", body: payload });
      await onSaved();
    } catch (reason) { setError(messageFor(reason, language)); } finally { setSaving(false); }
  }
  return <Modal title={kind === "chapter" ? t("chapters") : t("lessons")} onClose={onClose} language={language} nested>
    <form onSubmit={submit} className="grid gap-4">
      <TextField label={t("slug")}><input required value={form.slug} onChange={(event) => setForm((old) => ({ ...old, slug: slugify(event.target.value) }))} /></TextField>
      <div className="grid gap-3 sm:grid-cols-2"><TextField label={t("status")}><select value={form.status} onChange={(event) => setForm((old) => ({ ...old, status: event.target.value }))}>{statusOptions.map((value) => <option key={value} value={value}>{t(value.toLowerCase())}</option>)}</select></TextField><TextField label="#"><input type="number" min="0" value={form.sortOrder} onChange={(event) => setForm((old) => ({ ...old, sortOrder: event.target.value }))} /></TextField></div>
      {languages.map((code) => <div key={code} className="grid gap-2 rounded-xl border border-[#eadfcf] p-3 sm:grid-cols-2"><b className="sm:col-span-2 text-xs text-[#6654a6]">{languageLabels[language]?.[code]}</b><input value={form.translations[code].title} onChange={(event) => update(code, "title", event.target.value)} placeholder={kind === "chapter" ? t("chapterTitle") : t("lessonTitle")} className="rounded-lg border border-[#e7deeb] px-3 py-2 text-sm" /><input value={form.translations[code].summary} onChange={(event) => update(code, "summary", event.target.value)} placeholder={kind === "lesson" ? t("lessonSummary") : t("summary")} className="rounded-lg border border-[#e7deeb] px-3 py-2 text-sm" />{kind === "lesson" && <textarea value={form.translations[code].body} onChange={(event) => update(code, "body", event.target.value)} placeholder={t("addText")} rows="3" className="resize-y rounded-lg border border-[#e7deeb] px-3 py-2 text-sm sm:col-span-2" />}</div>)}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-[#ded4e7] px-4 py-2 text-sm">{t("cancel")}</button><button disabled={saving} className="rounded-xl bg-[#6654a6] px-4 py-2 text-sm font-bold text-white">{saving ? t("saving") : t("save")}</button></div>
    </form>
  </Modal>;
}

function TextField({ label, children }) { return <label className="grid gap-1.5 text-xs font-semibold text-[#695f77]">{label}{children.type === "input" || children.type === "select" || children.type === "textarea" ? cloneElement(children, { className: "w-full rounded-xl border border-[#e7deeb] bg-white px-3 py-2.5 text-sm font-normal text-[#302349] outline-none focus:border-[#6654a6] focus:ring-2 focus:ring-[#6654a6]/10" }) : children}</label>; }

function Modal({ title, onClose, children, language, wide = false, nested = false }) {
  const t = (key) => libraryText(language, key);
  return <div className={`fixed inset-0 ${nested ? "z-[80]" : "z-50"} grid place-items-center bg-[#271d38]/45 p-3 backdrop-blur-sm`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label={title} className={`max-h-[94vh] w-full ${wide ? "max-w-5xl" : "max-w-3xl"} overflow-y-auto rounded-3xl border border-[#eadfcf] bg-[#fffdf8] p-5 shadow-[0_18px_55px_rgba(35,24,55,.25)] sm:p-7`}>
      <div className="mb-5 flex items-start justify-between gap-3"><h2 className="m-0 text-2xl font-bold text-[#32264d]">{title}</h2><button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-[#ded4e7] text-[#6654a6]" aria-label={t("cancel")}><X size={17} /></button></div>
      {children}
    </section>
  </div>;
}
