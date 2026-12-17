import LocalizedText from "../components/LocalizedText.jsx";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
import { useApp } from "../context/AppContext.jsx";
import { localizeCopy } from "../i18nContent.js";

export default function AuthLayout({ children }) {
  const { language } = useApp();
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Brand />
      </div>
      <div className="auth-illustration">
        <div className="auth-blob" />
        <span><LocalizedText>✦</LocalizedText></span>
        <span><LocalizedText>📚</LocalizedText></span>
        <span><LocalizedText>✳</LocalizedText></span>
        <p>
          <LocalizedText>{localizeCopy(language, "A little learning")}</LocalizedText>
          <br />
          <LocalizedText>{localizeCopy(language, "goes a long way.")}</LocalizedText>
        </p>
      </div>
      <LocalizedText>{children}</LocalizedText>
      <div className="auth-bottom">
        <Link to="/"><LocalizedText>{localizeCopy(language, "← Back to Digital School")}</LocalizedText></Link>
        <LanguagePicker small />
      </div>
    </div>
  );
}
