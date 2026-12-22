import LocalizedText from "./LocalizedText.jsx";

const options = [
  { code: "FA", native: "دری", label: "Dari / Persian" },
  { code: "PS", native: "پښتو", label: "Pashto" },
];

export default function BookLanguageChoices({ value, onChange }) {
  return (
    <fieldset className="auth-language-choices" aria-required="true">
      <legend><LocalizedText>Choose the language of books you want to read</LocalizedText><span aria-hidden="true"> *</span></legend>
      <p className="book-language-note"><LocalizedText>This sets your book library and does not change the website language.</LocalizedText></p>
      <div className="auth-language-options">
        {options.map((option) => (
          <button
            key={option.code}
            type="button"
            className={`auth-language-option${value === option.code ? " is-selected" : ""}`}
            aria-pressed={value === option.code}
            onClick={() => onChange(option.code)}>
            <span lang={option.code.toLowerCase()}>{option.native}</span>
            <small><LocalizedText>{option.label}</LocalizedText></small>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
