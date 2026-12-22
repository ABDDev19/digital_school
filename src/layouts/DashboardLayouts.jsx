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
  PanelLeftClose,
  PanelLeftOpen,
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
import AcademyLoader from "../components/AcademyLoader.jsx";


import { useApp } from "../context/AppContext.jsx";
import Button from "../components/Button.jsx";
import Brand from "../components/Brand.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
import PageTitle from "../components/PageTitle.jsx";
import Field from "../components/Field.jsx";
import Toggle from "../components/Toggle.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";

export function RoleGate({ role }) {
  const { user, authReady, language } = useApp();
  if (!authReady) return <AcademyLoader label={language === "fa" ? "حساب شما بارگذاری می‌شود…" : language === "ps" ? "ستاسو حساب پورته کېږي…" : "Loading your account…"} />;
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
  { label: "settings", to: "/student/settings", icon: Settings },
];

export function StudentLayout() {
  const { signOut, t, toast } = useApp();
  const location = useLocation();

  return (
    <div className="app-shell student-shell student-topnav-shell">
      <header className="student-topnav">
        <div className="student-topnav-inner">
          <div className="student-topnav-brand">
            <Brand compact />
          </div>
          <nav className="student-topnav-links" aria-label="Student navigation">
            {studentNav.map(({ label, to, icon: Icon }) => {
              const active =
                location.pathname === to ||
                (to !== "/student/dashboard" &&
                  location.pathname.startsWith(`${to}/`));

              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={active ? "page" : undefined}
                  className={`student-topnav-link ${active ? "active" : ""}`}>
                  <Icon size={17} strokeWidth={2.1} />
                  <span><LocalizedText>{t(label)}</LocalizedText></span>
                </Link>
              );
            })}
          </nav>
          <button
            type="button"
            className="student-topnav-logout"
            onClick={() => {
              signOut();
              window.location.assign("/login");
            }}>
            <LogIn size={16} />
            <LocalizedText>{t("logout")}</LocalizedText>
          </button>
        </div>
      </header>
      <div className="app-main">
        <main className="student-content">
          <Outlet />
        </main>
      </div>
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
  ["website pages", "/admin/pages", Globe2],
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
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("la-admin-sidebar-collapsed") === "true");
  const toggleCollapsed = () => setCollapsed((value) => {
    const next = !value;
    localStorage.setItem("la-admin-sidebar-collapsed", String(next));
    return next;
  });
  return (
    <div className={`app-shell admin-shell admin-drive-shell ${collapsed ? "is-collapsed" : ""}`}>
      <aside
        className={`app-sidebar admin-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <button type="button" onClick={toggleCollapsed} className="sidebar-collapse" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <button onClick={() => setOpen(false)} className="sidebar-close">
            <X />
          </button>
        </div>
        <div className="sidebar-caption"><LocalizedText>Little Academy workspace</LocalizedText></div>
        <nav className="side-nav">
          {adminNav.map(([label, to, Icon]) => (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              title={label === "website pages" ? "Website pages" : label.charAt(0).toUpperCase() + label.slice(1)}
              aria-label={label === "website pages" ? "Website pages" : label.charAt(0).toUpperCase() + label.slice(1)}
              aria-current={location.pathname === to || location.pathname.startsWith(`${to}/`) ? "page" : undefined}
              className={location.pathname === to || location.pathname.startsWith(`${to}/`) ? "active" : ""}>
              <Icon size={18} />
              <span><LocalizedText>{label === "website pages" ? "Website pages" : label.charAt(0).toUpperCase() + label.slice(1)}</LocalizedText></span>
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
            type="button"
            className="side-signout"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => {
              signOut();
              window.location.href = "/admin/login";
            }}>
            <LogIn size={17} /><span><LocalizedText>Sign out</LocalizedText></span>
          </button>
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
          <div className="admin-drive-brand"><Brand compact /></div>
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
