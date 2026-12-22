import { useState } from "react";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";

const languageOptions = [
  { code: "en", name: "English", native: "English", direction: "LTR" },
  { code: "fa", name: "Dari / Persian", native: "دری", direction: "RTL" },
  { code: "ps", name: "Pashto", native: "پښتو", direction: "RTL" },
];

export default function LanguagePicker({ small = false, value, onChange }) {
  const app = useApp();
  const language = value ?? app.language;
  const setLanguage = onChange ?? app.setLanguage;
  const { t } = app;
  const [open, setOpen] = useState(false);
  const current =
    languageOptions.find((option) => option.code === language) ||
    languageOptions[0];

  return (
    <div className={`language-menu ${small ? "language-menu-small" : ""}`}>
      <button
        type="button"
        className="language-trigger inline-flex items-center gap-2 rounded-full px-3 py-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6654a6]"
        aria-label={t("language")}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}>
        <Globe2 size={16} />
        <span className="language-current">
          <b>{current.code.toUpperCase()}</b>
          <small lang={current.code}>{current.native}</small>
        </span>
        <ChevronDown
          size={14}
          className={open ? "language-chevron is-open" : "language-chevron"}
        />
      </button>
      {open && (
        <div
          className="language-options"
          role="menu"
          aria-label={t("chooseLanguage")}>
          <span className="language-menu-heading">{t("chooseLanguage")}</span>
          {languageOptions.map((option) => (
            <button
              key={option.code}
              type="button"
              className={`language-option flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start transition ${language === option.code ? "is-selected" : ""}`}
              role="menuitemradio"
              aria-checked={language === option.code}
              onClick={() => {
                setLanguage(option.code);
                setOpen(false);
              }}>
              <span className="language-option-copy">
                <b lang={option.code}>{option.native}</b>
                <small>{option.name}</small>
              </span>
              <span className="language-direction">{option.direction}</span>
              {language === option.code && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
