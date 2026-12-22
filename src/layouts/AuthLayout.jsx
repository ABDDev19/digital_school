import LocalizedText from "../components/LocalizedText.jsx";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
import AuthArtwork from "../components/AuthArtwork.jsx";
export default function AuthLayout({
  children,
  isAdmin = false,
  showLanguagePicker = true,
}) {
  return (
    <main className="auth-page auth-redesign">
      <div className="auth-layout-card">
        <aside className="auth-story-panel">
          <Brand />
          <div className="auth-story-copy">
            <span className="auth-story-kicker">
              <LocalizedText>LEARN AT YOUR OWN PACE</LocalizedText>
            </span>
            <h2>
              <LocalizedText>
                {isAdmin
                  ? "A welcoming space to guide learning."
                  : "A little progress can take you a long way."}
              </LocalizedText>
            </h2>
            <p>
              <LocalizedText>
                {isAdmin
                  ? "Bring your lessons, books, and learning games together in one calm school workspace."
                  : "Explore lessons, books, and games in the language that feels most like home."}
              </LocalizedText>
            </p>
          </div>
          <AuthArtwork />
          <div className="auth-story-footer">
            <i />
            <LocalizedText>
              Made for curious minds in Dari, Pashto, and English.
            </LocalizedText>
          </div>
        </aside>
        <section className="auth-form-panel">
          <div className="auth-form-top">
            <span>
              <LocalizedText>YOUR LEARNING SPACE</LocalizedText>
            </span>
            {showLanguagePicker && <LanguagePicker small />}
          </div>
          <div className="auth-form-inner">{children}</div>
          <div className="auth-form-footer">
            <Link to="/">
              <LocalizedText>← Back to Little Academy</LocalizedText>
            </Link>
            <span>
              <LocalizedText>One step at a time.</LocalizedText>
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
