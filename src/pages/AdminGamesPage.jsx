import { useCallback, useEffect, useMemo, useState } from "react";
import { FileArchive, Gamepad2, LoaderCircle, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { apiRequest } from "../lib/api.js";
import { discardGameUploads, uploadGameZip } from "../lib/gameUploads.js";
import { gameText } from "../lib/gameCopy.js";
import { useApp } from "../context/AppContext.jsx";
import PageTitle from "../components/PageTitle.jsx";

const languages = [
  { code: "en", label: "english" },
  { code: "fa", label: "dari" },
  { code: "ps", label: "pashto" },
];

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

export function AdminGamesPage() {
  const { language } = useApp();
  const t = useCallback((key) => gameText(language, key), [language]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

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

  const sorted = useMemo(() => [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug)), [items]);

  return (
    <div className="space-y-6">
      <PageTitle
        eyebrow="PLAYFUL LEARNING"
        title={t("title")}
        description={t("intro")}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#584792]">
            <Plus size={17} /> {t("addGame")}
          </button>
        }
      />

      {actionError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{actionError}</p>}
      {loadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>}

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
            <table className="w-full min-w-[680px] border-collapse text-start">
              <thead><tr className="bg-[#faf9fc] text-xs font-semibold uppercase tracking-wide text-[#8d8799]">
                <th className="px-5 py-3 text-start">{t("tableName")}</th>
                <th className="px-4 py-3 text-start">{t("tableCategory")}</th>
                <th className="px-4 py-3 text-start">{t("tableGrade")}</th>
                <th className="px-4 py-3 text-start">{t("tableStatus")}</th>
                <th className="px-5 py-3 text-end">{t("tableActions")}</th>
              </tr></thead>
              <tbody>
                {sorted.map((item) => {
                  const translation = languageRecord(item, language);
                  return <tr key={item.id} className="border-t border-[#f0edf4] text-sm text-[#504a5d]">
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3dc] text-[#c28123]"><Gamepad2 size={18} /></span><div><p className="font-semibold text-[#302a41]">{translation.title}</p><p className="mt-1 max-w-sm truncate text-xs text-[#918b9c]">{translation.summary || item.slug}</p></div></div></td>
                    <td className="px-4 py-4">{item.data?.categoryTranslations?.[language] || item.data?.category || "—"}</td>
                    <td className="px-4 py-4">{item.data?.grade || t("allGrades")}</td>
                    <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{item.status === "PUBLISHED" ? t("published") : t("draft")}</span></td>
                    <td className="px-5 py-4"><div className="flex justify-end gap-2">
                      {item.status === "PUBLISHED" && item.data?.entryUrl && <a href={item.data.entryUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[#e9e5ef] px-3 py-2 text-xs font-semibold text-[#6654a6] hover:bg-[#f7f4ff]">{t("openGame")}</a>}
                      <button type="button" disabled={busyId === item.id} aria-label={t("delete")} onClick={() => void remove(item)} className="grid size-9 place-items-center rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 disabled:opacity-50">{busyId === item.id ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}</button>
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && <AddGameModal t={t} onClose={() => setModalOpen(false)} onSaved={async () => { setModalOpen(false); await refresh(); }} />}
    </div>
  );
}

function AddGameModal({ t, onClose, onSaved }) {
  const [titles, setTitles] = useState({ en: "", fa: "", ps: "" });
  const [descriptions, setDescriptions] = useState({ en: "", fa: "", ps: "" });
  const [categories, setCategories] = useState({ en: "", fa: "", ps: "" });
  const [grade, setGrade] = useState("All grades");
  const [duration, setDuration] = useState("5");
  const [zip, setZip] = useState(null);
  const [publish, setPublish] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState({ percentage: 0, completed: 0, total: 0 });
  const [error, setError] = useState("");

  const updateRecord = (setter, language, value) => setter((current) => ({ ...current, [language]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!zip) { setError(t("chooseZip")); return; }
    if (languages.some(({ code }) => !titles[code].trim())) { setError(t("noTitle")); return; }
    setSaving(true);
    let gameId = "";
    let uploaded = null;
    try {
      const payload = await apiRequest("/api/admin/content", {
        method: "POST",
        body: {
          type: "GAME",
          slug: slugFromTitle(titles.en),
          status: "DRAFT",
          sortOrder: 0,
          data: { grade, durationMinutes: Number(duration), category: categories.en.trim(), categoryTranslations: categories },
          translations: languages.map(({ code }) => ({ language: code, title: titles[code].trim(), summary: descriptions[code].trim() || null })),
        },
      });
      gameId = payload.item.id;
      uploaded = await uploadGameZip(zip, gameId, (percentage, completed, total) => setProgress({ percentage, completed, total }));
      await apiRequest(`/api/admin/content/${encodeURIComponent(gameId)}`, {
        method: "PATCH",
        body: {
          status: publish ? "PUBLISHED" : "DRAFT",
          data: {
            grade,
            durationMinutes: Number(duration),
            category: categories.en.trim(),
            categoryTranslations: categories,
            entryUrl: uploaded.entryUrl,
            uploadId: uploaded.uploadId,
            storagePrefix: uploaded.prefix,
            assetPaths: uploaded.assetPaths,
            fileCount: uploaded.assetPaths.length,
          },
        },
      });
      await onSaved();
    } catch (saveError) {
      if (gameId && uploaded) await discardGameUploads(gameId, uploaded.uploadId, uploaded.assetPaths).catch(() => {});
      if (gameId) await apiRequest(`/api/admin/content/${encodeURIComponent(gameId)}`, { method: "DELETE" }).catch(() => {});
      const localizedKeys = new Set(["chooseZip", "invalidZip", "missingEntry", "unsafePath", "tooManyFiles", "tooLarge", "fileTooLarge"]);
      const message = saveError?.code === "STORAGE_NOT_CONFIGURED"
        ? t("storageMissing")
        : localizedKeys.has(saveError?.message) ? t(saveError.message) : saveError?.message;
      setError(message || t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#171428]/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <form onSubmit={submit} className="my-4 max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/70 bg-white p-5 shadow-2xl sm:p-7" aria-labelledby="add-game-title">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div><span className="text-[11px] font-bold uppercase tracking-[.15em] text-[#8a79b7]">{t("gameZip")}</span><h2 id="add-game-title" className="mt-1 text-2xl font-bold text-[#2d2741]">{t("addGame")}</h2></div>
          <button type="button" disabled={saving} onClick={onClose} aria-label={t("cancel")} className="grid size-9 place-items-center rounded-lg text-[#817a8f] hover:bg-[#f4f1f8] disabled:opacity-50"><X size={19} /></button>
        </header>

        <div className="space-y-5">
          <div className="rounded-xl border border-[#ebe7f1] bg-[#fbfaff] p-4">
            <p className="mb-3 text-sm font-bold text-[#3c3551]">{t("titleLabel")} · {t("description")}</p>
            <div className="space-y-4">
              {languages.map(({ code, label }) => <div key={code} className="grid gap-3 rounded-lg border border-[#f0edf4] bg-white p-3 sm:grid-cols-[90px_1fr]">
                <div className="pt-2 text-xs font-bold text-[#746a8b]">{t(label)}</div>
                <div className="grid gap-3">
                  <input required maxLength={180} value={titles[code]} onChange={(event) => updateRecord(setTitles, code, event.target.value)} placeholder={t("titleLabel")} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                  <textarea maxLength={5000} rows={2} value={descriptions[code]} onChange={(event) => updateRecord(setDescriptions, code, event.target.value)} placeholder={t("description")} className="w-full resize-y rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                  <input maxLength={80} value={categories[code]} onChange={(event) => updateRecord(setCategories, code, event.target.value)} placeholder={t("category")} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm outline-none focus:border-[#8b78c3] focus:ring-2 focus:ring-[#8b78c3]/15" />
                </div>
              </div>)}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("grade")}<select value={grade} onChange={(event) => setGrade(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8b78c3]">{["All grades", ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`)].map((value) => <option key={value} value={value}>{value === "All grades" ? t("allGrades") : value}</option>)}</select></label>
            <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("duration")}<div className="flex items-center gap-2"><input type="number" min="1" max="90" value={duration} onChange={(event) => setDuration(event.target.value)} className="w-full rounded-lg border border-[#e7e2ee] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8b78c3]" /><span className="text-sm font-normal">{t("minutes")}</span></div></label>
          </div>

          <label className="block cursor-pointer rounded-xl border-2 border-dashed border-[#dcd4ec] bg-[#fbfaff] p-4 transition hover:border-[#9d8bcf] hover:bg-[#f8f5ff]">
            <input type="file" accept=".zip,application/zip" className="sr-only" disabled={saving} onChange={(event) => setZip(event.target.files?.[0] || null)} />
            <span className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-[#725fab] shadow-sm"><UploadCloud size={21} /></span><span className="min-w-0"><b className="block truncate text-sm text-[#3d3653]">{zip?.name || t("gameZip")}</b><small className="mt-1 block text-xs leading-relaxed text-[#81798f]">{zip ? `${t("uploadReady")} · ${(zip.size / (1024 * 1024)).toFixed(1)} MB` : t("zipHint")}</small></span></span>
          </label>

          {saving && progress.total > 0 && <div className="space-y-2" aria-live="polite"><div className="flex justify-between text-xs text-[#746b84]"><span>{t("uploading")} · {progress.completed}/{progress.total} {t("uploaded")}</span><span>{progress.percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#eeeaf4]"><div className="h-full rounded-full bg-[#7868b1] transition-all" style={{ width: `${progress.percentage}%` }} /></div></div>}
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[#574f66]"><input type="checkbox" checked={publish} onChange={(event) => setPublish(event.target.checked)} className="mt-0.5 accent-[#6654a6]" /><span>{publish ? t("publish") : t("saveDraft")}</span></label>
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
        </div>

        <footer className="mt-6 flex justify-end gap-2 border-t border-[#f0edf4] pt-4">
          <button type="button" disabled={saving} onClick={onClose} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e] hover:bg-[#f8f6fa] disabled:opacity-50">{t("cancel")}</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#6654a6] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#584792] disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <UploadCloud size={16} />}{saving ? `${t("uploading")} ${progress.percentage}%` : t("save")}</button>
        </footer>
      </form>
    </div>
  );
}
