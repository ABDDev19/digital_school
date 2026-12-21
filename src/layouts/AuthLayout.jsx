import LocalizedText from "../components/LocalizedText.jsx";
import { Link } from "react-router-dom";
import { BookOpenCheck, Sparkles } from "lucide-react";
import Brand from "../components/Brand.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
export default function AuthLayout({children,isAdmin=false}) {
  return <main className="auth-page auth-redesign"><div className="auth-layout-card">
    <aside className="auth-story-panel"><Brand /><div className="auth-story-copy">
      <span className="auth-story-kicker"><LocalizedText>LEARN AT YOUR OWN PACE</LocalizedText></span>
      <h2><LocalizedText>{isAdmin?"A welcoming space to guide learning.":"A little progress can take you a long way."}</LocalizedText></h2>
      <p><LocalizedText>{isAdmin?"Bring your lessons, books, and learning games together in one calm school workspace.":"Explore lessons, books, and games in the language that feels most like home."}</LocalizedText></p>
    </div><div className="auth-learning-art" aria-hidden="true">
      <div className="auth-art-orbit"/><div className="auth-art-spark auth-art-spark-one"><Sparkles size={22}/></div>
      <div className="auth-art-book"><BookOpenCheck size={58}/></div>
      <div className="auth-art-note auth-art-note-one"><span>01</span><b><LocalizedText>Read</LocalizedText></b></div>
      <div className="auth-art-note auth-art-note-two"><span>02</span><b><LocalizedText>Discover</LocalizedText></b></div>
      <div className="auth-art-spark auth-art-spark-two">✦</div>
    </div><div className="auth-story-footer"><i/><LocalizedText>Made for curious minds in Dari, Pashto, and English.</LocalizedText></div></aside>
    <section className="auth-form-panel"><div className="auth-form-top"><span><LocalizedText>YOUR LEARNING SPACE</LocalizedText></span><LanguagePicker small/></div>
      <div className="auth-form-inner">{children}</div><div className="auth-form-footer"><Link to="/"><LocalizedText>← Back to Little Academy</LocalizedText></Link><span><LocalizedText>One step at a time.</LocalizedText></span></div>
    </section>
  </div></main>;
}