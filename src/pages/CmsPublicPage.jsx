import { ArrowLeft, FileText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { usePublicContentItem } from "../lib/usePublicContent.js";
import { websiteContentText } from "../lib/websiteContentCopy.js";
import { useCmsMeta } from "../lib/useCmsMeta.js";
import AcademyLoader from "../components/AcademyLoader.jsx";

export function CmsPublicPage() {
  const { slug = "" } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(slug, language);
  const t = (key) => websiteContentText(language, key);
  const translation = item?.translation;
  useCmsMeta(translation);
  const body = typeof translation?.body?.text === "string" ? translation.body.text : "";

  if (loading) return <main className="public-cms-state"><AcademyLoader label={t("loading")} /></main>;
  if (!item || item.type !== "PAGE") return <main className="public-cms-state"><span><FileText size={22} /></span><h1>{t("pageNotFound")}</h1><Link to="/" className="public-cms-back"><ArrowLeft size={16} />{language === "fa" ? "بازگشت به خانه" : language === "ps" ? "کور ته ستنېدل" : "Back to home"}</Link></main>;

  return <main className="public-cms-page">
    <div className="public-cms-inner">
      <span className="public-cms-kicker"><FileText size={15} />Little Academy</span>
      <h1>{translation?.title || item.slug}</h1>
      {translation?.summary && <p className="public-cms-summary">{translation.summary}</p>}
      {body && <div className="public-cms-body">{body}</div>}
      <Link to="/" className="public-cms-back"><ArrowLeft size={16} />{language === "fa" ? "بازگشت به خانه" : language === "ps" ? "کور ته ستنېدل" : "Back to home"}</Link>
    </div>
  </main>;
}
