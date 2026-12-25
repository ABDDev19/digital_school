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
  CalendarDays,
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
  CircleAlert,
  Clock3,
  Compass,
  Download,
  Eye,
  FlaskConical,
  Flame,
  FileText,
  Globe2,
  GraduationCap,
  Heart,
  House,
  Languages,
  Lightbulb,
  LockKeyhole,
  LoaderCircle,
  LogIn,
  MapPin,
  Menu,
  MessageCircle,
  Monitor,
  MoreHorizontal,
  RefreshCw,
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
  UserPlus,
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
import AcademyLoader from "../components/AcademyLoader.jsx";

export function AdminDashboard() {
  const { user, language } = useApp();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await apiRequest("/api/admin/dashboard"));
    } catch (reason) {
      setError(reason?.message || "The dashboard could not be loaded.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void refresh(); }, []);
  const number = (value) => new Intl.NumberFormat(language === "fa" ? "fa-AF" : language === "ps" ? "ps-AF" : "en-US").format(value || 0);

  if (loading && !dashboard) return <div className="admin-live-loading"><AcademyLoader label={language === "fa" ? "داشبورد در حال بارشدن است…" : language === "ps" ? "ډشبورډ پورته کېږي…" : "Loading your live dashboard…"} /></div>;
  if (error && !dashboard) return <section className="admin-live-error"><CircleAlert size={24} /><h1><LocalizedText>Dashboard data is unavailable</LocalizedText></h1><p>{error}</p><button type="button" onClick={() => void refresh()}><RefreshCw size={16} /><LocalizedText>Try again</LocalizedText></button></section>;

  const cards = [
    { icon: Eye, title: "Website views", value: dashboard.views.last30Days, note: "Page visits in the last 30 days", tone: "teal" },
    { icon: Users, title: "Students", value: dashboard.students, note: "Active student accounts", tone: "mint" },
    { icon: UserPlus, title: "New students", value: dashboard.newStudents, note: "Accounts created in the last 30 days", tone: "gold" },
    { icon: Brain, title: "Published games", value: dashboard.games, note: "Games available to students", tone: "coral" },
  ];
  const dailyViews = dashboard.views.daily || [];
  const peak = Math.max(1, ...dailyViews.map((entry) => entry.views));
  const dateLabel = (value) => new Intl.DateTimeFormat(language === "fa" ? "fa-AF" : language === "ps" ? "ps-AF" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));

  return <div className="admin-live-dashboard">
    <header className="admin-live-heading">
      <div><span className="admin-live-kicker"><BarChart3 size={15} /><LocalizedText>LIVE SCHOOL OVERVIEW</LocalizedText></span><h1><LocalizedText>Welcome back,</LocalizedText> {user?.name || "Administrator"}</h1><p><LocalizedText>Current activity from your website and student accounts.</LocalizedText></p></div>
      <div className="admin-live-heading-actions"><button type="button" className="admin-live-refresh" onClick={() => void refresh()} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /><LocalizedText>Refresh</LocalizedText></button><Button to="/admin/lessons" icon={Plus}><LocalizedText>Create lesson</LocalizedText></Button></div>
    </header>
    {error && <div className="admin-live-inline-error"><CircleAlert size={16} />{error}</div>}
    <section className="admin-live-cards" aria-label="Live statistics">
      {cards.map(({ icon: Icon, title, value, note, tone }) => <article key={title} className="admin-live-card">
        <div className="admin-live-card-top"><span className={`admin-live-card-icon ${tone}`}><Icon size={19} /></span><span className="admin-live-indicator"><i /><LocalizedText>Live</LocalizedText></span></div>
        <small><LocalizedText>{title}</LocalizedText></small>
        <strong>{number(value)}</strong>
        <p><LocalizedText>{note}</LocalizedText></p>
      </article>)}
    </section>
    <div className="admin-live-grid">
      <section className="admin-live-panel admin-live-traffic">
        <header><div><span className="admin-live-kicker"><CalendarDays size={14} /><LocalizedText>LAST 30 DAYS</LocalizedText></span><h2><LocalizedText>Website page views</LocalizedText></h2><p>{number(dashboard.views.last30Days)} <LocalizedText>views recorded in this period</LocalizedText></p></div><span className="admin-live-total"><Eye size={17} />{number(dashboard.views.allTime)} <LocalizedText>all time</LocalizedText></span></header>
        {dashboard.views.allTime === 0 ? <div className="admin-live-empty"><Eye size={22} /><p><LocalizedText>Website views will appear here as visitors browse public pages.</LocalizedText></p></div> : <div className="admin-live-chart" role="img" aria-label={language === "fa" ? "بازدید روزانهٔ وب‌سایت در ۳۰ روز گذشته" : language === "ps" ? "په تېرو ۳۰ ورځو کې د وېبپاڼې ورځني لیدنې" : "Daily website page views for the last 30 days"}>
          {dailyViews.map((entry, index) => <div key={entry.date} className="admin-live-bar-wrap" title={`${dateLabel(entry.date)}: ${number(entry.views)}`}><i className={entry.views ? "has-views" : ""} style={{ height: `${Math.max(entry.views ? 9 : 3, Math.round((entry.views / peak) * 100))}%` }} /><small>{index % 5 === 0 || index === dailyViews.length - 1 ? dateLabel(entry.date) : ""}</small></div>)}
        </div>}
        <div className="admin-live-today"><span><i /><LocalizedText>Today</LocalizedText></span><strong>{number(dashboard.views.today)} <LocalizedText>views</LocalizedText></strong></div>
      </section>
      <section className="admin-live-panel admin-live-students">
        <header><div><span className="admin-live-kicker"><UserPlus size={14} /><LocalizedText>RECENT SIGN-UPS</LocalizedText></span><h2><LocalizedText>New students</LocalizedText></h2><p><LocalizedText>Most recent student accounts created.</LocalizedText></p></div><Link to="/admin/students" className="admin-live-view-link"><LocalizedText>Students</LocalizedText><ArrowRight size={15} /></Link></header>
        {dashboard.recentStudents.length ? <div className="admin-live-student-list">{dashboard.recentStudents.map((student) => <article key={student.id}><span className="admin-live-student-avatar">{student.name.trim().slice(0, 1).toUpperCase()}</span><div><strong>{student.name}</strong><small>{student.grade || (language === "fa" ? "صنف تعیین نشده" : language === "ps" ? "ټولګی نه دی ټاکل شوی" : "No grade assigned")}</small></div><time dateTime={student.createdAt}>{dateLabel(student.createdAt.slice(0, 10))}</time></article>)}</div> : <div className="admin-live-empty"><Users size={22} /><p><LocalizedText>No student accounts have registered yet.</LocalizedText></p></div>}
      </section>
    </div>
    <section className="admin-live-summary" aria-label="Published content">
      <div><BookOpen size={17} /><span><LocalizedText>Subjects</LocalizedText></span><strong>{number(dashboard.subjects)}</strong></div>
      <div><BookMarked size={17} /><span><LocalizedText>Lessons</LocalizedText></span><strong>{number(dashboard.lessons)}</strong></div>
      <div><Globe2 size={17} /><span><LocalizedText>Website pages</LocalizedText></span><strong>{number(dashboard.pages)}</strong></div>
      <div><FileText size={17} /><span><LocalizedText>Draft content</LocalizedText></span><strong>{number(dashboard.drafts)}</strong></div>
    </section>
  </div>;
}

function ActivityIcon() {
  return <BarChart3 size={19} />;
}

const sectionMeta = {
  students: [
    "Student management",
    "Your learners, all in one place.",
    "Search, filter, and review sample student profiles.",
  ],
  grades: [
    "Grade management",
    "Shape each learning journey.",
    "Manage the grade levels available in your school.",
  ],
  subjects: [
    "Subject management",
    "Build a world of discovery.",
    "Organize the subjects that bring your curriculum to life.",
  ],
  chapters: [
    "Chapter management",
    "Give every subject a clear path.",
    "Group lessons into chapters that make learning easy to follow.",
  ],
  lessons: [
    "Lesson management",
    "Make every lesson count.",
    "Create and organize short, meaningful learning experiences.",
  ],
  quizzes: [
    "Quiz management",
    "Check learning with confidence.",
    "Build friendly quizzes that help students see what they know.",
  ],
  games: [
    "Game management",
    "Make room for a little play.",
    "Manage educational games and learning challenges.",
  ],
};

const sectionSeeds = {
  grades: Array.from({ length: 12 }, (_, index) => ({
    title: `Grade ${index + 1}`,
    description: `Learning journey for grade ${index + 1}`,
    status: "Published",
    category: "General",
  })),
  subjects: subjects.map(({ name, detail, grade }) => ({
    title: name,
    description: detail,
    status: "Published",
    grade,
    category: "Subject",
  })),
  students: demoStudents.map((student) => ({
    title: student.name,
    description: student.email,
    status: student.status,
    grade: student.grade,
    category: `${student.progress} complete`,
  })),
  chapters: [
    {
      title: "Fractions around us",
      description: "Grade 5 · Mathematics",
      status: "Published",
      grade: "Grade 5",
      category: "Mathematics",
    },
    {
      title: "Living things",
      description: "Grade 6 · Science",
      status: "Published",
      grade: "Grade 6",
      category: "Science",
    },
    {
      title: "Our planet",
      description: "Grade 7 · Geography",
      status: "Published",
      grade: "Grade 7",
      category: "Geography",
    },
  ],
  lessons: [
    {
      title: "Understanding Fractions",
      description: "Equal parts and everyday examples",
      status: "Published",
      grade: "Grade 5",
      category: "Mathematics",
    },
    {
      title: "Characteristics of Living Organisms",
      description: "What makes something alive?",
      status: "Published",
      grade: "Grade 6",
      category: "Science",
    },
    {
      title: "Continents and Oceans",
      description: "Explore our amazing planet",
      status: "Draft",
      grade: "Grade 7",
      category: "Geography",
    },
  ],
  quizzes: [
    {
      title: "Understanding Fractions",
      description: "4 sample questions",
      status: "Published",
      grade: "Grade 5",
      category: "Mathematics",
    },
    {
      title: "Living Things",
      description: "1 sample question",
      status: "Draft",
      grade: "Grade 6",
      category: "Science",
    },
  ],
  games: games
    .slice(0, 5)
    .map((game) => ({
      title: game.name,
      description: game.detail,
      status: "Published",
      grade: game.grade,
      category: game.category,
      externalUrl: "",
    })),
};

export function AdminSectionPage({ section }) {
  const { user, confirmAction } = useApp();
  const [records, setRecords] = useState(sectionSeeds[section] || []);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All status");
  const [modal, setModal] = useState(null);
  const meta = sectionMeta[section] || [
    "Workspace management",
    "Keep your learning space organized.",
    "Manage the sample content in your workspace.",
  ];
  useEffect(() => {
    setRecords(sectionSeeds[section] || []);
    setSearch("");
    setFilter("All status");
  }, [section]);
  const filtered = records.filter(
    (row) =>
      `${row.title} ${row.description} ${row.grade} ${row.category}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All status" || row.status === filter),
  );
  const save = (record) => {
    if (modal?.mode === "edit")
      setRecords((value) =>
        value.map((item, index) => (index === modal.index ? record : item)),
      );
    else setRecords((value) => [...value, record]);
    setModal(null);
  };
  const remove = async (index) => {
    if (
      await confirmAction(`Remove “${filtered[index]?.title}” from this demo list?`, { tone: "danger" })
    )
      setRecords((value) => value.filter((row) => row !== filtered[index]));
  };
  if (section === "reports") return <AdminReports />;
  if (section === "settings") return <AdminSettings user={user} />;
  if (section === "media") return <AdminMedia />;
  if (section === "quizzes") return <AdminQuizManager />;
  return (
    <>
      <PageTitle
        eyebrow={meta[0].toUpperCase()}
        title={meta[1]}
        description={meta[2]}
        actions={
          <Button onClick={() => setModal({ mode: "create" })} icon={Plus}><LocalizedText>
            Add</LocalizedText><LocalizedText>{" "}</LocalizedText>
            <LocalizedText>{section === "students"
              ? "student"
              : section === "grades"
                ? "grade"
                : section.slice(0, -1)}</LocalizedText>
          </Button>
        }
      />
      <div className="admin-content-note">
        <Sparkles size={15} /><LocalizedText> Changes here are kept in page state for this
        frontend demo only.
      </LocalizedText></div>
      <div className="admin-table-card">
        <div className="table-toolbar">
          <label className="admin-table-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${section}...`}
            />
          </label>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}>
            <option><LocalizedText>All status</LocalizedText></option>
            <option><LocalizedText>Published</LocalizedText></option>
            <option><LocalizedText>Draft</LocalizedText></option>
            <option><LocalizedText>Active</LocalizedText></option>
            <option><LocalizedText>Needs support</LocalizedText></option>
          </select>
          <span className="table-count">
            <LocalizedText>{filtered.length}</LocalizedText> <LocalizedText>{section}</LocalizedText>
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th><LocalizedText>{section === "students" ? "STUDENT" : "TITLE"}</LocalizedText></th>
                <th><LocalizedText>{section === "students" ? "GRADE" : "DETAILS"}</LocalizedText></th>
                <th><LocalizedText>{section === "students" ? "PROGRESS" : "CATEGORY"}</LocalizedText></th>
                <th><LocalizedText>STATUS</LocalizedText></th>
                <th><LocalizedText>ACTIONS</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, index) => (
                <tr key={`${row.title}-${index}`}>
                  <td>
                    <div className="table-primary">
                      {section === "students" && (
                        <span className="table-avatar">
                          <LocalizedText>{row.title.slice(0, 1)}</LocalizedText>
                        </span>
                      )}
                      <span>
                        <b><LocalizedText>{row.title}</LocalizedText></b>
                        <small><LocalizedText>{row.description}</LocalizedText></small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <LocalizedText>{section === "students"
                      ? row.grade
                      : row.grade || row.description}</LocalizedText>
                  </td>
                  <td>
                    {section === "students" ? (
                      <div className="table-progress">
                        <i
                          style={{ width: row.category.split("%")[0] + "%" }}
                        />
                      </div>
                    ) : (
                      row.category || "—"
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-pill ${row.status.toLowerCase().replace(" ", "-")}`}>
                      <LocalizedText>{row.status}</LocalizedText>
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        title="View details"
                        onClick={() => setModal({ mode: "view", record: row })}>
                        <Search size={15} />
                      </button>
                      <button
                        title="Edit"
                        onClick={() =>
                          setModal({
                            mode: "edit",
                            index: records.indexOf(row),
                            record: row,
                          })
                        }>
                        <Settings size={15} />
                      </button>
                      <button title="Delete" onClick={() => remove(index)}>
                        <X size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="table-empty">
              <Search />
              <b><LocalizedText>No matches yet</LocalizedText></b>
              <span><LocalizedText>
                Try another search or add a new </LocalizedText><LocalizedText>{section.slice(0, -1)}</LocalizedText><LocalizedText>.
              </LocalizedText></span>
            </div>
          )}
        </div>
        <div className="table-footer">
          <span><LocalizedText>
            Showing </LocalizedText><LocalizedText>{filtered.length}</LocalizedText><LocalizedText> of </LocalizedText><LocalizedText>{records.length}</LocalizedText><LocalizedText> sample records
          </LocalizedText></span>
          <div>
            <button disabled><LocalizedText>Previous</LocalizedText></button>
            <button disabled><LocalizedText>Next</LocalizedText></button>
          </div>
        </div>
      </div>
      {modal && (
        <AdminRecordModal
          section={section}
          modal={modal}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </>
  );
}

function AdminRecordModal({ section, modal, onClose, onSave }) {
  const readOnly = modal.mode === "view";
  const record = modal.record || {
    title: "",
    description: "",
    status: "Draft",
    grade: "Grade 5",
    category: "",
    externalUrl: "",
  };
  const [values, setValues] = useState(record);
  const set = (key) => (event) =>
    setValues((value) => ({ ...value, [key]: event.target.value }));
  const label =
    {
      quizzes: "quiz",
      students: "student",
      grades: "grade",
      subjects: "subject",
      chapters: "chapter",
      lessons: "lesson",
      games: "game",
    }[section] || section;
  const submit = (event) => {
    event.preventDefault();
    onSave(values);
  };
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => event.target === event.currentTarget && onClose()}>
      <form className="admin-modal" onSubmit={submit}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">
              <LocalizedText>{modal.mode.toUpperCase()}</LocalizedText><LocalizedText> · </LocalizedText><LocalizedText>{label.toUpperCase()}</LocalizedText>
            </span>
            <h2>
              <LocalizedText>{modal.mode === "create"
                ? `Add ${label}`
                : modal.mode === "edit"
                  ? `Edit ${label}`
                  : `${label} details`}</LocalizedText>
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <X />
          </button>
        </div>
        {readOnly ? (
          <div className="record-view">
            <b><LocalizedText>{values.title}</LocalizedText></b>
            <p><LocalizedText>{values.description || "No description provided."}</LocalizedText></p>
            <div>
              <span><LocalizedText>Grade</LocalizedText></span>
              <b><LocalizedText>{values.grade || "—"}</LocalizedText></b>
            </div>
            <div>
              <span><LocalizedText>Category</LocalizedText></span>
              <b><LocalizedText>{values.category || "—"}</LocalizedText></b>
            </div>
            <div>
              <span><LocalizedText>Status</LocalizedText></span>
              <b><LocalizedText>{values.status}</LocalizedText></b>
            </div>
            {values.externalUrl && (
              <a href={values.externalUrl} target="_blank" rel="noreferrer"><LocalizedText>
                Open external game ↗
              </LocalizedText></a>
            )}
          </div>
        ) : (
          <>
            <Field
              label="Title"
              name="title"
              placeholder={`Enter ${label} title`}
              required
              value={values.title}
              onChange={set("title")}
            />
            <label className="field-label"><LocalizedText>
              Description
              </LocalizedText><textarea
                rows="3"
                value={values.description}
                onChange={set("description")}
                placeholder="Add a helpful description"
              />
            </label>
            {section !== "students" && (
              <div className="modal-field-row">
                <label className="field-label"><LocalizedText>
                  Grade
                  </LocalizedText><select
                    value={values.grade || "Grade 5"}
                    onChange={set("grade")}>
                    {[
                      "All grades",
                      ...Array.from(
                        { length: 12 },
                        (_, index) => `Grade ${index + 1}`,
                      ),
                    ].map((grade) => (
                      <option key={grade}><LocalizedText>{grade}</LocalizedText></option>
                    ))}
                  </select>
                </label>
                <label className="field-label"><LocalizedText>
                  Status
                  </LocalizedText><select
                    value={values.status || "Draft"}
                    onChange={set("status")}>
                    <option><LocalizedText>Draft</LocalizedText></option>
                    <option><LocalizedText>Published</LocalizedText></option>
                  </select>
                </label>
              </div>
            )}
            <label className="field-label">
              <LocalizedText>{section === "students"
                ? "Progress / note"
                : "Subject or category"}</LocalizedText>
              <input
                value={values.category || ""}
                onChange={set("category")}
                placeholder={
                  section === "students"
                    ? "e.g. 68% complete"
                    : "e.g. Mathematics"
                }
              />
            </label>
            {section === "games" && (
              <Field
                label="External game URL (optional)"
                name="externalUrl"
                type="url"
                placeholder="https://example.com/game"
                value={values.externalUrl || ""}
                onChange={set("externalUrl")}
              />
            )}
            {section === "quizzes" && (
              <div className="quiz-builder-hint">
                <CircleHelp /><LocalizedText> Sample question setup can be expanded during the
                next frontend iteration. Preview and quiz interactions are
                available in the student area.
              </LocalizedText></div>
            )}
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={onClose}><LocalizedText>
                Cancel
              </LocalizedText></Button>
              <Button type="submit" icon={Check}>
                <LocalizedText>{modal.mode === "create" ? `Add ${label}` : "Save changes"}</LocalizedText>
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

export function AdminQuizManager() {
  const { confirmAction } = useApp();
  const [records, setRecords] = useState(
    sectionSeeds.quizzes.map((record, index) => ({
      ...record,
      id: `quiz-${index}`,
      questions:
        index === 0
          ? quizQuestions.map((question) => ({
              prompt: question.question,
              options: question.options,
              correct: question.correct,
            }))
          : [
              {
                prompt: "Which part of a plant absorbs water?",
                options: ["Roots", "Leaves", "Flowers", "Fruit"],
                correct: 0,
              },
            ],
    })),
  );
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const shown = records.filter((record) =>
    `${record.title} ${record.grade} ${record.category}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const save = (record) => {
    if (modal.mode === "edit")
      setRecords((value) =>
        value.map((item, index) => (index === modal.index ? record : item)),
      );
    else
      setRecords((value) => [
        ...value,
        { ...record, id: `quiz-${Date.now()}` },
      ]);
    setModal(null);
  };
  const remove = async (record) => {
    if (await confirmAction(`Remove “${record.title}” from this demo quiz list?`, { tone: "danger" }))
      setRecords((value) => value.filter((item) => item.id !== record.id));
  };

  return (
    <>
      <PageTitle
        eyebrow="QUIZ MANAGEMENT"
        title="Check learning with confidence."
        description="Create quizzes, add questions, and preview the student experience."
        actions={
          <Button onClick={() => setModal({ mode: "create" })} icon={Plus}><LocalizedText>
            Create quiz
          </LocalizedText></Button>
        }
      />
      <div className="admin-content-note">
        <Sparkles size={15} /><LocalizedText> Demo quizzes stay in this page state and are not
        saved to a backend.
      </LocalizedText></div>
      <div className="admin-table-card">
        <div className="table-toolbar">
          <label className="admin-table-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search quizzes..."
            />
          </label>
          <span className="table-count"><LocalizedText>{shown.length}</LocalizedText><LocalizedText> sample quizzes</LocalizedText></span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th><LocalizedText>QUIZ</LocalizedText></th>
                <th><LocalizedText>GRADE</LocalizedText></th>
                <th><LocalizedText>QUESTIONS</LocalizedText></th>
                <th><LocalizedText>STATUS</LocalizedText></th>
                <th><LocalizedText>ACTIONS</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="table-primary">
                      <span className="table-avatar"><LocalizedText>?</LocalizedText></span>
                      <span>
                        <b><LocalizedText>{record.title}</LocalizedText></b>
                        <small>
                          <LocalizedText>{record.category}</LocalizedText><LocalizedText> · </LocalizedText><LocalizedText>{record.description}</LocalizedText>
                        </small>
                      </span>
                    </div>
                  </td>
                  <td><LocalizedText>{record.grade}</LocalizedText></td>
                  <td><LocalizedText>{record.questions?.length || 0}</LocalizedText></td>
                  <td>
                    <span
                      className={`status-pill ${record.status.toLowerCase()}`}>
                      <LocalizedText>{record.status}</LocalizedText>
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        title="Preview quiz"
                        onClick={() => setModal({ mode: "preview", record })}>
                        <Search size={15} />
                      </button>
                      <button
                        title="Edit quiz"
                        onClick={() =>
                          setModal({
                            mode: "edit",
                            index: records.indexOf(record),
                            record,
                          })
                        }>
                        <Settings size={15} />
                      </button>
                      <button
                        title="Delete quiz"
                        onClick={() => remove(record)}>
                        <X size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && (
            <div className="table-empty">
              <Search />
              <b><LocalizedText>No matching quizzes</LocalizedText></b>
              <span><LocalizedText>Try another search or create a quiz.</LocalizedText></span>
            </div>
          )}
        </div>
        <div className="table-footer">
          <span><LocalizedText>Sample content for the frontend demo</LocalizedText></span>
          <span><LocalizedText>Question bank · Preview · CRUD</LocalizedText></span>
        </div>
      </div>
      {modal && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) =>
            event.target === event.currentTarget && setModal(null)
          }>
          {modal.mode === "preview" ? (
            <AdminQuizPreview
              record={modal.record}
              onClose={() => setModal(null)}
            />
          ) : (
            <AdminQuizEditor
              key={`${modal.mode}-${modal.index ?? "new"}`}
              record={modal.record}
              onCancel={() => setModal(null)}
              onSave={save}
            />
          )}
        </div>
      )}
    </>
  );
}

function AdminQuizEditor({ record, onCancel, onSave }) {
  const starter = {
    title: "",
    description: "",
    grade: "Grade 5",
    category: "Mathematics",
    status: "Draft",
    questions: [{ prompt: "", options: ["", "", "", ""], correct: 0 }],
  };
  const [values, setValues] = useState({
    ...starter,
    ...record,
    questions: record?.questions?.length ? record.questions : starter.questions,
  });
  const updateQuestion = (questionIndex, updates) =>
    setValues((value) => ({
      ...value,
      questions: value.questions.map((question, index) =>
        index === questionIndex ? { ...question, ...updates } : question,
      ),
    }));
  const submit = (event) => {
    event.preventDefault();
    onSave({
      ...values,
      description: `${values.questions.length} sample question${values.questions.length === 1 ? "" : "s"}`,
    });
  };
  return (
    <form
      className="admin-modal quiz-editor-modal"
      onSubmit={submit}
      onClick={(event) => event.stopPropagation()}>
      <div className="modal-heading">
        <div>
          <span className="eyebrow"><LocalizedText>QUIZ EDITOR</LocalizedText></span>
          <h2><LocalizedText>{record ? "Edit quiz and questions" : "Create a quiz"}</LocalizedText></h2>
        </div>
        <button type="button" className="icon-button" onClick={onCancel}>
          <X />
        </button>
      </div>
      <Field
        label="Quiz title"
        name="title"
        placeholder="e.g. Understanding Fractions"
        required
        value={values.title}
        onChange={(event) =>
          setValues((value) => ({ ...value, title: event.target.value }))
        }
      />
      <label className="field-label"><LocalizedText>
        Description
        </LocalizedText><textarea
          rows="2"
          placeholder="What will students practice?"
          value={values.description}
          onChange={(event) =>
            setValues((value) => ({
              ...value,
              description: event.target.value,
            }))
          }
        />
      </label>
      <div className="modal-field-row">
        <label className="field-label"><LocalizedText>
          Grade
          </LocalizedText><select
            value={values.grade}
            onChange={(event) =>
              setValues((value) => ({ ...value, grade: event.target.value }))
            }>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index}><LocalizedText>Grade </LocalizedText><LocalizedText>{index + 1}</LocalizedText></option>
            ))}
          </select>
        </label>
        <label className="field-label"><LocalizedText>
          Status
          </LocalizedText><select
            value={values.status}
            onChange={(event) =>
              setValues((value) => ({ ...value, status: event.target.value }))
            }>
            <option><LocalizedText>Draft</LocalizedText></option>
            <option><LocalizedText>Published</LocalizedText></option>
          </select>
        </label>
      </div>
      <div className="question-editor-heading">
        <span className="eyebrow"><LocalizedText>QUESTIONS · </LocalizedText><LocalizedText>{values.questions.length}</LocalizedText></span>
        <button
          type="button"
          className="text-link"
          onClick={() =>
            setValues((value) => ({
              ...value,
              questions: [
                ...value.questions,
                { prompt: "", options: ["", "", "", ""], correct: 0 },
              ],
            }))
          }>
          <Plus size={14} /><LocalizedText> Add question
        </LocalizedText></button>
      </div>
      {values.questions.map((question, questionIndex) => (
        <section className="question-editor-card" key={questionIndex}>
          <div className="question-editor-title">
            <b><LocalizedText>Question </LocalizedText><LocalizedText>{questionIndex + 1}</LocalizedText></b>
            {values.questions.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setValues((value) => ({
                    ...value,
                    questions: value.questions.filter(
                      (_, index) => index !== questionIndex,
                    ),
                  }))
                }><LocalizedText>
                Remove
              </LocalizedText></button>
            )}
          </div>
          <label className="field-label"><LocalizedText>
            Question text
            </LocalizedText><textarea
              rows="2"
              value={question.prompt}
              onChange={(event) =>
                updateQuestion(questionIndex, { prompt: event.target.value })
              }
              placeholder="Write one clear question"
              required
            />
          </label>
          <div className="builder-options">
            {question.options.map((option, optionIndex) => (
              <label className="field-label" key={optionIndex}><LocalizedText>
                Option </LocalizedText><LocalizedText>{String.fromCharCode(65 + optionIndex)}</LocalizedText>
                <input
                  value={option}
                  required
                  placeholder="Answer option"
                  onChange={(event) =>
                    updateQuestion(questionIndex, {
                      options: question.options.map((item, index) =>
                        index === optionIndex ? event.target.value : item,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label className="field-label"><LocalizedText>
            Correct answer
            </LocalizedText><select
              value={question.correct}
              onChange={(event) =>
                updateQuestion(questionIndex, {
                  correct: Number(event.target.value),
                })
              }>
              {question.options.map((_, optionIndex) => (
                <option key={optionIndex} value={optionIndex}><LocalizedText>
                  Option </LocalizedText><LocalizedText>{String.fromCharCode(65 + optionIndex)}</LocalizedText>
                </option>
              ))}
            </select>
          </label>
        </section>
      ))}
      <div className="modal-actions">
        <Button type="button" variant="outline" onClick={onCancel}><LocalizedText>
          Cancel
        </LocalizedText></Button>
        <Button type="submit" icon={Check}>
          <LocalizedText>{record ? "Save quiz" : "Create quiz"}</LocalizedText>
        </Button>
      </div>
    </form>
  );
}

function AdminQuizPreview({ record, onClose }) {
  return (
    <div
      className="admin-modal quiz-preview-modal"
      onClick={(event) => event.stopPropagation()}>
      <div className="modal-heading">
        <div>
          <span className="eyebrow"><LocalizedText>STUDENT PREVIEW · </LocalizedText><LocalizedText>{record.grade}</LocalizedText></span>
          <h2><LocalizedText>{record.title}</LocalizedText></h2>
          <p>
            <LocalizedText>{record.questions?.length || 0}</LocalizedText><LocalizedText> questions · </LocalizedText><LocalizedText>{record.status}</LocalizedText>
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onClose}>
          <X />
        </button>
      </div>
      {record.questions?.length ? (
        <div className="quiz-preview-list">
          {record.questions.map((question, index) => (
            <article key={index}>
              <b>
                <LocalizedText>{index + 1}</LocalizedText><LocalizedText>. </LocalizedText><LocalizedText>{question.prompt || "Untitled question"}</LocalizedText>
              </b>
              <ol type="A">
                {question.options.map((option, optionIndex) => (
                  <li
                    className={
                      question.correct === optionIndex ? "preview-correct" : ""
                    }
                    key={optionIndex}>
                    <LocalizedText>{option || "—"}</LocalizedText>
                    {question.correct === optionIndex && (
                      <span><LocalizedText>Correct answer</LocalizedText></span>
                    )}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      ) : (
        <div className="table-empty">
          <CircleHelp />
          <b><LocalizedText>No questions have been added</LocalizedText></b>
          <span><LocalizedText>Edit this quiz to create its first question.</LocalizedText></span>
        </div>
      )}
      <div className="modal-actions">
        <Button variant="outline" onClick={onClose}><LocalizedText>
          Close preview
        </LocalizedText></Button>
      </div>
    </div>
  );
}

export function AdminMedia() {
  const [files, setFiles] = useState([]);
  const add = (event) => {
    const selected = [...event.target.files].map((file) => ({
      name: file.name,
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      type: file.type.split("/")[0] || "file",
      url: URL.createObjectURL(file),
    }));
    setFiles((value) => [...value, ...selected]);
  };
  return (
    <>
      <PageTitle
        eyebrow="YOUR VISUAL LIBRARY"
        title="Media library."
        description="Keep learning images and thumbnails close at hand."
        actions={
          <label className="button button-primary upload-button">
            <Plus size={17} /><LocalizedText> Upload media
            </LocalizedText><input type="file" accept="image/*" multiple onChange={add} />
          </label>
        }
      />
      <div className="admin-content-note">
        <Sparkles size={15} /><LocalizedText> Uploaded previews stay in this browser session;
        they are not sent to a server.
      </LocalizedText></div>
      <div className="media-grid">
        {files.map((file, index) => (
          <article className="media-card" key={`${file.name}-${index}`}>
            <div className="media-preview">
              <img src={file.url} alt={file.name} />
            </div>
            <div>
              <b><LocalizedText>{file.name}</LocalizedText></b>
              <small><LocalizedText>{file.size}</LocalizedText><LocalizedText> · Image preview</LocalizedText></small>
            </div>
            <button
              onClick={() =>
                setFiles((value) =>
                  value.filter((_, fileIndex) => fileIndex !== index),
                )
              }
              aria-label={`Remove ${file.name}`}>
              <X size={16} />
            </button>
          </article>
        ))}
        {[
          "fractions-pizza.svg",
          "science-discovery.svg",
          "world-map.svg",
          "reading-corner.svg",
        ].map((file, index) => (
          <article className="media-card" key={file}>
            <div className={`media-preview sample-media sample-media-${index}`}>
              <LocalizedText>{["🍕", "🔬", "🌍", "📚"][index]}</LocalizedText>
            </div>
            <div>
              <b><LocalizedText>{file}</LocalizedText></b>
              <small>
                <LocalizedText>{["124", "96", "208", "143"][index]}</LocalizedText><LocalizedText> KB · Sample asset
              </LocalizedText></small>
            </div>
            <button aria-label={`More options for ${file}`}>
              <MoreHorizontal size={16} />
            </button>
          </article>
        ))}
      </div>
    </>
  );
}

export function AdminReports() {
  return (
    <>
      <PageTitle
        eyebrow="SAMPLE LEARNING INSIGHTS"
        title="Learning reports."
        description="A snapshot of activity, ready to connect with real data later."
        actions={
          <Button
            variant="outline"
            onClick={() => window.print()}
            icon={Download}><LocalizedText>
            Export view
          </LocalizedText></Button>
        }
      />
      <div className="sample-banner">
        <Sparkles size={17} />
        <span><LocalizedText>
          All charts and numbers on this screen are illustrative demo data.
        </LocalizedText></span>
      </div>
      <div className="report-summary">
        {[
          ["Learners active this week", "78%", "+5.2%"],
          ["Lessons completed", "2,408", "+12.8%"],
          ["Average quiz score", "84%", "+3.4%"],
          ["Learning time", "3,842 hrs", "+8.2%"],
        ].map(([title, value, change]) => (
          <article key={title}>
            <small><LocalizedText>{title}</LocalizedText></small>
            <b><LocalizedText>{value}</LocalizedText></b>
            <span><LocalizedText>{change}</LocalizedText><LocalizedText> this week</LocalizedText></span>
          </article>
        ))}
      </div>
      <div className="report-layout">
        <section className="admin-panel report-chart-card">
          <div className="panel-heading">
            <div>
              <span className="eyebrow"><LocalizedText>STUDENT ACTIVITY</LocalizedText></span>
              <h2><LocalizedText>Learning minutes by day</LocalizedText></h2>
            </div>
            <select>
              <option><LocalizedText>Last 7 days</LocalizedText></option>
              <option><LocalizedText>This month</LocalizedText></option>
            </select>
          </div>
          <div className="report-chart">
            {[
              ["Mon", 45],
              ["Tue", 69],
              ["Wed", 56],
              ["Thu", 80],
              ["Fri", 54],
              ["Sat", 38],
              ["Sun", 24],
            ].map(([day, value]) => (
              <div key={day}>
                <span style={{ height: `${value}%` }}>
                  <i><LocalizedText>{value * 12}</LocalizedText></i>
                </span>
                <small><LocalizedText>{day}</LocalizedText></small>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel subject-report">
          <div className="panel-heading">
            <div>
              <span className="eyebrow"><LocalizedText>BY SUBJECT</LocalizedText></span>
              <h2><LocalizedText>Popular subjects</LocalizedText></h2>
            </div>
          </div>
          {[
            ["Mathematics", 78, "blue"],
            ["Science", 64, "mint"],
            ["English", 53, "peach"],
            ["Geography", 37, "lavender"],
          ].map(([name, value, color]) => (
            <div className="subject-report-row" key={name}>
              <div>
                <b><LocalizedText>{name}</LocalizedText></b>
                <span><LocalizedText>{value}</LocalizedText><LocalizedText>%</LocalizedText></span>
              </div>
              <div className="progress-track">
                <i className={color} style={{ width: `${value}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export function AdminSettings() {
  const { user } = useApp();
  const [saved, setSaved] = useState(false);
  return (
    <>
      <PageTitle
        eyebrow="SCHOOL WORKSPACE"
        title="Workspace settings."
        description="Keep your school profile and language preferences up to date."
      />
      <form
        className="form-card admin-settings-card"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
          window.setTimeout(() => setSaved(false), 2500);
        }}>
        <h2><LocalizedText>School profile</LocalizedText></h2>
        <p><LocalizedText>These details are sample workspace settings in the frontend demo.</LocalizedText></p>
        <div className="profile-form-grid">
          <Field
            label="School name"
            name="school"
            defaultValue="Little Academy"
            required
          />
          <Field
            label="Administrator name"
            name="admin"
            defaultValue={user?.name || "School Admin"}
            required
          />
          <Field
            label="Contact email"
            name="email"
            type="email"
            defaultValue={user?.email || "admin@digitalschool.demo"}
            required
          />
          <div className="field-label">
            <span><LocalizedText>Preferred language</LocalizedText></span>
            <LanguagePicker />
          </div>
        </div>
        <div className="settings-row settings-row-standalone">
          <span className="settings-icon lavender">
            <Sparkles />
          </span>
          <div>
            <b><LocalizedText>Use the light appearance</LocalizedText></b>
            <small><LocalizedText>Keep the workspace bright and easy to read.</LocalizedText></small>
          </div>
          <Toggle defaultChecked />
        </div>
        {saved && (
          <div className="success-box">
            <CheckCircle2 /><LocalizedText> Settings saved for this demo.
          </LocalizedText></div>
        )}
        <Button type="submit" icon={Check}><LocalizedText>
          Save settings
        </LocalizedText></Button>
      </form>
    </>
  );
}
