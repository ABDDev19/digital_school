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
  Gamepad2,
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
import { gameText } from "../lib/gameCopy.js";

export function StudentDashboard() {
  const { user, xp, streak, t, language } = useApp();
  const [dashboardGames, setDashboardGames] = useState([]);
  const grade = user?.grade || "Grade 5";
  useEffect(() => {
    let active = true;
    apiRequest(`/api/content?type=GAME&lang=${encodeURIComponent(language)}&limit=3`)
      .then(({ items: content = [] }) => {
        if (!active) return;
        setDashboardGames(content.filter((item) => item.game?.entryUrl).map((item) => ({
          slug: item.slug,
          name: item.translation?.title || item.slug,
          detail: item.translation?.summary || "",
          subject: item.game.subject || item.game.category || "",
          grade: item.game.grade || "All grades",
        })));
      })
      .catch(() => { if (active) setDashboardGames([]); });
    return () => { active = false; };
  }, [language]);
  return (
    <div className="student-dashboard">
      <PageTitle
        eyebrow="WEDNESDAY, 16 DECEMBER"
        title={`${t("welcome")}, ${user?.name?.split(" ")[0] || "Mina"}!`}
        description="Ready for a little learning adventure today?"
        actions={
          <Button to="/student/learning" size="small" icon={ArrowRight}>
            <LocalizedText>{t("continue")}</LocalizedText>
          </Button>
        }
      />
      <div className="student-welcome-card">
        <div>
          <span className="welcome-label"><LocalizedText>YOUR DAILY SPARK</LocalizedText></span>
          <h2><LocalizedText>
            You're doing </LocalizedText><span><LocalizedText>wonderfully.</LocalizedText></span>
          </h2>
          <p><LocalizedText>One small step today makes tomorrow even brighter.</LocalizedText></p>
          <div className="daily-progress">
            <div>
              <span><LocalizedText>Today's learning goal</LocalizedText></span>
              <b><LocalizedText>2 of 3 sessions</LocalizedText></b>
            </div>
            <div className="progress-track">
              <i style={{ width: "68%" }} />
            </div>
            <small><LocalizedText>
              Just one more learning session to reach your daily goal!
            </LocalizedText></small>
          </div>
        </div>
        <div className="welcome-art">
          <span className="welcome-planet"><LocalizedText>✦</LocalizedText></span>
          <div className="welcome-book"><LocalizedText>📘</LocalizedText></div>
          <div className="welcome-star"><LocalizedText>★</LocalizedText></div>
          <div className="welcome-medal"><LocalizedText>✳</LocalizedText></div>
        </div>
      </div>
      <div className="student-stats">
        <div className="student-stat">
          <span className="stat-icon gold">
            <Flame />
          </span>
          <small><LocalizedText>Learning streak</LocalizedText></small>
          <b>
            <LocalizedText>{streak}</LocalizedText><LocalizedText> days </LocalizedText><i><LocalizedText>↗</LocalizedText></i>
          </b>
          <span><LocalizedText>You're on a roll!</LocalizedText></span>
        </div>
        <div className="student-stat">
          <span className="stat-icon purple">
            <Zap />
          </span>
          <small><LocalizedText>Total XP points</LocalizedText></small>
          <b>
            <LocalizedText>{xp}</LocalizedText><LocalizedText> XP </LocalizedText><i><LocalizedText>✦</LocalizedText></i>
          </b>
          <span><LocalizedText>Level 4 · Bright thinker</LocalizedText></span>
        </div>
        <div className="student-stat">
          <span className="stat-icon blue">
            <BookOpen />
          </span>
          <small><LocalizedText>Lessons complete</LocalizedText></small>
          <b><LocalizedText>
            18 </LocalizedText><i><LocalizedText>✓</LocalizedText></i>
          </b>
          <span><LocalizedText>3 this week</LocalizedText></span>
        </div>
        <div className="student-stat">
          <span className="stat-icon mint">
            <Target />
          </span>
          <small><LocalizedText>Your current grade</LocalizedText></small>
          <b><LocalizedText>{grade}</LocalizedText></b>
          <span><LocalizedText>You're right on track</LocalizedText></span>
        </div>
      </div>
      <section className="content-panel dashboard-games-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{gameText(language, "dashboardGames")}</span>
            <h2>{gameText(language, "dashboardGamesIntro")}</h2>
          </div>
          <Link to="/student/games">{gameText(language, "viewAllGames")} <ArrowRight size={15} /></Link>
        </div>
        {dashboardGames.length ? (
          <div className="games-grid">
            {dashboardGames.map((game) => <Link to={`/student/games/${game.slug}`} key={game.slug} className="game-card">
              <div className="game-card-art mint"><span><Monitor size={24} /></span><small>{game.grade}</small><i>✦</i></div>
              <div className="game-card-copy"><span className="tiny-tag">{game.subject}</span><h3>{game.name}</h3><p>{game.detail}</p><div><span><Gamepad2 size={14} /> {gameText(language, "playNow")}</span><span className="round-arrow"><ArrowRight size={16} /></span></div></div>
            </Link>)}
          </div>
        ) : <p className="mt-4 rounded-xl bg-[#f6f7fc] px-4 py-6 text-sm text-[#7b879b]">{gameText(language, "teacherGamesEmpty")}</p>}
      </section>
      <div className="dashboard-lower">
        <section className="content-panel continue-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow"><LocalizedText>PICK UP WHERE YOU LEFT OFF</LocalizedText></span>
              <h2><LocalizedText>{t("continue")}</LocalizedText></h2>
            </div>
            <Link to="/student/learning"><LocalizedText>
              View all </LocalizedText><ArrowRight size={15} />
            </Link>
          </div>
          <Link
            className="continue-card"
            to="/student/lessons/understanding-fractions">
            <div className="continue-illustration">
              <span><LocalizedText>½</LocalizedText></span>
              <i><LocalizedText>🍕</LocalizedText></i>
            </div>
            <div className="continue-info">
              <span className="tiny-tag"><LocalizedText>
                MATHEMATICS · </LocalizedText><LocalizedText>{grade.toUpperCase()}</LocalizedText>
              </span>
              <h3><LocalizedText>Understanding Fractions</LocalizedText></h3>
              <p><LocalizedText>See how fractions show up in the world around us.</LocalizedText></p>
              <div className="continue-progress">
                <div className="progress-track">
                  <i style={{ width: "45%" }} />
                </div>
                <span><LocalizedText>4 of 8 min</LocalizedText></span>
              </div>
            </div>
            <span className="continue-play">
              <Play size={17} fill="currentColor" />
            </span>
          </Link>
          <div className="panel-heading panel-heading-spaced">
            <div>
              <span className="eyebrow"><LocalizedText>A FEW OF YOUR FAVORITES</LocalizedText></span>
              <h2><LocalizedText>Pick a subject</LocalizedText></h2>
            </div>
            <Link to="/student/subjects"><LocalizedText>
              All subjects </LocalizedText><ArrowRight size={15} />
            </Link>
          </div>
          <div className="mini-subjects">
            {subjects.slice(0, 4).map((subject) => (
              <Link
                to={`/student/subjects/${subject.slug}`}
                key={subject.slug}
                className="mini-subject">
                <span className={`subject-symbol ${subject.color}`}>
                  <LocalizedText>{subject.icon}</LocalizedText>
                </span>
                <b><LocalizedText>{subject.name}</LocalizedText></b>
                <small><LocalizedText>{subject.lessons}</LocalizedText><LocalizedText> lessons</LocalizedText></small>
              </Link>
            ))}
          </div>
        </section>
        <aside className="dashboard-side">
          <section className="side-card challenge-card">
            <div className="side-card-title">
              <span className="side-card-icon peach">
                <Zap />
              </span>
              <span>
                <b><LocalizedText>Today's challenge</LocalizedText></b>
                <small><LocalizedText>A quick little brain boost</LocalizedText></small>
              </span>
              <MoreHorizontal size={17} />
            </div>
            <div className="challenge-art"><LocalizedText>
              🧩</LocalizedText><span><LocalizedText>?</LocalizedText></span>
            </div>
            <h3><LocalizedText>Fraction Finder</LocalizedText></h3>
            <p><LocalizedText>Can you spot which fraction is bigger?</LocalizedText></p>
            <Button
              to="/student/quizzes/fractions"
              size="small"
              className="full-width"
              icon={ArrowRight}><LocalizedText>
              Try this challenge
            </LocalizedText></Button>
          </section>
          <section className="side-card badge-card">
            <div className="side-card-title">
              <span className="side-card-icon gold">
                <Trophy />
              </span>
              <span>
                <b><LocalizedText>Recently earned</LocalizedText></b>
                <small><LocalizedText>Look at you go!</LocalizedText></small>
              </span>
            </div>
            <div className="badge-row">
              <span><LocalizedText>🌱</LocalizedText></span>
              <div>
                <b><LocalizedText>Curious Explorer</LocalizedText></b>
                <small><LocalizedText>Finished 5 new lessons</LocalizedText></small>
              </div>
              <span className="badge-new"><LocalizedText>NEW</LocalizedText></span>
            </div>
            <Link to="/student/achievements" className="side-card-link"><LocalizedText>
              See all achievements </LocalizedText><ArrowRight size={14} />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}

export function StudentLearning() {
  const { user } = useApp();
  const [grade, setGrade] = useState(user?.grade || "Grade 5");
  const list = subjects.filter(
    (subject) => subject.grade === grade || grade === "All grades",
  );
  return (
    <>
      <PageTitle
        eyebrow="YOUR PERSONAL LEARNING PATH"
        title="Let's explore something new."
        description="Choose a grade and subject to find your next favorite lesson."
        actions={
          <select
            className="select-pill"
            value={grade}
            onChange={(event) => setGrade(event.target.value)}>
            {[
              "All grades",
              ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`),
            ].map((item) => (
              <option key={item}><LocalizedText>{item}</LocalizedText></option>
            ))}
          </select>
        }
      />
      <div className="learning-tip">
        <span><LocalizedText>✦</LocalizedText></span>
        <p>
          <b><LocalizedText>A little tip:</LocalizedText></b><LocalizedText> Pick any topic that sparks your curiosity.
          There's no wrong place to begin.
        </LocalizedText></p>
      </div>
      <div className="subject-list-grid">
        {(list.length ? list : subjects).map((subject) => (
          <Link
            to={`/student/subjects/${subject.slug}`}
            key={subject.slug}
            className="subject-list-card">
            <div className={`subject-symbol ${subject.color}`}>
              <LocalizedText>{subject.icon}</LocalizedText>
            </div>
            <span className="subject-grade"><LocalizedText>{subject.grade}</LocalizedText></span>
            <h3><LocalizedText>{subject.name}</LocalizedText></h3>
            <p><LocalizedText>{subject.detail}</LocalizedText></p>
            <div className="subject-card-bottom">
              <span><LocalizedText>{subject.lessons}</LocalizedText><LocalizedText> lessons · 3 chapters</LocalizedText></span>
              <span className="round-arrow">
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export function StudentSubjects() {
  return (
    <>
      <PageTitle
        eyebrow="FIND YOUR NEXT ADVENTURE"
        title="All your subjects."
        description="Tap a subject to open a chapter and start a lesson."
      />
      <div className="subject-list-grid">
        {subjects.map((subject) => (
          <Link
            to={`/student/subjects/${subject.slug}`}
            key={subject.slug}
            className="subject-list-card">
            <div className={`subject-symbol ${subject.color}`}>
              <LocalizedText>{subject.icon}</LocalizedText>
            </div>
            <span className="subject-grade"><LocalizedText>{subject.grade}</LocalizedText></span>
            <h3><LocalizedText>{subject.name}</LocalizedText></h3>
            <p><LocalizedText>{subject.detail}</LocalizedText></p>
            <div className="subject-card-bottom">
              <span><LocalizedText>{subject.lessons}</LocalizedText><LocalizedText> lessons · 3 chapters</LocalizedText></span>
              <span className="round-arrow">
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export function StudentSubject() {
  const { subjectSlug } = useParams();
  const item =
    subjects.find((subject) => subject.slug === subjectSlug) || subjects[0];
  return (
    <>
      <Link to="/student/subjects" className="back-link">
        <ChevronLeft size={17} /><LocalizedText> All subjects
      </LocalizedText></Link>
      <div className="subject-detail-hero">
        <div className={`subject-symbol subject-symbol-large ${item.color}`}>
          <LocalizedText>{item.icon}</LocalizedText>
        </div>
        <span className="eyebrow">
          <LocalizedText>{item.grade.toUpperCase()}</LocalizedText><LocalizedText> · </LocalizedText><LocalizedText>{item.lessons}</LocalizedText><LocalizedText> LESSONS
        </LocalizedText></span>
        <h1><LocalizedText>{item.name}</LocalizedText></h1>
        <p><LocalizedText>{item.detail}</LocalizedText></p>
        <Button
          to={`/student/lessons/${item.lesson.toLowerCase().replaceAll(" ", "-")}`}
          icon={ArrowRight}><LocalizedText>
          Continue learning
        </LocalizedText></Button>
      </div>
      <div className="curriculum-heading">
        <div>
          <span className="eyebrow"><LocalizedText>YOUR LEARNING PATH</LocalizedText></span>
          <h2><LocalizedText>Chapters in </LocalizedText><LocalizedText>{item.name}</LocalizedText></h2>
        </div>
        <span className="soft-badge"><LocalizedText>3 chapters · 12 lessons</LocalizedText></span>
      </div>
      <div className="chapter-list">
        {[
          item.chapter,
          `Practice: ${item.name.toLowerCase()} in daily life`,
          `A new challenge in ${item.name.toLowerCase()}`,
        ].map((chapter, index) => (
          <article className="chapter-row" key={chapter}>
            <span className={`chapter-number ${index === 0 ? "done" : ""}`}>
              {index === 0 ? <Check /> : `0${index + 1}`}
            </span>
            <div>
              <span className="tiny-tag"><LocalizedText>CHAPTER </LocalizedText><LocalizedText>{index + 1}</LocalizedText></span>
              <h3><LocalizedText>{chapter}</LocalizedText></h3>
              <p>
                <LocalizedText>{index === 0
                  ? item.lesson
                  : `Explore ${chapter.toLowerCase()} with short lessons and a fun quiz.`}</LocalizedText>
              </p>
            </div>
            <span className="chapter-lessons">
              <LocalizedText>{index === 0 ? "3" : "4"}</LocalizedText><LocalizedText> lessons
            </LocalizedText></span>
            <Link
              className="round-arrow"
              to={`/student/chapters/${chapter.toLowerCase().replaceAll(" ", "-")}`}>
              <ArrowRight size={16} />
            </Link>
          </article>
        ))}
      </div>
    </>
  );
}

export function StudentChapter() {
  const { chapterSlug } = useParams();
  const title =
    chapterSlug
      ?.split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ") || "Fractions around us";
  return (
    <>
      <Link to="/student/subjects/mathematics" className="back-link">
        <ChevronLeft size={17} /><LocalizedText> Back to Mathematics
      </LocalizedText></Link>
      <PageTitle
        eyebrow="CHAPTER 2 · MATHEMATICS"
        title={title}
        description="A few short lessons to make this idea yours."
      />
      <div className="chapter-lessons-grid">
        {[
          "Understanding Fractions",
          "Fractions in the kitchen",
          "Compare and discover",
        ].map((lesson, index) => (
          <Link
            className="lesson-tile"
            to={`/student/lessons/${lesson.toLowerCase().replaceAll(" ", "-")}`}
            key={lesson}>
            <span className={`lesson-tile-visual lesson-visual-${index}`}>
              <LocalizedText>{["½", "🥧", "⅓"][index]}</LocalizedText>
            </span>
            <div>
              <span className="tiny-tag"><LocalizedText>LESSON </LocalizedText><LocalizedText>{index + 1}</LocalizedText><LocalizedText> · 8 MIN</LocalizedText></span>
              <h3><LocalizedText>{lesson}</LocalizedText></h3>
              <p>
                <LocalizedText>{index === 0
                  ? "See how a whole can be split into equal parts."
                  : "Practice fractions with everyday examples."}</LocalizedText>
              </p>
            </div>
            <span className="round-arrow">
              <ArrowRight size={16} />
            </span>
          </Link>
        ))}
      </div>
      <Link className="quiz-nudge" to="/student/quizzes/fractions">
        <span className="mini-icon peach">
          <Target />
        </span>
        <span>
          <b><LocalizedText>Ready to check what you know?</LocalizedText></b>
          <small><LocalizedText>
            Try the Understanding Fractions quiz after these lessons.
          </LocalizedText></small>
        </span>
        <ArrowRight />
      </Link>
    </>
  );
}

export function StudentLesson() {
  const { lessonSlug } = useParams();
  const { addXp } = useApp();
  const title =
    lessonSlug === "understanding-fractions"
      ? "Understanding Fractions"
      : lessonSlug
          ?.split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ") || "Understanding Fractions";
  const [complete, setComplete] = useState(false);
  return (
    <>
      <Link to="/student/chapters/fractions-around-us" className="back-link">
        <ChevronLeft size={17} /><LocalizedText> Back to your chapter
      </LocalizedText></Link>
      <div className="lesson-topline">
        <span className="tiny-tag"><LocalizedText>MATHEMATICS · CHAPTER 2</LocalizedText></span>
        <span><LocalizedText>LESSON 1 OF 3</LocalizedText></span>
      </div>
      <div className="lesson-layout">
        <article className="lesson-article">
          <h1><LocalizedText>{title}</LocalizedText></h1>
          <p className="lesson-lead"><LocalizedText>
            Fractions help us talk about equal parts of a whole. You see them in
            food, time, and all kinds of everyday places.
          </LocalizedText></p>
          <div className="lesson-example">
            <div className="pizza-illustration">
              <span><LocalizedText>🍕</LocalizedText></span>
              <i><LocalizedText>½</LocalizedText></i>
            </div>
            <div>
              <span className="eyebrow"><LocalizedText>A REAL WORLD EXAMPLE</LocalizedText></span>
              <h3><LocalizedText>Sharing a pizza</LocalizedText></h3>
              <p><LocalizedText>
                If a pizza is cut into 4 equal slices, each slice is </LocalizedText><b><LocalizedText>¼</LocalizedText></b><LocalizedText> of
                the whole pizza. Take 2 slices and you have </LocalizedText><b><LocalizedText>2/4</LocalizedText></b><LocalizedText> — the
                same amount as </LocalizedText><b><LocalizedText>½</LocalizedText></b><LocalizedText>.
              </LocalizedText></p>
            </div>
          </div>
          <h2><LocalizedText>What makes a fraction?</LocalizedText></h2>
          <p><LocalizedText>
            A fraction has two numbers. The number on top tells you how many
            parts you have. The number on the bottom tells you how many equal
            parts make up the whole.
          </LocalizedText></p>
          <div className="fraction-explainer">
            <div>
              <b><LocalizedText>3</LocalizedText></b>
              <i /> <b><LocalizedText>4</LocalizedText></b>
            </div>
            <p>
              <span><LocalizedText>Numerator</LocalizedText></span>
              <span><LocalizedText>Denominator</LocalizedText></span>
            </p>
          </div>
          <div className="lesson-callout">
            <Sparkles />
            <span>
              <b><LocalizedText>Try this:</LocalizedText></b><LocalizedText> If you eat 3 slices from a pizza cut into 8 equal
              pieces, what fraction is left?
            </LocalizedText></span>
          </div>
          <div className="lesson-bottom-actions">
            {complete ? (
              <div className="success-box">
                <CheckCircle2 /><LocalizedText> Lesson complete! You're growing every day.
              </LocalizedText></div>
            ) : (
              <Button
                onClick={() => {
                  setComplete(true);
                  addXp(25);
                }}
                icon={Check}><LocalizedText>
                Mark lesson complete
              </LocalizedText></Button>
            )}
            <Button
              to="/student/quizzes/fractions"
              variant="outline"
              icon={ArrowRight}><LocalizedText>
              Take the quick quiz
            </LocalizedText></Button>
          </div>
        </article>
        <aside className="lesson-aside">
          <div className="lesson-side-card">
            <span className="side-card-icon blue">
              <Lightbulb />
            </span>
            <h3><LocalizedText>Remember this</LocalizedText></h3>
            <p><LocalizedText>A fraction describes equal parts of one whole.</LocalizedText></p>
            <div className="lesson-side-eq"><LocalizedText>½ = 2/4 = 4/8</LocalizedText></div>
          </div>
          <div className="lesson-side-card lesson-progress-card">
            <span className="eyebrow"><LocalizedText>YOUR CHAPTER</LocalizedText></span>
            <b><LocalizedText>Fractions around us</LocalizedText></b>
            <div className="progress-track">
              <i style={{ width: "35%" }} />
            </div>
            <small><LocalizedText>1 of 3 lessons complete</LocalizedText></small>
          </div>
        </aside>
      </div>
    </>
  );
}

export function StudentGames() {
  const [category, setCategory] = useState("All games");
  const { language } = useApp();
  const [uploadedGames, setUploadedGames] = useState([]);
  useEffect(() => {
    let active = true;
    apiRequest(`/api/content?type=GAME&lang=${encodeURIComponent(language)}&limit=100`)
      .then(({ items: content = [] }) => {
        if (!active) return;
        setUploadedGames(content.filter((item) => item.game?.entryUrl).map((item) => ({
          slug: item.slug,
          name: item.translation?.title || item.slug,
          detail: item.translation?.summary || "",
          category: item.game.category || "Discovery",
          grade: item.game.grade || "All grades",
          time: item.game.durationMinutes ? `${item.game.durationMinutes} min` : "5 min",
          icon: "🎮",
          color: "game-purple",
          entryUrl: item.game.entryUrl,
          uploaded: true,
        })));
      })
      .catch(() => { if (active) setUploadedGames([]); });
    return () => { active = false; };
  }, [language]);
  const allGames = [...uploadedGames, ...games];
  const categories = ["All games", ...new Set(allGames.map((game) => game.category).filter(Boolean))];
  const filtered =
    category === "All games"
      ? allGames
      : allGames.filter((game) => game.category === category);
  return (
    <>
      <PageTitle
        eyebrow="THE FIVE-MINUTE BRAIN BREAK"
        title="Pick a game. Spark an idea."
        description="Quick challenges that help you practice while having a little fun."
        actions={
          <span className="soft-badge">
            <Zap size={14} /> {allGames.length} {gameText(language, "gamesToExplore")}
          </span>
        }
      />
      <div className="filter-pills">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? "is-active" : ""}
            onClick={() => setCategory(item)}>
            <LocalizedText>{item}</LocalizedText>
          </button>
        ))}
      </div>
      <div className="games-grid">
        {filtered.map((game) => (
          <Link
            to={`/student/games/${game.slug}`}
            key={game.slug}
            className="game-card">
            <div className={`game-card-art ${game.color}`}>
              <span><LocalizedText>{game.icon}</LocalizedText></span>
              <small><LocalizedText>{game.grade}</LocalizedText></small>
              <i><LocalizedText>✦</LocalizedText></i>
            </div>
            <div className="game-card-copy">
              <span className="tiny-tag"><LocalizedText>{game.category.toUpperCase()}</LocalizedText></span>
              <h3><LocalizedText>{game.name}</LocalizedText></h3>
              <p><LocalizedText>{game.detail}</LocalizedText></p>
              <div>
                <span>
                  <Clock3 size={14} /> <LocalizedText>{game.time}</LocalizedText>
                </span>
                <span className="round-arrow">
                  <ArrowRight size={16} />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

export function StudentGame() {
  const { gameSlug } = useParams();
  const { language } = useApp();
  const [uploadedGame, setUploadedGame] = useState(null);
  const [remoteLookupDone, setRemoteLookupDone] = useState(false);
  useEffect(() => {
    let active = true;
    setUploadedGame(null);
    setRemoteLookupDone(false);
    apiRequest(`/api/content/${encodeURIComponent(gameSlug)}?lang=${encodeURIComponent(language)}`)
      .then(({ item }) => {
        if (active && item?.type === "GAME" && item.game?.entryUrl) {
          setUploadedGame({
            name: item.translation?.title || item.slug,
            detail: item.translation?.summary || "",
            category: item.game.category || "Discovery",
            grade: item.game.grade || "All grades",
            time: item.game.durationMinutes ? `${item.game.durationMinutes} min` : "",
            entryUrl: item.game.entryUrl,
          });
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setRemoteLookupDone(true); });
    return () => { active = false; };
  }, [gameSlug, language]);
  const sampleGame = games.find((item) => item.slug === gameSlug);
  const game = uploadedGame || sampleGame || games[0];
  const { addXp } = useApp();
  const [answer, setAnswer] = useState(null);
  const [result, setResult] = useState(false);
  const submit = () => {
    if (answer === null) return;
    setResult(true);
    if (answer === game.correct) addXp(15);
  };
  const restart = () => {
    setAnswer(null);
    setResult(false);
  };
  if (uploadedGame) {
    return (
      <>
        <Link to="/student/games" className="back-link"><ChevronLeft size={17} /><LocalizedText> All games</LocalizedText></Link>
        <section className="overflow-hidden rounded-2xl border border-[#e9e5f0] bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0edf4] px-4 py-4 sm:px-6">
            <div><span className="eyebrow"><LocalizedText>{game.category.toUpperCase()}</LocalizedText>{game.grade ? <> · <LocalizedText>{game.grade}</LocalizedText></> : null}</span><h1 className="mt-1 text-xl font-bold text-[#2c263e]">{game.name}</h1>{game.detail && <p className="mt-1 text-sm text-[#777087]">{game.detail}</p>}</div>
            <a href={game.entryUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[#e6e0ef] px-3 py-2 text-xs font-semibold text-[#6654a6] hover:bg-[#f8f6fb]">{gameText(language, "openGame")} ↗</a>
          </header>
          <div className="bg-[#f4f2f7] p-2 sm:p-4">
            <iframe
              title={game.name}
              src={game.entryUrl}
              sandbox="allow-scripts allow-forms allow-pointer-lock"
              allow="fullscreen; gamepad"
              allowFullScreen
              referrerPolicy="no-referrer"
              className="h-[min(72vh,760px)] min-h-[420px] w-full rounded-xl border-0 bg-white shadow-inner"
            />
          </div>
        </section>
      </>
    );
  }
  if (!sampleGame && !remoteLookupDone) return <div role="status" className="grid min-h-[40vh] place-items-center text-sm text-[#736b83]"><LoaderCircle className="animate-spin" size={24} /><span className="sr-only"><LocalizedText>Loading…</LocalizedText></span></div>;
  if (remoteLookupDone && !sampleGame) return <Navigate to="/student/games" replace />;
  return (
    <>
      <Link to="/student/games" className="back-link">
        <ChevronLeft size={17} /><LocalizedText> All games
      </LocalizedText></Link>
      <div className="game-play-card">
        <div className={`game-play-art ${game.color}`}>
          <span><LocalizedText>{game.icon}</LocalizedText></span>
          <small><LocalizedText>{game.name}</LocalizedText></small>
        </div>
        <div className="game-play-content">
          <span className="eyebrow">
            <LocalizedText>{game.category.toUpperCase()}</LocalizedText><LocalizedText> · </LocalizedText><LocalizedText>{game.time.toUpperCase()}</LocalizedText>
          </span>
          <h1>
            <LocalizedText>{result
              ? answer === game.correct
                ? "Brilliant thinking!"
                : "Great try! Keep exploring."
              : game.name}</LocalizedText>
          </h1>
          <p>
            <LocalizedText>{result
              ? answer === game.correct
                ? "That is exactly right. Every little challenge helps your brain grow."
                : `The right answer was ${game.answers[game.correct]}. Give it another try whenever you like!`
              : game.detail}</LocalizedText>
          </p>
          {!result ? (
            <>
              <div className="game-question">
                <span><LocalizedText>QUICK CHALLENGE</LocalizedText></span>
                <h2><LocalizedText>{game.question}</LocalizedText></h2>
              </div>
              <div className="answer-options">
                {game.answers.map((option, index) => (
                  <button
                    onClick={() => setAnswer(index)}
                    className={answer === index ? "selected" : ""}
                    key={`${option}-${index}`}>
                    <i><LocalizedText>{String.fromCharCode(65 + index)}</LocalizedText></i>
                    <LocalizedText>{option}</LocalizedText>
                    {answer === index && <Check size={16} />}
                  </button>
                ))}
              </div>
              <Button
                onClick={submit}
                disabled={answer === null}
                icon={ArrowRight}><LocalizedText>
                Check my answer
              </LocalizedText></Button>
            </>
          ) : (
            <>
              <div
                className={`game-result ${answer === game.correct ? "correct" : "incorrect"}`}>
                <span>
                  {answer === game.correct ? <CheckCircle2 /> : <Lightbulb />}
                </span>
                <b>
                  <LocalizedText>{answer === game.correct
                    ? "+15 XP · You got it!"
                    : "You learned something new!"}</LocalizedText>
                </b>
              </div>
              <Button onClick={restart} icon={ArrowRight}><LocalizedText>
                Play again
              </LocalizedText></Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function StudentQuizzes() {
  return (
    <>
      <PageTitle
        eyebrow="QUICK CHECK-IN"
        title="Show what you know."
        description="A few friendly questions help you see how much you have learned."
      />
      <div className="quiz-list-card">
        <div className="quiz-list-visual"><LocalizedText>½</LocalizedText></div>
        <div>
          <span className="tiny-tag"><LocalizedText>MATHEMATICS · GRADE 5</LocalizedText></span>
          <h2><LocalizedText>Understanding Fractions</LocalizedText></h2>
          <p><LocalizedText>
            Practice equal parts, everyday examples, and fraction comparisons.
          </LocalizedText></p>
          <div className="quiz-meta">
            <span>
              <CircleHelp size={15} /><LocalizedText> 4 sample questions
            </LocalizedText></span>
            <span>
              <Clock3 size={15} /><LocalizedText> About 4 min
            </LocalizedText></span>
            <span>
              <Star size={15} /><LocalizedText> Earn up to 40 XP
            </LocalizedText></span>
          </div>
        </div>
        <Button to="/student/quizzes/fractions" icon={ArrowRight}><LocalizedText>
          Start quiz
        </LocalizedText></Button>
      </div>
      <div className="quiz-note">
        <Sparkles />
        <span>
          <b><LocalizedText>Demo quiz</LocalizedText></b>
          <small><LocalizedText>
            Your answers and results are sample learning data saved just for
            this visit.
          </LocalizedText></small>
        </span>
      </div>
    </>
  );
}

export function StudentQuiz() {
  const { addXp } = useApp();
  return <QuizFlow addXp={addXp} />;
}

export function StudentProgress() {
  const { xp, streak } = useApp();
  return (
    <>
      <PageTitle
        eyebrow="LOOK HOW FAR YOU'VE COME"
        title="Your progress is growing."
        description="Every curious moment adds up to something wonderful."
      />
      <div className="progress-overview">
        <div className="progress-overview-card xp-overview">
          <span><LocalizedText>✦</LocalizedText></span>
          <small><LocalizedText>YOUR TOTAL POINTS</LocalizedText></small>
          <b>
            <LocalizedText>{xp}</LocalizedText> <i><LocalizedText>XP</LocalizedText></i>
          </b>
          <p><LocalizedText>Only 80 XP to your next level!</LocalizedText></p>
          <div className="progress-track">
            <i style={{ width: `${(xp % 500) / 5}%` }} />
          </div>
        </div>
        <div className="progress-overview-card streak-overview">
          <span><LocalizedText>🔥</LocalizedText></span>
          <small><LocalizedText>YOUR LEARNING STREAK</LocalizedText></small>
          <b>
            <LocalizedText>{streak}</LocalizedText> <i><LocalizedText>days</LocalizedText></i>
          </b>
          <p><LocalizedText>You're building a lovely habit.</LocalizedText></p>
          <div className="streak-dots">
            {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
              <span
                className={index < 4 ? "complete" : ""}
                key={`${day}-${index}`}>
                <LocalizedText>{index < 4 ? "✓" : day}</LocalizedText>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="content-panel activity-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow"><LocalizedText>THIS WEEK</LocalizedText></span>
            <h2><LocalizedText>Your learning activity</LocalizedText></h2>
          </div>
          <span className="soft-badge"><LocalizedText>Last 7 days</LocalizedText></span>
        </div>
        <div className="activity-chart">
          {[
            ["Mon", 42],
            ["Tue", 68],
            ["Wed", 51],
            ["Thu", 80],
            ["Fri", 39],
            ["Sat", 61],
            ["Sun", 27],
          ].map(([day, height]) => (
            <div className="activity-column" key={day}>
              <span style={{ height: `${height}%` }} />
              <small><LocalizedText>{day}</LocalizedText></small>
            </div>
          ))}
        </div>
      </div>
      <div className="progress-achievements">
        <span className="mini-icon gold">
          <Award />
        </span>
        <span>
          <b><LocalizedText>18 lessons completed</LocalizedText></b>
          <small><LocalizedText>You have explored 5 subjects this month.</LocalizedText></small>
        </span>
        <Link className="text-link" to="/student/achievements"><LocalizedText>
          View achievements </LocalizedText><ArrowRight size={15} />
        </Link>
      </div>
    </>
  );
}

export function StudentAchievements() {
  const badges = [
    ["🌱", "Curious Explorer", "Finished 5 new lessons", true],
    ["🔥", "On a Roll", "Kept a 5-day learning streak", true],
    ["🧮", "Number Ninja", "Completed a math quiz", true],
    ["📚", "Book Buddy", "Read 10 learning stories", false],
    ["🧠", "Brain Builder", "Tried 5 learning games", false],
    ["🌎", "World Wanderer", "Explored 3 new subjects", false],
  ];
  return (
    <>
      <PageTitle
        eyebrow="YOUR LITTLE WINS"
        title="Look at all you have done."
        description="Each badge is a little reminder of your effort and curiosity."
      />
      <div className="achievement-summary">
        <span><LocalizedText>🏆</LocalizedText></span>
        <div>
          <b><LocalizedText>3 badges earned</LocalizedText></b>
          <small><LocalizedText>Keep exploring to collect your next one!</LocalizedText></small>
        </div>
        <div className="achievement-meter">
          <i style={{ width: "50%" }} />
        </div>
      </div>
      <div className="achievement-grid">
        {badges.map(([icon, name, detail, earned]) => (
          <article
            className={`achievement-card ${earned ? "earned" : "locked"}`}
            key={name}>
            <span className="achievement-icon"><LocalizedText>{icon}</LocalizedText></span>
            <h3><LocalizedText>{name}</LocalizedText></h3>
            <p><LocalizedText>{detail}</LocalizedText></p>
            <span className="achievement-status">
              <LocalizedText>{earned ? "✦ Earned" : "Keep learning"}</LocalizedText>
            </span>
          </article>
        ))}
      </div>
    </>
  );
}

export function StudentNotifications() {
  return (
    <>
      <PageTitle
        eyebrow="A FEW HAPPY UPDATES"
        title="Your notifications."
        description="Little nudges and good news from your learning space."
        actions={
          <Button
            variant="quiet"
            size="small"
            onClick={(event) => {
              event.currentTarget
                .closest(".page-title-row")
                .nextElementSibling?.querySelectorAll(".notification-unread")
                .forEach((item) =>
                  item.classList.remove("notification-unread"),
                );
            }}><LocalizedText>
            Mark all read
          </LocalizedText></Button>
        }
      />
      <div className="notification-list">
        {[
          [
            "🎉",
            "A new badge is yours!",
            "You earned Curious Explorer for finishing 5 new lessons.",
            "Today · 9:20 AM",
            true,
          ],
          [
            "⭐",
            "You reached 400 XP!",
            "A lovely milestone. Your next level is getting closer.",
            "Yesterday · 4:18 PM",
            true,
          ],
          [
            "📘",
            "Ready for your next lesson?",
            "Pick up Understanding Fractions right where you left off.",
            "Monday · 10:02 AM",
            false,
          ],
        ].map(([icon, title, body, time, unread]) => (
          <article
            className={`notification-item ${unread ? "notification-unread" : ""}`}
            key={title}>
            <span className="notification-emoji"><LocalizedText>{icon}</LocalizedText></span>
            <div>
              <h3><LocalizedText>{title}</LocalizedText></h3>
              <p><LocalizedText>{body}</LocalizedText></p>
              <small><LocalizedText>{time}</LocalizedText></small>
            </div>
            <span className="notification-marker" />
          </article>
        ))}
      </div>
    </>
  );
}

export function StudentProfile() {
  const { user, signIn } = useApp();
  const [saved, setSaved] = useState(false);
  return (
    <>
      <PageTitle
        eyebrow="THIS IS YOUR SPACE"
        title="Your learner profile."
        description="A few details that make your learning experience feel like yours."
      />
      <form
        className="profile-form form-card"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          signIn({ ...user, name: data.get("name"), grade: data.get("grade") });
          setSaved(true);
          window.setTimeout(() => setSaved(false), 2500);
        }}>
        <div className="profile-avatar-large">
          <LocalizedText>{(user?.name || "M").slice(0, 1)}</LocalizedText>
        </div>
        <div className="profile-form-grid">
          <Field
            label="Full name"
            name="name"
            placeholder="Your name"
            required
            defaultValue={user?.name || "Mina Rahimi"}
          />
          <Field
            label="Email address"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
            defaultValue={user?.email || "mina@example.demo"}
          />
          <label className="field-label"><LocalizedText>
            Your grade
            </LocalizedText><select name="grade" defaultValue={user?.grade || "Grade 5"}>
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index}><LocalizedText>Grade </LocalizedText><LocalizedText>{index + 1}</LocalizedText></option>
              ))}
            </select>
          </label>
          <label className="field-label"><LocalizedText>
            Learning style
            </LocalizedText><select defaultValue="A little bit of everything">
              <option><LocalizedText>A little bit of everything</LocalizedText></option>
              <option><LocalizedText>Short lessons</LocalizedText></option>
              <option><LocalizedText>Games and quizzes</LocalizedText></option>
            </select>
          </label>
        </div>
        {saved && (
          <div className="success-box">
            <CheckCircle2 /><LocalizedText> Your learner details were updated.
          </LocalizedText></div>
        )}
        <Button type="submit" icon={Check}><LocalizedText>
          Save profile
        </LocalizedText></Button>
      </form>
    </>
  );
}

function SettingsSwitch({checked,onChange,label}) {
  return <button type="button" className={checked?"settings-switch is-on":"settings-switch"} role="switch" aria-checked={checked} aria-label={label} onClick={()=>onChange(!checked)}><span/></button>;
}
function SettingsRow({icon:Icon,title,description,tone="blue",control}) {
  return <div className="settings-row settings-row-new"><span className={"settings-icon "+tone}><Icon size={19}/></span>
    <div className="settings-row-copy"><b><LocalizedText>{title}</LocalizedText></b><small><LocalizedText>{description}</LocalizedText></small></div><div className="settings-row-control">{control}</div></div>;
}
export function StudentSettings() {
  const {signOut,user}=useApp();
  const defaults={reminders:true,sound:true,calmMotion:false,weeklySummary:true};
  const [preferences,setPreferences]=useState(()=>{try{return {...defaults,...JSON.parse(window.localStorage.getItem("little-academy-settings")||"{}")};}catch{return defaults;}});
  const update=(key,value)=>setPreferences((current)=>{const next={...current,[key]:value};window.localStorage.setItem("little-academy-settings",JSON.stringify(next));return next;});
  const select=(label,value,options)=><select aria-label={label} defaultValue={value}>{options.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>;
  return <div className="settings-page"><PageTitle eyebrow="YOUR LEARNING SPACE" title="Make it feel like you." description="Set up your language, learning rhythm, and how Little Academy feels on your device."/>
    <div className="settings-account-card"><div className="settings-account-avatar">{(user?.name||"L").slice(0,1).toUpperCase()}</div>
      <div className="settings-account-copy"><span><LocalizedText>STUDENT ACCOUNT</LocalizedText></span><b>{user?.name||"Little Academy learner"}</b><small>{user?.email||"Your profile is saved on this device"}</small></div>
      <Link to="/student/profile" className="settings-account-link"><LocalizedText>Edit profile</LocalizedText><ChevronRight size={16}/></Link></div>
    <div className="settings-sections">
      <section className="settings-card"><div className="settings-section-heading"><span><Globe2 size={18}/></span><div><h2><LocalizedText>Language and learning</LocalizedText></h2><p><LocalizedText>Choose the way you learn each day.</LocalizedText></p></div></div>
        <SettingsRow icon={Languages} title="Website language" description="Use Little Academy in your preferred language." control={<LanguagePicker/>}/>
        <SettingsRow icon={Target} title="Daily learning goal" description="Pick a small goal that fits your routine." tone="gold" control={select("Daily learning goal","20",[["10","10 minutes"],["20","20 minutes"],["30","30 minutes"]])}/>
        <SettingsRow icon={BookOpen} title="Reading text size" description="Make lesson and book text comfortable to read." tone="lavender" control={select("Reading text size","normal",[["normal","Standard"],["large","Large"],["larger","Extra large"]])}/>
      </section>
      <section className="settings-card"><div className="settings-section-heading"><span><Bell size={18}/></span><div><h2><LocalizedText>Reminders and sound</LocalizedText></h2><p><LocalizedText>Choose which gentle nudges you would like.</LocalizedText></p></div></div>
        <SettingsRow icon={Bell} title="Learning reminders" description="Keep a friendly reminder for your study time." tone="gold" control={<SettingsSwitch checked={preferences.reminders} onChange={(v)=>update("reminders",v)} label="Learning reminders"/>}/>
        <SettingsRow icon={Sparkles} title="Game sounds" description="Play small sounds during learning games." tone="peach" control={<SettingsSwitch checked={preferences.sound} onChange={(v)=>update("sound",v)} label="Game sounds"/>}/>
        <SettingsRow icon={Heart} title="Weekly learning note" description="See a short summary of your learning week." tone="lavender" control={<SettingsSwitch checked={preferences.weeklySummary} onChange={(v)=>update("weeklySummary",v)} label="Weekly learning note"/>}/>
        <SettingsRow icon={Monitor} title="Reduce animations" description="Use calmer movement across the website." control={<SettingsSwitch checked={preferences.calmMotion} onChange={(v)=>update("calmMotion",v)} label="Reduce animations"/>}/>
      </section>
      <section className="settings-card settings-security-card"><div className="settings-section-heading"><span><ShieldCheck size={18}/></span><div><h2><LocalizedText>Account and privacy</LocalizedText></h2><p><LocalizedText>Manage your account and keep your learning space yours.</LocalizedText></p></div></div>
        <Link to="/forgot-password" className="settings-action-row"><span className="settings-icon peach"><LockKeyhole size={19}/></span><span><b><LocalizedText>Password and sign-in</LocalizedText></b><small><LocalizedText>Open the password recovery page.</LocalizedText></small></span><ChevronRight size={17}/></Link>
        <button type="button" className="settings-action-row settings-logout" onClick={()=>{signOut();window.location.href="/login";}}><span className="settings-icon lavender"><LogIn size={19}/></span><span><b><LocalizedText>Sign out</LocalizedText></b><small><LocalizedText>Leave this account on the current device.</LocalizedText></small></span><ArrowRight size={17}/></button>
      </section>
    </div>
  </div>;
}
