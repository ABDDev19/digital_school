import LocalizedText from "../components/LocalizedText.jsx";
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Download,
  FlaskConical,
  Flame,
  Globe2,
  GraduationCap,
  Heart,
  House,
  Languages,
  Lightbulb,
  LockKeyhole,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  Monitor,
  MoreHorizontal,
  PencilLine,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { demoStudents, games, quizQuestions, subjects } from "../data.js";
import QuizFlow from "../QuizFlow.jsx";


import { useApp } from "../context/AppContext.jsx";
import Button from "../components/Button.jsx";
import Brand from "../components/Brand.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
import PageTitle from "../components/PageTitle.jsx";
import Field from "../components/Field.jsx";
import Toggle from "../components/Toggle.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";
import { apiRequest } from "../lib/api.js";

function PublicPageViewTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    void apiRequest("/api/analytics/page-view", {
      method: "POST",
      body: { path: pathname },
    }).catch(() => {});
  }, [pathname]);
  return null;
}

function PublicHeader() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const items = [
    ["/", t("home")],
    ["/about", t("about")],
    ["/how-it-works", t("how")],
    ["/subjects", t("subjects")],
    ["/contact", t("contact")],
  ];
  return (
    <header className="public-header">
      <div className="container public-header-inner">
        <Brand />
        <button
          className="menu-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation">
          {open ? <X /> : <Menu />}
        </button>
        <nav className={`public-nav ${open ? "is-open" : ""}`}>
          {items.map(([path, label]) => (
            <Link key={path} to={path} onClick={() => setOpen(false)}>
              <LocalizedText>{label}</LocalizedText>
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <LanguagePicker small />
          <Link to="/login" className="header-login">
            <LocalizedText>{t("login")}</LocalizedText>
          </Link>
          <Button to="/register" size="small" icon={ArrowRight}>
            <LocalizedText>{t("start")}</LocalizedText>
          </Button>
        </div>
      </div>
    </header>
  );
}

function PublicFooter() {
  const { t } = useApp();
  return (
    <footer className="public-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Brand />
          <p><LocalizedText>
            A bright little corner of the internet for big ideas and curious
            minds.
          </LocalizedText></p>
          <div className="footer-social">
            <span><LocalizedText>✦</LocalizedText></span>
            <span><LocalizedText>◉</LocalizedText></span>
            <span><LocalizedText>↗</LocalizedText></span>
          </div>
        </div>
        <div>
          <h4><LocalizedText>Explore</LocalizedText></h4>
          <Link to="/about"><LocalizedText>About us</LocalizedText></Link>
          <Link to="/how-it-works"><LocalizedText>How it works</LocalizedText></Link>
          <Link to="/subjects"><LocalizedText>Subjects</LocalizedText></Link>
        </div>
        <div>
          <h4><LocalizedText>For learners</LocalizedText></h4>
          <Link to="/register"><LocalizedText>Create an account</LocalizedText></Link>
          <Link to="/login"><LocalizedText>Student login</LocalizedText></Link>
          <Link to="/student/games"><LocalizedText>Learning games</LocalizedText></Link>
        </div>
        <div>
          <h4><LocalizedText>For schools</LocalizedText></h4>
          <Link to="/contact"><LocalizedText>Contact us</LocalizedText></Link>
          <Link to="/admin/login"><LocalizedText>Admin portal</LocalizedText></Link>
          <Link to="/contact"><LocalizedText>Help center</LocalizedText></Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span><LocalizedText>© 2026 Little Academy. Made for curious minds.</LocalizedText></span>
        <span><LocalizedText>
          Learn. Play. Grow. </LocalizedText><Sparkles size={14} />
        </span>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { pathname } = useLocation();
  const authRoute = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/admin/login",
  ].includes(pathname);
  return <>
    <PublicPageViewTracker />
    {authRoute ? <Outlet /> : <>
      <PublicHeader />
      <main><Outlet /></main>
      <PublicFooter />
    </>}
  </>;
}
