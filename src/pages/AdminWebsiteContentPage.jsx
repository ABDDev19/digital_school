import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Check, CircleAlert, ExternalLink, FileText, LoaderCircle, Pencil, Plus, RefreshCw, Save, Search, Trash2, X } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { apiRequest } from "../lib/api.js";
import { websiteContentText } from "../lib/websiteContentCopy.js";

const languages = ["en", "fa", "ps"];
const statusValues = ["DRAFT", "PUBLISHED", "ARCHIVED"];
const languageName = { en: "English", fa: "Dari", ps: "Pashto" };

function emptyTranslation() {
  return { title: "", summary: "", body: "", seoTitle: "", seoDescription: "" };
}

function formFromItem(item) {
  const translations = Object.fromEntries(languages.map((language) => {
    const saved = item?.translations?.find((entry) => entry.language?.toLowerCase() === language);
    return [language, {
      title: saved?.title || "",
      summary: saved?.summary || "",
      body: typeof saved?.body?.text === "string" ? saved.body.text : "",
      seoTitle: saved?.seoTitle || "",
      seoDescription: saved?.seoDescription || "",
    }];
  }));
  return {
    id: item?.id || null,
    slug: item?.slug || "",
    status: statusValues.includes(item?.status) ? item.status : "DRAFT",
    sortOrder: item?.sortOrder || 0,
    translations,
  };
}

function publicPath(slug) {
  if (slug === "home") return "/";
  if (["about", "how-it-works", "subjects", "contact"].includes(slug)) return `/${slug}`;
  return `/page/${slug}`;
}

function StatusTag({ status, t }) {
  return <span className={`website-cms-status ${status.toLowerCase()}`}>{t(status === "UNEDITED" ? "notCustomized" : status.toLowerCase())}</span>;
}

export function AdminWebsiteContentPage() {
  const { language } = useApp();
  const t = (key) => websiteContentText(language, key);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeLanguage, setActiveLanguage] = useState("en");
  const [form, setForm] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/api/admin/content?type=PAGE&limit=100");
      setItems(result.items || []);
    } catch (reason) {
      setError(reason?.message || t("loadError"));
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => { void refresh(); }, [refresh]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const titleText = item.translations?.map((entry) => entry.title).join(" ") || "";
    const matches = `${item.slug} ${titleText}`.toLowerCase().includes(search.trim().toLowerCase());
    return matches && (statusFilter === "ALL" || item.status === statusFilter);
  }), [items, search, statusFilter]);

  const defaultPages = useMemo(() => [
    ["home", "homePage"],
    ["about", "aboutPage"],
    ["how-it-works", "howPage"],
    ["subjects", "subjectsPage"],
    ["contact", "contactPage"],
  ].filter(([slug]) => !items.some((item) => item.slug === slug)).map(([slug, labelKey]) => ({
    id: `site-page-${slug}`,
    slug,
    status: "UNEDITED",
    isDefaultPage: true,
    translations: [{ language: "EN", title: websiteContentText("en", labelKey) }],
  })), [items]);
  const pageList = [...visibleItems, ...defaultPages.filter((item) => {
    const term = search.trim().toLowerCase();
    return (statusFilter === "ALL" || statusFilter === "UNEDITED")
      && `${item.slug} ${item.translations[0].title}`.toLowerCase().includes(term);
  })];

  const updateField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const updateTranslation = (name, value) => setForm((current) => ({
    ...current,
    translations: {
      ...current.translations,
      [activeLanguage]: { ...current.translations[activeLanguage], [name]: value },
    },
  }));

  const beginCreate = () => {
    setError("");
    setNotice("");
    setActiveLanguage("en");
    setForm(formFromItem(null));
  };

  const beginEdit = (item) => {
    setError("");
    setNotice("");
    setActiveLanguage("en");
    setForm(formFromItem(item.isDefaultPage ? { ...item, id: null, status: "DRAFT" } : item));
  };

  const save = async (targetStatus) => {
    if (!form) return;
    setError("");
    const slug = form.slug.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 2) {
      setError(t("slugError"));
      return;
    }
    const preparedTranslations = languages.map((code) => {
      const value = form.translations[code];
      if (!value.title.trim()) return null;
      return {
        language: code,
        title: value.title.trim(),
        summary: value.summary.trim() || null,
        body: { text: value.body.trim() },
        seoTitle: value.seoTitle.trim() || null,
        seoDescription: value.seoDescription.trim() || null,
      };
    }).filter(Boolean);

    if (!preparedTranslations.some((entry) => entry.language === "en")) {
      setError(t("englishTitleRequired"));
      setActiveLanguage("en");
      return;
    }
    if (targetStatus === "PUBLISHED" && languages.some((code) => !preparedTranslations.some((entry) => entry.language === code))) {
      setError(t("publishTranslationsRequired"));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: "PAGE",
        slug,
        status: targetStatus,
        sortOrder: Number(form.sortOrder) || 0,
        translations: preparedTranslations,
      };
      const result = form.id
        ? await apiRequest(`/api/admin/content/${form.id}`, { method: "PATCH", body: payload })
        : await apiRequest("/api/admin/content", { method: "POST", body: payload });
      setForm(formFromItem(result.item));
      setNotice(t("saved"));
      await refresh();
    } catch (reason) {
      setError(reason?.message || t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(t("confirmDelete"))) return;
    setError("");
    try {
      await apiRequest(`/api/admin/content/${item.id}`, { method: "DELETE" });
      if (form?.id === item.id) setForm(null);
      setNotice(t("deleted"));
      await refresh();
    } catch (reason) {
      setError(reason?.message || t("deleteError"));
    }
  };

  return <div className="website-cms-page">
    <header className="website-cms-heading">
      <div>
        <span className="website-cms-eyebrow"><FileText size={15} />{t("workspace")}</span>
        <h1>{t("title")}</h1>
        <p>{t("intro")}</p>
      </div>
      <div className="website-cms-heading-actions">
        <button type="button" className="website-cms-secondary" onClick={() => void refresh()} disabled={loading} aria-label={t("refresh")}><RefreshCw size={16} />{t("refresh")}</button>
        <button type="button" className="website-cms-primary" onClick={beginCreate}><Plus size={17} />{t("newPage")}</button>
      </div>
    </header>

    {error && <div className="website-cms-alert error" role="alert"><CircleAlert size={18} /><span>{error}</span><button type="button" aria-label={t("dismiss")} onClick={() => setError("")}><X size={16} /></button></div>}
    {notice && <div className="website-cms-alert success" role="status"><Check size={18} /><span>{notice}</span><button type="button" aria-label={t("dismiss")} onClick={() => setNotice("")}><X size={16} /></button></div>}

    <div className="website-cms-layout">
      <section className="website-cms-library" aria-label={t("pageList")}>
        <div className="website-cms-list-heading">
          <div><h2>{t("pageList")}</h2><span>{items.length + defaultPages.length} {t("pages")}</span></div>
          <label className="website-cms-filter">
            <span className="sr-only">{t("filterStatus")}</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="ALL">{t("allStatuses")}</option>
              {statusValues.map((value) => <option key={value} value={value}>{t(value.toLowerCase())}</option>)}
              <option value="UNEDITED">{t("notCustomized")}</option>
            </select>
          </label>
        </div>
        <label className="website-cms-search"><Search size={16} /><span className="sr-only">{t("searchPages")}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchPages")} /></label>
        {loading ? <div className="website-cms-empty"><LoaderCircle className="animate-spin" size={22} />{t("loading")}</div> : pageList.length ? <div className="website-cms-page-list">
          {pageList.map((item) => {
            const selectedTranslation = item.translations?.find((entry) => entry.language?.toLowerCase() === language) || item.translations?.[0];
            return <article key={item.id} className={`website-cms-page-row ${form?.slug === item.slug ? "selected" : ""}`}>
              <div className="website-cms-page-icon"><FileText size={18} /></div>
              <button type="button" className="website-cms-page-copy" onClick={() => beginEdit(item)}>
                <strong>{selectedTranslation?.title || item.slug}</strong>
                <span>/{item.slug}</span>
              </button>
              <StatusTag status={item.status} t={t} />
              <div className="website-cms-row-actions">
                {item.status === "PUBLISHED" && <a href={publicPath(item.slug)} target="_blank" rel="noreferrer" aria-label={`${t("viewPage")}: ${selectedTranslation?.title || item.slug}`}><ExternalLink size={15} /></a>}
                <button type="button" onClick={() => beginEdit(item)} aria-label={`${t("edit")}: ${selectedTranslation?.title || item.slug}`}><Pencil size={15} /></button>
              </div>
            </article>;
          })}
        </div> : <div className="website-cms-empty"><FileText size={23} /><span>{t("noFilteredPages")}</span></div>}
      </section>

      <section className="website-cms-editor" aria-label={form ? t("editor") : t("websitePageEditor")}>
        {!form ? <div className="website-cms-editor-empty"><span><FileText size={24} /></span><h2>{t("choosePage")}</h2><p>{t("choosePageHint")}</p><button type="button" className="website-cms-primary" onClick={beginCreate}><Plus size={16} />{t("newPage")}</button></div> : <>
          <div className="website-cms-editor-heading">
            <div><span className="website-cms-eyebrow"><Pencil size={14} />{form.id ? t("editPage") : t("newPage")}</span><h2>{form.id ? form.translations.en.title || form.slug : t("pageDetails")}</h2></div>
            <button type="button" className="website-cms-close" onClick={() => setForm(null)} aria-label={t("closeEditor")}><X size={18} /></button>
          </div>

          <div className="website-cms-meta-grid">
            <label><span>{t("urlSlug")}</span><div className="website-cms-slug-input"><span>/</span><input value={form.slug} onChange={(event) => updateField("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder={t("slugPlaceholder")} /></div></label>
            <label><span>{t("status")}</span><select value={form.status} onChange={(event) => updateField("status", event.target.value)}>{statusValues.map((value) => <option key={value} value={value}>{t(value.toLowerCase())}</option>)}</select></label>
          </div>
          <p className="website-cms-route-hint">{t("routeHint")}</p>

          <div className="website-cms-language-tabs" role="tablist" aria-label={t("pageLanguage")}>
            {languages.map((code) => <button type="button" key={code} role="tab" aria-selected={activeLanguage === code} className={activeLanguage === code ? "active" : ""} onClick={() => setActiveLanguage(code)}>{languageName[code]}{form.translations[code].title ? <Check size={14} /> : null}</button>)}
          </div>

          <div className="website-cms-fields">
            <label><span>{t("pageTitle")}{activeLanguage === "en" ? " *" : ""}</span><input value={form.translations[activeLanguage].title} onChange={(event) => updateTranslation("title", event.target.value)} maxLength={180} placeholder={t("titlePlaceholder")} /></label>
            <label><span>{t("summary")}</span><textarea rows={2} value={form.translations[activeLanguage].summary} onChange={(event) => updateTranslation("summary", event.target.value)} maxLength={5000} placeholder={t("summaryPlaceholder")} /></label>
            <label><span>{t("pageContent")}</span><textarea rows={8} value={form.translations[activeLanguage].body} onChange={(event) => updateTranslation("body", event.target.value)} placeholder={t("contentPlaceholder")} /></label>
            <details className="website-cms-seo"><summary>{t("seoSettings")}</summary><div className="website-cms-fields"><label><span>{t("seoTitle")}</span><input value={form.translations[activeLanguage].seoTitle} onChange={(event) => updateTranslation("seoTitle", event.target.value)} maxLength={180} /></label><label><span>{t("seoDescription")}</span><textarea rows={2} value={form.translations[activeLanguage].seoDescription} onChange={(event) => updateTranslation("seoDescription", event.target.value)} maxLength={320} /></label></div></details>
          </div>

          <footer className="website-cms-editor-actions">
            {form.id && <button type="button" className="website-cms-delete" onClick={() => remove(items.find((item) => item.id === form.id) || form)}><Trash2 size={15} />{t("delete")}</button>}
            <span className="website-cms-action-spacer" />
            {form.status === "PUBLISHED" && <button type="button" className="website-cms-secondary" onClick={() => updateField("status", "ARCHIVED")}><Archive size={15} />{t("archive")}</button>}
            <button type="button" className="website-cms-secondary" onClick={() => void save(form.status)} disabled={saving}>{saving ? <LoaderCircle className="animate-spin" size={15} /> : <Save size={15} />}{form.status === "DRAFT" ? t("saveDraft") : t("saveChanges")}</button>
            {form.status !== "PUBLISHED" && <button type="button" className="website-cms-primary" onClick={() => void save("PUBLISHED")} disabled={saving}><Check size={16} />{t("publish")}</button>}
          </footer>
        </>}
      </section>
    </div>
  </div>;
}
