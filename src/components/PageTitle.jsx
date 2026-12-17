import { useApp } from "../context/AppContext.jsx";
import { localizeCopy } from "../i18nContent.js";

export default function PageTitle({ eyebrow, title, description, actions }) {
  const { language } = useApp();
  return (
    <div className="page-title-row">
      <div>
        <span className="eyebrow">{localizeCopy(language, eyebrow)}</span>
        <h1>{localizeCopy(language, title)}</h1>
        {description && <p>{localizeCopy(language, description)}</p>}
      </div>
      {actions && <div className="page-title-actions">{actions}</div>}
    </div>
  );
}
