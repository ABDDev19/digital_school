import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Check, ChevronRight, Eye, FileText, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api.js";
import { curriculumText } from "../lib/curriculumCopy.js";
import { useApp } from "../context/AppContext.jsx";

const languages = ["en", "fa", "ps"];
const types = {
  SUBJECT: { key: "subjects", parentType: null, parentKey: "", studentPath: "subjects" },
  CHAPTER: { key: "chapters", parentType: "SUBJECT", parentKey: "subjects", studentPath: "chapters" },
  LESSON: { key: "lessons", parentType: "CHAPTER", parentKey: "chapters", studentPath: "lessons" },
};
const blankTranslations = () => ({ en: { title: "", summary: "" }, fa: { title: "", summary: "" }, ps: { title: "", summary: "" } });
const languageLabel = { en: "english", fa: "dari", ps: "pashto" };

function getTranslation(item, language) {
  return item?.translations?.find((entry) => entry.language.toLowerCase() === language)
    || item?.translations?.find((entry) => entry.language === "EN")
    || item?.translations?.[0]
    || { title: item?.slug || "", summary: "" };
}

function slugFromTitle(title) {
  const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 110);
  return `${slug || "curriculum-item"}-${crypto.randomUUID().slice(0, 8)}`;
}

export function AdminCurriculumPage({ type }) {
  const config = types[type];
  const { language } = useApp();
  const t = useCallback((key) => curriculumText(language, key), [language]);
  const [items, setItems] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState(null);
  const [busyId, setBusyId] = useState("");

  const refresh = useCallback(async () => {
    setLoadError("");
    try {
      const [current, parentList] = await Promise.all([
        apiRequest(`/api/admin/content?type=${type}&limit=100`),
        config.parentType ? apiRequest(`/api/admin/content?type=${config.parentType}&limit=100`) : Promise.resolve({ items: [] }),
      ]);
      setItems(current.items || []);
      setParents(parentList.items || []);
    } catch {
      setLoadError(t("loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [config.parentType, t, type]);

  useEffect(() => { void refresh(); }, [refresh]);
  const sorted = useMemo(() => [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug)), [items]);
  const parentById = useMemo(() => new Map(parents.map((parent) => [parent.id, getTranslation(parent, language).title])), [language, parents]);

  const remove = async (item) => {
    if (!window.confirm(t("deleteConfirm"))) return;
    setBusyId(item.id);
    setNotice("");
    try {
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      await refresh();
    } catch {
      setNotice(t("deleteFailed"));
    } finally {
      setBusyId("");
    }
  };

  const publish = async (item) => {
    setBusyId(item.id);
    setNotice("");
    try {
      await apiRequest(`/api/admin/content/${encodeURIComponent(item.id)}`, { method: "PATCH", body: { status: "PUBLISHED" } });
      await refresh();
    } catch {
      setNotice(t("saveFailed"));
    } finally {
      setBusyId("");
    }
  };

  const closeEditor = () => setEditor(null);
  const save = async (form, status) => {
    if (languages.some((code) => !form.translations[code].title.trim())) throw new Error("title");
    if (languages.some((code) => !form.translations[code].summary.trim())) throw new Error("description");
    if (config.parentType && !form.parentId) throw new Error("parent");

    const body = {
      ...(form.item ? { type, slug: form.item.slug } : { type, slug: slugFromTitle(form.translations.en.title) }),
      status,
      parentId: config.parentType ? form.parentId : undefined,
      data: type === "SUBJECT" ? { grade: form.grade } : undefined,
      translations: languages.map((code) => ({
        language: code,
        title: form.translations[code].title.trim(),
        summary: form.translations[code].summary.trim(),
        ...(type === "LESSON" ? { body: { text: form.translations[code].summary.trim() } } : {}),
      })),
    };
    if (form.item) await apiRequest(`/api/admin/content/${encodeURIComponent(form.item.id)}`, { method: "PATCH", body });
    else await apiRequest("/api/admin/content", { method: "POST", body });
    setEditor(null);
    await refresh();
  };

  const title = t(config.key);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-[.14em] text-[#877aa2]">LITTLE ACADEMY · CURRICULUM</p><h1 className="m-0 text-3xl font-bold text-[#302943]">{title}</h1><p className="mb-0 mt-2 max-w-xl text-sm text-[#777184]">{t(`${config.key.slice(0, -1)}Intro`)}</p></div>
        <button type="button" onClick={() => setEditor({})} className="inline-flex items-center gap-2 rounded-xl bg-[#514483] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#41356f]"><Plus size={17} />{t("add")}</button>
      </header>

      {notice && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{notice}</p>}
      {loadError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</p>}

      <section className="overflow-hidden rounded-2xl border border-[#e7e3dc] bg-white">
        <div className="flex items-center justify-between border-b border-[#efede8] px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#f1eee9] text-[#655b4f]">{type === "SUBJECT" ? <BookOpen size={18} /> : <FileText size={18} />}</span><div><h2 className="m-0 text-sm font-bold text-[#332f2a]">{title}</h2><p className="m-0 mt-1 text-xs text-[#89847d]">{sorted.length} {title.toLowerCase()}</p></div></div></div>
        {loading ? <div className="flex items-center gap-2 px-5 py-12 text-sm text-[#777184]"><LoaderCircle size={17} className="animate-spin" />{t("loading")}</div> : sorted.length === 0 ? <p className="m-5 rounded-xl border border-dashed border-[#dedad2] bg-[#faf9f6] px-5 py-10 text-center text-sm text-[#78736b]">{t("empty")}</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse text-start"><thead><tr className="bg-[#faf9f6] text-xs uppercase tracking-wide text-[#817b73]"><th className="px-5 py-3 text-start">{t("name")}</th>{config.parentType && <th className="px-4 py-3 text-start">{t("parent")}</th>}{type === "SUBJECT" && <th className="px-4 py-3 text-start">{t("grade")}</th>}<th className="px-4 py-3 text-start">{t("published")}</th><th className="px-5 py-3 text-end">{t("edit")}</th></tr></thead><tbody>
            {sorted.map((item) => { const translation = getTranslation(item, language); return <tr key={item.id} className="border-t border-[#f0eee9] text-sm text-[#59554f]"><td className="px-5 py-4"><div className="font-semibold text-[#332f2a]">{translation.title}</div><p className="m-0 mt-1 max-w-md truncate text-xs text-[#868178]">{translation.summary}</p></td>{config.parentType && <td className="px-4 py-4">{parentById.get(item.parentId) || "—"}</td>}{type === "SUBJECT" && <td className="px-4 py-4">{item.data?.grade || t("allGrades")}</td>}<td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "PUBLISHED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{item.status === "PUBLISHED" ? t("published") : t("draft")}</span></td><td className="px-5 py-4"><div className="flex justify-end gap-2">{item.status === "PUBLISHED" && <Link to={`/student/${config.studentPath}/${item.slug}`} title={t("viewStudent")} className="grid size-9 place-items-center rounded-lg border border-[#e9e6df] text-[#675e50] hover:bg-[#faf9f6]"><Eye size={15} /></Link>}{item.status !== "PUBLISHED" && <button type="button" disabled={busyId === item.id} onClick={() => void publish(item)} className="rounded-lg bg-[#514483] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyId === item.id ? <LoaderCircle size={14} className="animate-spin" /> : t("publish")}</button>}<button type="button" aria-label={t("edit")} onClick={() => setEditor({ item })} className="grid size-9 place-items-center rounded-lg border border-[#e9e6df] text-[#675e50] hover:bg-[#faf9f6]"><Pencil size={15} /></button><button type="button" disabled={busyId === item.id} aria-label={t("delete")} onClick={() => void remove(item)} className="grid size-9 place-items-center rounded-lg border border-rose-100 text-rose-600 hover:bg-rose-50 disabled:opacity-50">{busyId === item.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}</button></div></td></tr>; })}
          </tbody></table></div>
        )}
      </section>
      {editor && <CurriculumEditor key={editor.item?.id || "new"} type={type} config={config} parents={parents} language={language} item={editor.item} onClose={closeEditor} onSave={save} />}
    </div>
  );
}

function CurriculumEditor({ type, config, parents, language, item, onClose, onSave }) {
  const t = (key) => curriculumText(language, key);
  const [translations, setTranslations] = useState(() => {
    const value = blankTranslations();
    for (const code of languages) {
      const translation = item?.translations?.find((entry) => entry.language.toLowerCase() === code);
      if (translation) value[code] = { title: translation.title || "", summary: translation.summary || translation.body?.text || "" };
    }
    return value;
  });
  const [parentId, setParentId] = useState(item?.parentId || "");
  const [grade, setGrade] = useState(item?.data?.grade || "All grades");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changeTranslation = (code, field, value) => setTranslations((current) => ({ ...current, [code]: { ...current[code], [field]: value } }));
  const save = async (status) => {
    setError("");
    const form = { item, translations, parentId, grade };
    try {
      setSaving(true);
      await onSave(form, status);
    } catch (saveError) {
      setError(saveError?.message === "title" ? t("titleRequired") : saveError?.message === "description" ? t("descriptionRequired") : saveError?.message === "parent" ? t("parentRequired") : t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#171428]/55 p-3 backdrop-blur-sm" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section className="my-4 max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/70 bg-white p-5 shadow-2xl sm:p-7" aria-labelledby="curriculum-editor-title">
        <header className="mb-5 flex items-start justify-between gap-4"><div><p className="m-0 text-xs font-bold uppercase tracking-[.13em] text-[#877aa2]">{t(config.key)}</p><h2 id="curriculum-editor-title" className="mb-0 mt-1 text-2xl font-bold text-[#302943]">{item ? t("edit") : t("add")}</h2></div><button type="button" disabled={saving} onClick={onClose} aria-label={t("cancel")} className="grid size-9 place-items-center rounded-lg text-[#817a8f] hover:bg-[#f4f1f8]"><X size={19} /></button></header>
        <div className="space-y-4">
          {config.parentType && <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("parent")}<select value={parentId} onChange={(event) => setParentId(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal">{[<option key="empty" value="">{t("chooseParent")}</option>, ...parents.map((parent) => <option key={parent.id} value={parent.id}>{getTranslation(parent, language).title}</option>)]}</select></label>}
          {type === "SUBJECT" && <label className="grid gap-1.5 text-xs font-semibold text-[#655d73]">{t("grade")}<select value={grade} onChange={(event) => setGrade(event.target.value)} className="rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm font-normal">{["All grades", ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`)].map((value) => <option key={value} value={value}>{value === "All grades" ? t("allGrades") : value}</option>)}</select></label>}
          {languages.map((code) => <div key={code} className="grid gap-3 rounded-xl border border-[#eeeae4] bg-[#faf9f6] p-3 sm:grid-cols-[75px_1fr]"><b className="pt-2 text-xs text-[#665a82]">{t(languageLabel[code])}</b><div className="grid gap-2"><input value={translations[code].title} onChange={(event) => changeTranslation(code, "title", event.target.value)} placeholder={t("name")} maxLength={180} className="w-full rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm" /><textarea value={translations[code].summary} onChange={(event) => changeTranslation(code, "summary", event.target.value)} placeholder={t("description")} rows={3} maxLength={5000} className="w-full resize-y rounded-lg border border-[#e7e2ee] bg-white px-3 py-2.5 text-sm" /></div></div>)}
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
        <footer className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#f0eee9] pt-4"><button type="button" disabled={saving} onClick={onClose} className="mr-auto rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e]">{t("cancel")}</button><button type="button" disabled={saving} onClick={() => void save("DRAFT")} className="rounded-xl border border-[#e5e0ec] px-4 py-2.5 text-sm font-semibold text-[#61596e]">{saving ? <LoaderCircle size={16} className="animate-spin" /> : t("saveDraft")}</button><button type="button" disabled={saving} onClick={() => void save("PUBLISHED")} className="inline-flex items-center gap-2 rounded-xl bg-[#514483] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}{t("publishNow")}</button></footer>
      </section>
    </div>
  );
}
