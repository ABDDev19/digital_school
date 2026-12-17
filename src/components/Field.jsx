import { useApp } from "../context/AppContext.jsx";
import { localizeCopy } from "../i18nContent.js";

export default function Field({
  label,
  type = "text",
  name,
  placeholder,
  required = false,
  autoComplete,
  ...inputProps
}) {
  const { language } = useApp();
  return (
    <label className="field-label">
      {localizeCopy(language, label)}
      <input
        type={type}
        name={name}
        placeholder={localizeCopy(language, placeholder)}
        required={required}
        autoComplete={autoComplete}
        {...inputProps}
      />
    </label>
  );
}
