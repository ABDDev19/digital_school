import LocalizedText from "./LocalizedText.jsx";

const options = [
  { code: "en", native: "English", label: "English" },
  { code: "fa", native: "دری", label: "Dari / Persian" },
  { code: "ps", native: "پښتو", label: "Pashto" },
];

export default function AuthLanguageChoices({ value, onChange }) {
  return (
    <fieldset className="auth-language-choices">
      <legend><LocalizedText>Choose your learning language</LocalizedText></legend>
      <div className="auth-language-options">
        {options.map((option) => (
          <button
            key={option.code}
            type="button"
            className={`auth-language-option${value === option.code ? " is-selected" : ""}`}
            aria-pressed={value === option.code}
            onClick={() => onChange(option.code)}>
            <span lang={option.code}>{option.native}</span>
            <small><LocalizedText>{option.label}</LocalizedText></small>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
