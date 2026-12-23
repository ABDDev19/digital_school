import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, ExternalLink, FileArchive, Gamepad2, LoaderCircle, Plus, Send, Star, Trash2, UploadCloud, X, Link2, CheckCircle2, Pencil, PackageOpen } from "lucide-react";
import { apiRequest } from "../lib/api.js";
import { discardGameUploads, uploadGameZip } from "../lib/gameUploads.js";
import { gameText } from "../lib/gameCopy.js";
import { useApp } from "../context/AppContext.jsx";
import PageTitle from "../components/PageTitle.jsx";
import ImportGameCollectionsModal from "../components/admin/ImportGameCollectionsModal.jsx";

const languages = [
  { code: "en", label: "english" },
  { code: "fa", label: "dari" },
  { code: "ps", label: "pashto" },
];
const initialText = { en: "", fa: "", ps: "" };

function languageRecord(item, language) {
  return item.translations?.find((translation) => translation.language.toLowerCase() === language)
    || item.translations?.find((translation) => translation.language === "EN")
    || item.translations?.[0]
    || { title: item.slug, summary: "" };
}

function slugFromTitle(title) {
  const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 110);
  return `${slug || "game"}-${crypto.randomUUID().slice(0, 8)}`;
}

function errorCopyKey(error) {
  const keys = {
    GAME_ARCHIVE_NOT_FOUND: "archiveMissing",
    GAME_UPLOAD_REQUIRED: "missingEntry",
    GAME_ENTRY_NOT_FOUND: "missingEntry",
    INVALID_GAME_ZIP: "invalidZip",
    INVALID_GAME_PATH: "unsafePath",
    GAME_TOO_MANY_FILES: "tooManyFiles",
    GAME_TOO_LARGE: "tooLarge",
    GAME_FILE_TOO_LARGE: "fileTooLarge",
    GAME_ZIP_TOO_LARGE: "zipTooLarge",
    STORAGE_NOT_CONFIGURED: "storageMissing",
    TRANSLATIONS_REQUIRED: "noTitle",
    GAME_DETAILS_REQUIRED: "noGameDetails",
    EXTERNAL_GAME_REVIEW_REQUIRED: "externalReviewRequired",
    EXTERNAL_GAME_DETAILS_REQUIRED: "externalDetailsRequired",
    INVALID_GAME_ORIGINAL_URL: "invalidOriginalGameUrl",
    INVALID_GAME_EMBED_URL: "invalidEmbedGameUrl",
    GAME_EMBED_NOT_APPROVED: "embedNotApproved",
    INVALID_GAME_PLAYING_METHOD: "invalidPlayingMethod",
    INVALID_EMBED_PERMISSION: "invalidEmbedPermission",
  };
  return keys[error?.code] || keys[error?.message] || "saveFailed";
}

export function AdminGamesPage() {
  const { language } = useApp();
  const t = useCallback((key) => gameText(language, key), [language]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [importing, setImporting] = useState(false);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoadError("");
    try {
      const response = await apiRequest("/api/admin/content?type=GAME&limit=100");
      setItems(response.items || []);
    } catch {
      setLoadError(t("loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void refresh(); }, [refresh]);

  const remove = async (item) => {
    if (!window.confirm(t("deleteConfirm"))) return;
    setBusyId(item.id);
    setActionError("");
    try {
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    } catch {
      setActionError(t("deleteFailed"));
    } finally {
      setBusyId("");
    }
  };

  const publish = async (item) => {
    setBusyId(item.id);
    setActionError("");
    try {
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, { method: "PATCH", body: { status: "PUBLISHED" } });
      await refresh();
    } catch (error) {
      setActionError(t(errorCopyKey(error)));
    } finally {
      setBusyId("");
    }
  };

  const importStarterGames = async () => {
    setImporting(true);
    setActionError("");
    setActionNotice("");
    try {
      const result = await apiRequest("/api/admin/content/starter-games", { method: "POST", body: {} });
      setActionNotice(t("starterImportResult").replace("{created}", String(result.created)).replace("{skipped}", String(result.skipped)));
      await refresh();
    } catch (error) {
      setActionError(error?.message || t("saveFailed"));
    } finally {
      setImporting(false);
    }
  };

  const handleCollectionsImported = async ({ created, skipped }) => {
    setActionNotice(t("collectionImportSummary").replace("{created}", String(created)).replace("{skipped}", String(skipped)));
    setActionError("");
    await refresh();
  };

  const markExternalReviewed = async (item) => {
    setBusyId(item.id);
    setActionError("");
    try {
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        body: { data: { ...item.data, linkChecked: true } },
      });
      setActionNotice(t("externalMarkedReviewed"));
      await refresh();
    } catch (error) {
      setActionError(error?.message || t("saveFailed"));
    } finally {
      setBusyId("");
    }
  };

  const setFeatured = async (item) => {
    setBusyId(item.id);
    setActionError("");
    try {
      for (const current of items) {
        if (current.isFeatured && current.id !== item.id) {
          await apiRequest(`/api/admin/content/${encodeURIComponent(current.id)}`, { method: "PATCH", body: { isFeatured: false } });
        }
      }
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, { method: "PATCH", body: { isFeatured: !item.isFeatured } });
      await refresh();
    } catch {
      setActionError(t("featureFailed"));
    } finally {
      setBusyId("");
    }
  };

  const sorted = useMemo(() => [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug)), [items]);

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="PLAYFUL LEARNING"
        title={t("title")}
        description={t("intro")}
        actions={<div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCollectionModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-[#cde5df] bg-white px-4 py-3 text-sm font-bold text-[#087f83] shadow-sm transition hover:bg-[#f2faf7]">
            <PackageOpen size={17} /> {t("importCollections")}
          </button>
          <button type="button" disabled={importing} onClick={() => void importStarterGames()} className="inline-flex items-center gap-2 rounded-xl border border-[#cde5df] bg-white px-4 py-3 text-sm font-bold text-[#087f83] shadow-sm transition hover:bg-[#f2faf7] disabled:opacity-60">
            {importing ? <LoaderCircle size={17} className="animate-spin" /> : <Link2 size={17} />} {importing ? t("importingStarterCollection") : t("importStarterCollection")}
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#087f83] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#096d72]">
            <Plus size={17} /> {t("addGame")}
          </button>
        </div>}
      />

      {actionError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>}
      {actionNotice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{actionNotice}</p>}
      {loadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>}

      <div className="flex items-start gap-3 rounded-2xl border border-[#efdca9] bg-[#fff8e5] px-4 py-3 text-xs leading-5 text-[#6f5d30]"><ExternalLink size={16} className="mt-0.5 shrink-0" /><p className="m-0">{t("externalLinkNotice")}</p></div>

      <section className="overflow-hidden rounded-2xl border border-[#e8e5ef] bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#f0edf4] px-5 py-4">
          <span className="grid size-10 place-items-center rounded-xl bg-[#f3efff] text-[#6654a6]"><Gamepad2 size={19} /></span>
          <div><h2 className="text-base font-bold text-[#27223b]">{t("title")}</h2><p className="mt-0.5 text-xs text-[#7f788d]">{sorted.length} {t("assets")}</p></div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-5 py-12 text-sm text-[#777087]"><LoaderCircle size={17} className="animate-spin" /> {t("loading")}</div>
        ) : sorted.length === 0 ? (
          <div className="grid justify-items-center gap-3 px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-[#f6f3fa] text-[#8576b7]"><FileArchive size={25} /></span>
            <p className="max-w-md text-sm text-[#777087]">{t("empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-start">
              <thead><tr className="bg-[#faf9fc] text-xs font-semibold uppercase tracking-wide text-[#8d8799]">
                <th className="px-5 py-3 text-start">{t("tableName")}</th>
                <th className="px-4 py-3 text-start">{t("tableSubject")}</th>
                <th className="px-4 py-3 text-start">{t("tableGrade")}</th>
                <th className="px-4 py-3 text-start">{t("featuredLabel")}</th>
                <th className="px-4 py-3 text-start">{t("tableStatus")}</th>
                <th className="px-5 py-3 text-end">{t("tableActions")}</th>
              </tr></thead>
              <tbody>
                {sorted.map((item) => {
                  const translation = languageRecord(item, language);
                  const subjectTranslations = item.data?.subjectTranslations || {};
                  const subject = subjectTranslations[language] || item.data?.subject || item.data?.category || "—";
                  return <tr key={item.id} className="border-t border-[#f0edf4] text-sm text-[#504a5d]">
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3dc] text-[#c28123]"><Gamepad2 size={18} /></span><div><p className="font-semibold text-[#302a41]">{translation.title}</p><p className="mt-1 max-w-sm truncate text-xs text-[#918b9c]">{translation.summary || item.slug}</p></div></div></td>
                    <td className="px-4 py-4">{subject}</td>
                    <td className="px-4 py-4">{item.data?.grade || t("allGrades")}</td>
                    <td className="px-4 py-4">{item.isFeatured ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><Star size={12} fill="currentColor" />{t("featuredLabel")}</span> : <span className="text-xs text-[#8e8798]">—</span>}</td>
                    <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{item.status === "PUBLISHED" ? t("published") : t("draft")}</span></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-2">
                      {item.status === "PUBLISHED" && <button type="button" disabled={busyId === item.id} title={t(item.isFeatured ? "unfeatureGame" : "featureGame")} aria-label={t(item.isFeatured ? "unfeatureGame" : "featureGame")} aria-pressed={!!item.isFeatured} onClick={() => void setFeatured(item)} className={`grid size-9 place-items-center rounded-lg border disabled:opacity-50 ${item.isFeatured ? "border-amber-200 bg-amber-50 text-amber-700" : "border-[#e9e5ef] text-[#8b8396] hover:bg-[#f7f4ff]"}`}><Star size={15} fill={item.isFeatured ? "currentColor" : "none"} /></button>}
                      {item.data?.accessType === "EXTERNAL_LINK" && <button type="button" title={t("editGame")} aria-label={t("editGame")} onClick={() => { setEditingItem(item); setModalOpen(true); }} className="grid size-9 place-items-center rounded-lg border border-[#e9e5ef] text-[#087f83] hover:bg-[#f2faf7]"><Pencil size={14} /></button>}
                      {item.data?.entryUrl && <a href={item.data.playUrl || item.data.entryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#e9e5ef] px-3 py-2 text-xs font-semibold text-[#087f83] hover:bg-[#f2faf7]"><ExternalLink size={13} />{item.data.accessType === "EXTERNAL_LINK" ? t("checkLink") : t("preview")}</a>}
                      {item.data?.accessType === "EXTERNAL_LINK" && !item.data?.linkChecked && <button type="button" disabled={busyId === item.id} onClick={() => void markExternalReviewed(item)} className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50">{busyId === item.id ? <LoaderCircle size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}{t("markLinkChecked")}</button>}
                      {item.status !== "PUBLISHED" && item.data?.entryUrl && (item.data.accessType !== "EXTERNAL_LINK" || item.data.linkChecked) && <button type="button" disabled={busyId === item.id} onClick={() => void publish(item)} className="rounded-lg bg-[#087f83] px-3 py-2 text-xs font-semibold text-white hover:bg-[#096d72] disabled:opacity-50">{busyId === item.id ? t("publishing") : t("publish")}</button>}
                      {item.status === "PUBLISHED" && item.data?.accessType === "EXTERNAL_LINK" && <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={13} />{t("linkChecked")}</span>}
                      <button type="button" disabled={busyId === item.id} aria-label={t("delete")} onClick={() => void remove(item)} className="grid size-9 place-items-center rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 disabled:opacity-50">{busyId === item.id ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}</button>
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && <AddGameModal key={editingItem?.id || "new"} t={t} initialItem={editingItem} onClose={() => { setModalOpen(false); setEditingItem(null); }} onSaved={async () => { setModalOpen(false); setEditingItem(null); await refresh(); }} />}
      {collectionModalOpen && <ImportGameCollectionsModal t={t} onClose={() => setCollectionModalOpen(false)} onImported={handleCollectionsImported} />}
    </div>
  );
}

function AddGameModal({ t, initialItem, onClose, onSaved }) {
  const initialData = initialItem?.data || {};
  const initialTranslation = initialItem ? languageRecord(initialItem, "en") : { title: "", summary: "" };
  const initialSubject = initialData.subjectTranslations?.en || initialData.subject || "";
  const initialOriginalUrl = initialData.originalUrl || initialData.entryUrl || "";
  const [sourceType, setSourceType] = useState(initialItem ? "EXTERNAL" : "ZIP");
  const [titles, setTitles] = useState(() => ({ ...initialText, en: initialTranslation.title || "" }));
  const [descriptions, setDescriptions] = useState(() => ({ ...initialText, en: initialTranslation.summary || "" }));
  const [subjects, setSubjects] = useState(() => ({ ...initialText, en: initialSubject }));
  const [originalUrl, setOriginalUrl] = useState(initialOriginalUrl);
  const [embedUrl, setEmbedUrl] = useState(initialData.embedUrl || "");
  const [playingMethod, setPlayingMethod] = useState(initialData.playingMethod || "EXTERNAL");
  const [embeddingPermissionStatus, setEmbeddingPermissionStatus] = useState(initialData.embeddingPermissionStatus || "UNKNOWN");
  const [originalReviewed, setOriginalReviewed] = useState(!!initialData.linkChecked);
  const [grade, setGrade] = useState(initialData.grade || "All grades");
  const [duration, setDuration] = useState("5");
  const [zip, setZip] = useState(null);
  const [processed, setProcessed] = useState(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState({ percentage: 0, phase: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const updateRecord = (setter, language, value) => setter((current) => ({ ...current, [language]: value }));
  const close = async () => {
    if (saving) return;
    if (processed && !saved) await discardGameUploads(processed.uploadId, processed.assetPaths).catch(() => {});
    onClose();
  };

  const processZip = async (event) => {
    event.preventDefault();
    setError("");
    if (!zip) { setError(t("chooseZip")); return; }
    setSaving(true);
    try {
      const result = await uploadGameZip(zip, (percentage, phase) => setProgress({ percentage, phase }));
      setProcessed(result);
    } catch (uploadError) {
      setError(t(errorCopyKey(uploadError)));
    } finally {
      setSaving(false);
    }
  };

  const saveGame = async (status) => {
    setError("");
    if (!processed) { setError(t("missingEntry")); return; }
    if (languages.some(({ code }) => !titles[code].trim())) { setError(t("noTitle")); return; }
    if (languages.some(({ code }) => !descriptions[code].trim())) { setError(t("noDescription")); return; }
    if (languages.some(({ code }) => !subjects[code].trim())) { setError(t("noSubject")); return; }
    const minutes = Number(duration);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 90) { setError(t("invalidDuration")); return; }
    setSaving(true);
    try {
      await apiRequest(initialItem ? `/api/admin/content/${encodeURIComponent(initialItem.id)}` : "/api/admin/content", {
        method: initialItem ? "PATCH" : "POST",
        body: {
          ...(initialItem ? {} : { type: "GAME", slug: slugFromTitle(titles.en), sortOrder: 0 }),
          status,
          data: {
            grade,
            durationMinutes: minutes,
            subject: subjects.en.trim(),
            subjectTranslations: Object.fromEntries(Object.entries(subjects).map(([code, value]) => [code, value.trim()])),
            entryUrl: processed.entryUrl,
            thumbnailUrl: processed.thumbnailUrl,
            thumbnailSourceUrl: processed.thumbnailSourceUrl || null,
            uploadId: processed.uploadId,
            storagePrefix: processed.storagePrefix,
            assetPaths: processed.assetPaths,
            fileCount: processed.fileCount,
          },
          translations: languages.map(({ code }) => ({ language: code, title: titles[code].trim(), summary: descriptions[code].trim() || null })),
        },
      });
      setSaved(true);
      await onSaved();
    } catch (saveError) {
      setError(t(errorCopyKey(saveError)));
    } finally {
      setSaving(false);
    }
  };

  const saveExternalGame = async (status) => {
    setError("");
    if (!titles.en.trim() || !descriptions.en.trim() || !subjects.en.trim()) { setError(t("externalDetailsRequired")); return; }
    let source;
    try { source = new URL(originalUrl); } catch { source = null; }
    if (!source || source.protocol !== "https:" || source.username || source.password) { setError(t("invalidOriginalGameUrl")); return; }
    if (status === "PUBLISHED" && !originalReviewed) { setError(t("reviewExternalGame")); return; }
    if (playingMethod === "EMBEDDED" && (embeddingPermissionStatus !== "ALLOWED" || !embedUrl.trim())) { setError(t("embedNotApproved")); return; }
    setSaving(true);
    try {
      await apiRequest(initialItem ? `/api/admin/content/${encodeURIComponent(initialItem.id)}` : "/api/admin/content", {
        method: initialItem ? "PATCH" : "POST",
        body: {
          ...(initialItem ? {} : { type: "GAME", slug: slugFromTitle(titles.en), sortOrder: 0 }),
          status,
          data: {
            accessType: "EXTERNAL_LINK",
            provider: source.hostname,
            originalUrl: source.href,
            entryUrl: source.href,
            embedUrl: embedUrl.trim() || null,
            playingMethod,
            embeddingPermissionStatus,
            language: "en",
            grade,
            subject: subjects.en.trim(),
            subjectTranslations: { en: subjects.en.trim() },
            linkChecked: originalReviewed,
          },
          translations: [{ language: "en", title: titles.en.trim(), summary: descriptions.en.trim() }],
        },
      });
      setSaved(true);
      await onSaved();
    } catch (saveError) {
      setError(t(errorCopyKey(saveError)));
    } finally {
      setSaving(false);
    }
  };

  const phase = processed ? 2 : 1;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#171428]/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && void close()}>
      <section className="my-4 max-h-[calc(100vh-2rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/70 bg-white p-5 shadow-2xl sm:p-7" aria-labelledby="add-game-title">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div><span className="text-[11px] font-bold uppercase tracking-[.15em] text-[#8a79b7]">{t("workflow")}</span><h2 id="add-game-title" className="mt-1 text-2xl font-bold text-[#2d2741]">{t(initialItem ? "editGame" : "addGame")}</h2></div>
          <button type="button" disabled={saving} onClick={() => void close()} aria-label={t("cancel")} className="grid size-9 place-items-center rounded-lg text-[#817a8f] hover:bg-[#f4f1f8] disabled:opacity-50"><X size={19} /></button>
        </header>

        <div className="mb-5 grid gap-2 sm:grid-cols-2" role="group" aria-label={t("gameSourceType")}>
          {[['ZIP', "zipGameSource"], ["EXTERNAL", "externalGameSource"]].map(([value, key]) => <button key={value} type="button" disabled={!!initialItem && value === "ZIP"} onClick={() => setSourceType(value)} className={`rounded-xl border px-4 py-3 text-start text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${sourceType === value ? "border-[#087f83] bg-[#eef8f5] text-[#087f83]" : "border-[#e8e5ef] bg-white text-[#665f73] hover:bg-[#faf9fc]"}`}>{t(key)}</button>)}
        </div>

        {sourceType === "ZIP" && <div className="mb-6 grid grid-cols-3 gap-2">
          {["stepUpload", "stepDetails", "stepPublish"].map((key, index) => {
            const number = index + 1;
            const complete = processed && number === 1;
            const active = number === phase;
            return <div key={key} className={`flex min-w-0 items-center gap-2 border-b-2 px-1 pb-3 text-xs font-semibold sm:text-sm ${active ? "border-[#6654a6] text-[#51418b]" : complete ? "border-emerald-400 text-emerald-700" : "border-[#eeeaf3] text-[#9a94a4]"}`}><span className={`grid size-7 shrink-0 place-items-center rounded-full ${active ? "bg-[#eee9fb]" : complete ? "bg-emerald-50" : "bg-[#f5f3f7]"}`}>{complete ? <Check size={14} /> : number}</span><span className="truncate">{t(key)}</span></div>;
          })}
        </div>}

        {sourceType === "EXTERNAL" ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <input required maxLength={180} value={titles.en} onChange={(event) => updateRecord(setTitles, "en", event.target.value)} placeholder={t("titleLabel")} className="rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#087f83]" />
              <input maxLength={100} value={subjects.en} onChange={(event) => updateRecord(setSubjects, "en", event.target.value)} placeholder={t("subject")} className="rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#087f83]" />
              <textarea required maxLength={5000} rows={2} value={descriptions.en} onChange={(event) => updateRecord(setDescriptions, "en", event.target.value)} placeholder={t("description")} className="rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#087f83] sm:col-span-2" />
              <label className="grid gap-1.5 text-xs font-semibold text-[#655d73] sm:col-span-2">{t("originalGameUrl")}<input required type="url" inputMode="url" value={originalUrl} onChange={(event) => { setOriginalUrl(event.target.value); setOriginalReviewed(false); }} placeholder="https://example.org/game" className="rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#087f83]" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("playingMethod")}<select value={playingMethod} onChange={(event) => setPlayingMethod(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#087f83]"><option value="EXTERNAL">{t("externalPlayback")}</option><option value="EMBEDDED">{t("embeddedPlayback")}</option></select></label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("embedPermission")}<select value={embeddingPermissionStatus} onChange={(event) => setEmbeddingPermissionStatus(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#087f83]"><option value="UNKNOWN">{t("embedUnknown")}</option><option value="ALLOWED">{t("embedAllowed")}</option><option value="BLOCKED">{t("embedBlocked")}</option></select></label>
            </div>
            {playingMethod === "EMBEDDED" && <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("officialEmbedUrl")}<input required type="url" inputMode="url" value={embedUrl} onChange={(event) => setEmbedUrl(event.target.value)} placeholder="https://example.org/embed/game-id" className="rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#087f83]" /><small className="font-normal leading-5 text-[#777087]">{t("embedDomainInfo")}</small></label>}
            <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("grade")}<select value={grade} onChange={(event) => setGrade(event.target.value)} className="w-full rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#087f83] sm:max-w-xs">{["All grades", ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`)].map((value) => <option key={value} value={value}>{value === "All grades" ? t("allGrades") : value}</option>)}</select></label>
            {originalUrl.startsWith("https://") && <a href={originalUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOriginalReviewed(true)} className="inline-flex items-center gap-2 rounded-lg border border-[#e9e5ef] px-3 py-2 text-xs font-semibold text-[#087f83] hover:bg-[#f2faf7]"><ExternalLink size={14} />{t("checkLink")}</a>}
            <p className="m-0 rounded-xl border border-[#efdca9] bg-[#fff8e5] px-4 py-3 text-xs leading-5 text-[#6f5d30]">{t("embedPermissionInfo")}</p>
            {originalReviewed && <p className="m-0 text-xs font-semibold text-emerald-700">{t("linkChecked")}</p>}
            {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
            <footer className="flex flex-wrap justify-end gap-2 border-t border-[#f0edf4] pt-4"><button type="button" disabled={saving} onClick={() => void close()} className="mr-auto rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{t("cancel")}</button><button type="button" disabled={saving} onClick={() => void saveExternalGame("DRAFT")} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{saving ? t("saving") : t("saveDraft")}</button><button type="button" disabled={saving} onClick={() => void saveExternalGame("PUBLISHED")} className="inline-flex items-center gap-2 rounded-xl bg-[#087f83] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#096d72] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}{saving ? t("publishing") : t("publishGame")}</button></footer>
          </div>
        ) : !processed ? (
          <form onSubmit={processZip} className="space-y-5">
            <label className="block cursor-pointer rounded-xl border-2 border-dashed border-[#dcd4ec] bg-[#fbfaff] p-6 transition hover:border-[#9d8bcf] hover:bg-[#f8f5ff]">
              <input type="file" accept=".zip,application/zip" className="sr-only" disabled={saving} onChange={(event) => setZip(event.target.files?.[0] || null)} />
              <span className="flex items-center gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-[#725fab] shadow-sm"><UploadCloud size={22} /></span><span className="min-w-0"><b className="block truncate text-sm text-[#3d3653]">{zip?.name || t("gameZip")}</b><small className="mt-1 block text-xs leading-relaxed text-[#81798f]">{zip ? `${(zip.size / (1024 * 1024)).toFixed(1)} MB · ${t("backendWillValidate")}` : t("zipHint")}</small></span></span>
            </label>
            {saving && <div className="space-y-2" aria-live="polite"><div className="flex justify-between text-xs text-[#746b84]"><span>{t(progress.phase === "upload" ? "uploadingZip" : "processingZip")}</span><span>{progress.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#eeeaf4]"><div className="h-full rounded-full bg-[#7868b1] transition-all" style={{ width: `${progress.percentage}%` }} /></div></div>}
            {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
            <footer className="flex justify-end gap-2 border-t border-[#f0edf4] pt-4"><button type="button" disabled={saving} onClick={() => void close()} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{t("cancel")}</button><button type="submit" disabled={saving || !zip} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#584792] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <UploadCloud size={16} />}{saving ? t("processingZip") : t("uploadAndValidate")}</button></footer>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800"><span className="inline-flex items-center gap-2 font-semibold"><Check size={17} />{t("zipValidated")}</span><span>{processed.fileCount} {t("extractedFiles")}</span></div>
            {processed.thumbnailUrl && <div className="flex items-center gap-4 rounded-xl border border-[#e9e5f0] bg-[#fbfaff] p-3"><img src={processed.thumbnailUrl} alt={titles[language] || titles.en || t("previewTitle")} className="aspect-video w-36 rounded-lg object-cover" /><div><p className="m-0 text-sm font-bold text-[#3c3551]">{t("automaticThumbnail")}</p><p className="mb-0 mt-1 text-xs leading-5 text-[#777087]">{t("automaticThumbnailHint")}</p>{processed.thumbnailSourceUrl && <a href={processed.thumbnailSourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-xs font-semibold text-[#087f83] underline underline-offset-2">{t("thumbnailSourceLink")}</a>}</div></div>}
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
              <div className="space-y-4">
                <div className="rounded-xl border border-[#ebe7f1] bg-[#fbfaff] p-4">
                  <p className="mb-3 text-sm font-bold text-[#3c3551]">{t("gameDetails")}</p>
                  <div className="space-y-4">
                    {languages.map(({ code, label }) => <div key={code} className="grid gap-3 rounded-lg border border-[#f0edf4] bg-white p-3 sm:grid-cols-[90px_1fr]">
                      <div className="pt-2 text-xs font-bold text-[#746a8b]">{t(label)}</div>
                      <div className="grid gap-3">
                        <input required maxLength={180} value={titles[code]} onChange={(event) => updateRecord(setTitles, code, event.target.value)} placeholder={t("titleLabel")} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                        <textarea maxLength={5000} rows={2} value={descriptions[code]} onChange={(event) => updateRecord(setDescriptions, code, event.target.value)} placeholder={t("description")} className="w-full resize-y rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                        <input maxLength={100} value={subjects[code]} onChange={(event) => updateRecord(setSubjects, code, event.target.value)} placeholder={t("subject")} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                      </div>
                    </div>)}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("grade")}<select value={grade} onChange={(event) => setGrade(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8b78c3]">{["All grades", ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`)].map((value) => <option key={value} value={value}>{value === "All grades" ? t("allGrades") : value}</option>)}</select></label>
                  <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("duration")}<div className="flex items-center gap-2"><input type="number" min="1" max="90" value={duration} onChange={(event) => setDuration(event.target.value)} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8b78c3]" /><span className="text-sm font-normal">{t("minutes")}</span></div></label>
                </div>
              </div>
              <section className="overflow-hidden rounded-xl border border-[#e9e5f0] bg-white">
                <header className="flex flex-wrap items-start justify-between gap-2 border-b border-[#f0edf4] px-4 py-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[#887aa9]">{t("preview")}</p><h3 className="mt-1 text-sm font-bold text-[#302a41]">{titles[language] || titles.en || t("previewTitle")}</h3><p className="mt-1 text-xs text-[#777087]">{subjects[language] || subjects.en} · {grade}</p></div><a href={processed.playUrl || processed.entryUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#e9e5ef] px-2.5 py-2 text-xs font-semibold text-[#6654a6] hover:bg-[#f7f4ff]"><ExternalLink size={13} />{t("openGame")}</a></header>
                <iframe title={titles[language] || titles.en || t("previewTitle")} src={processed.playUrl || processed.entryUrl} sandbox="allow-scripts allow-forms allow-pointer-lock" allow="fullscreen; gamepad" allowFullScreen referrerPolicy="no-referrer" className="h-[min(62vh,620px)] min-h-[360px] w-full border-0 bg-white" />
              </section>
            </div>
            {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
            <footer className="flex flex-wrap justify-end gap-2 border-t border-[#f0edf4] pt-4"><button type="button" disabled={saving} onClick={() => void close()} className="mr-auto rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{t("cancel")}</button><button type="button" disabled={saving} onClick={() => void saveGame("DRAFT")} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{saving ? t("saving") : t("saveDraft")}</button><button type="button" disabled={saving} onClick={() => void saveGame("PUBLISHED")} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#584792] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}{saving ? t("publishing") : t("publishGame")}</button></footer>
          </div>
        )}
      </section>
    </div>
  );
}
