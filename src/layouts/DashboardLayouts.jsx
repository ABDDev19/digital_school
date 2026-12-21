import LocalizedText from "../components/LocalizedText.jsx";
import { useMemo, useState } from "react";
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

export function RoleGate({ role }) {
  const { user, authReady } = useApp();
  if (!authReady) return <div className="grid min-h-screen place-items-center text-sm text-[#766b86]" role="status">Loading your account…</div>;
  if (!user)
    return (
      <Navigate to={role === "admin" ? "/admin/login" : "/login"} replace />
    );
  if (user.role !== role)
    return (
      <Navigate
        to={role === "admin" ? (user.role === "student" ? "/student/dashboard" : "/admin/login") : (user.role === "admin" ? "/admin/dashboard" : "/student/dashboard")}
        replace
      />
    );
  return <Outlet />;
}

const studentNav = [
  { label: "dashboard", to: "/student/dashboard", icon: House },
  { label: "learning", to: "/student/learning", icon: BookOpen },
  { label: "books", to: "/student/books", icon: BookMarked },
  { label: "subjects", to: "/student/subjects", icon: BookMarked },
  { label: "games", to: "/student/games", icon: Brain },
  { label: "quizzes", to: "/student/quizzes", icon: CheckCircle2 },
  { label: "progress", to: "/student/progress", icon: BarChart3 },
  { label: "achievements", to: "/student/achievements", icon: Trophy },
  { label: "notifications", to: "/student/notifications", icon: Bell },
];

export function StudentLayout() {
  const { user, signOut, t, toast } = useApp();
  const location = useLocation();
  const isBookLibrary = location.pathname.startsWith("/student/books");
  const [open, setOpen] = useState(false);
  return (
    <div className={"app-shell student-shell " + (isBookLibrary ? "book-library-view" : "")}>
      <aside className={`app-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Brand compact />
          <button onClick={() => setOpen(false)} className="sidebar-close">
            <X />
          </button>
        </div>
        <div className="sidebar-caption"><LocalizedText>YOUR LEARNING SPACE</LocalizedText></div>
        <nav className="side-nav">
          {studentNav.map(({ label, to, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={
                location.pathname === to ||
                (to !== "/student/dashboard" &&
                  location.pathname.startsWith(`${to}/`))
                  ? "active"
                  : ""
              }>
              <Icon size={18} />
              <span><LocalizedText>{t(label)}</LocalizedText></span>
              {label === "notifications" && <i className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-help">
            <div><LocalizedText>Need a little help?</LocalizedText></div>
            <small><LocalizedText>We're here for you.</LocalizedText></small>
            <Link to="/contact"><LocalizedText>
              Ask a question </LocalizedText><ArrowRight size={13} />
            </Link>
          </div>
          <button
            className="side-signout"
            onClick={() => {
              signOut();
              location.pathname = "/login";
              window.location.href = "/login";
            }}>
            <LogIn size={17} />
            <LocalizedText>{t("logout")}</LocalizedText>
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen(true)}
            aria-label="Open menu">
            <Menu />
          </button>
          <div className="topbar-greeting">
            <span><LocalizedText>YOUR HAPPY PLACE TO LEARN</LocalizedText></span>
            <b><LocalizedText>
              Small steps make big things happen </LocalizedText><Sparkles size={15} />
            </b>
          </div>
          <div className="topbar-actions">
            <LanguagePicker small />
            <Link
              to="/student/notifications"
              className="icon-button"
              aria-label="Notifications">
              <Bell size={19} />
              <i />
            </Link>
            <Link to="/student/profile" className="user-chip">
              <span className="user-avatar">
                <LocalizedText>{(user?.name || "M").slice(0, 1)}</LocalizedText>
              </span>
              <span>
                <b><LocalizedText>{user?.name || "Mina Rahimi"}</LocalizedText></b>
                <small><LocalizedText>{user?.grade || "Grade 5"}</LocalizedText><LocalizedText> learner</LocalizedText></small>
              </span>
              <ChevronDown size={14} />
            </Link>
          </div>
        </header>
        <main className="student-content">
          <Outlet />
        </main>
      </div>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          <LocalizedText>{toast}</LocalizedText>
        </div>
      )}
    </div>
  );
}

const adminNav = [
  ["dashboard", "/admin/dashboard", House],
  ["students", "/admin/students", Users],
  ["grades", "/admin/grades", GraduationCap],
  ["subjects", "/admin/subjects", BookOpen],
  ["books", "/admin/books", BookMarked],
  ["chapters", "/admin/chapters", BookMarked],
  ["lessons", "/admin/lessons", Monitor],
  ["quizzes", "/admin/quizzes", CheckCircle2],
  ["games", "/admin/games", Brain],
  ["media", "/admin/media", Download],
  ["reports", "/admin/reports", BarChart3],
  ["settings", "/admin/settings", Settings],
];

export function AdminLayout() {
  const { user, signOut } = useApp();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell admin-shell">
      <aside
        className={`app-sidebar admin-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Brand compact />
          <button onClick={() => setOpen(false)} className="sidebar-close">
            <X />
          </button>
        </div>
        <div className="sidebar-caption"><LocalizedText>SCHOOL WORKSPACE</LocalizedText></div>
        <nav className="side-nav">
          {adminNav.map(([label, to, Icon]) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={location.pathname === to ? "active" : ""}>
              <Icon size={18} />
              <span><LocalizedText>{label.charAt(0).toUpperCase() + label.slice(1)}</LocalizedText></span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="admin-school-card">
            <span><LocalizedText>DS</LocalizedText></span>
            <div>
              <b><LocalizedText>Little Academy</LocalizedText></b>
              <small><LocalizedText>Demo workspace</LocalizedText></small>
            </div>
            <ChevronDown size={14} />
          </div>
          <button
            className="side-signout"
            onClick={() => {
              signOut();
              window.location.href = "/admin/login";
            }}>
            <LogIn size={17} /><LocalizedText> Sign out
          </LocalizedText></button>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar admin-topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen(true)}
            aria-label="Open menu">
            <Menu />
          </button>
          <div className="admin-search">
            <Search size={17} />
            <input
              placeholder="Search anything..."
              aria-label="Search anything"
            />
            <kbd><LocalizedText>⌘ K</LocalizedText></kbd>
          </div>
          <div className="topbar-actions">
            <LanguagePicker small />
            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
              <i />
            </button>
            <span className="admin-user">
              <span className="user-avatar admin-avatar">
                <LocalizedText>{(user?.name || "A").slice(0, 1)}</LocalizedText>
              </span>
              <b><LocalizedText>{user?.name || "School Admin"}</LocalizedText></b>
              <ChevronDown size={14} />
            </span>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
      {open && (
        <button
          className="sidebar-scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
