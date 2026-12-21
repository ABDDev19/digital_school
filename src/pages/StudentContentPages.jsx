import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Calculator, ChevronRight, FlaskConical, Gamepad2, Globe2, LoaderCircle, Monitor } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import { usePublicContent, usePublicContentItem } from "../lib/usePublicContent.js";
import { gameText } from "../lib/gameCopy.js";

function titleOf(item) {
  return item?.translation?.title || item?.slug || "";
}

function summaryOf(item) {
  return item?.translation?.summary || "";
}

function gradeOf(item) {
  return item?.subject?.grade || item?.game?.grade || "All grades";
}

function matchesGrade(item, grade) {
  const itemGrade = gradeOf(item);
  return !grade || grade === "All grades" || itemGrade === "All grades" || itemGrade === grade;
}

function LoadingState({ language }) {
  return <div role="status" className="flex items-center gap-2 rounded-xl border border-[#e8e5de] bg-white px-4 py-8 text-sm text-[#746f66]"><LoaderCircle className="animate-spin" size={17} />{gameText(language, "loadingContent")}</div>;
}

function EmptyState({ language, message, to, linkLabel }) {
  return <div className="rounded-xl border border-dashed border-[#d9d5cc] bg-[#faf9f6] px-5 py-8 text-sm text-[#706a61]">
    <p className="m-0">{message}</p>
    {to && <Link to={to} className="mt-4 inline-flex items-center gap-2 font-semibold text-[#514483] hover:text-[#34295f]">{linkLabel}<ArrowRight size={15} /></Link>}
  </div>;
}

function GradeSelect({ value, onChange, language }) {
  return <label className="flex items-center gap-2 text-sm text-[#68635b]">
    <span>{gameText(language, "gradeLabel")}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-[#dedbd4] bg-white px-3 py-2 text-sm text-[#34312d] outline-none focus:border-[#76699d]">
      {["All grades", ...Array.from({ length: 12 }, (_, index) => `Grade ${index + 1}`)].map((grade) => <option key={grade} value={grade}>{grade === "All grades" ? gameText(language, "allGrades") : grade}</option>)}
    </select>
  </label>;
}

function SectionHeading({ eyebrow, title, link, to }) {
  return <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div><p className="m-0 text-[11px] font-bold uppercase tracking-[.14em] text-[#837b6e]">{eyebrow}</p><h2 className="mb-0 mt-1 text-xl font-bold tracking-tight text-[#302d28]">{title}</h2></div>
    {to && <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-[#514483] hover:text-[#34295f]">{link}<ArrowRight size={15} /></Link>}
  </div>;
}

function gameIcon(item) {
  const subject = `${item.game?.subject || item.game?.category || ""}`.toLowerCase();
  if (/math|algebra|number|ریاضی|رياضيات|ریاض/.test(subject)) return Calculator;
  if (/science|biology|physics|chemistry|علوم|ساینس/.test(subject)) return FlaskConical;
  if (/geography|world|history|جغراف|تاریخ|نړۍ/.test(subject)) return Globe2;
  if (/computer|coding|technology|کمپیوټر|ټکنال/.test(subject)) return Monitor;
  return Gamepad2;
}

function gameTone(item) {
  const subject = `${item.game?.subject || item.game?.category || ""}`.toLowerCase();
  if (/math|number/.test(subject)) return "bg-[#e8eee7] text-[#526c57]";
  if (/science|biology|physics|chemistry/.test(subject)) return "bg-[#e5edf0] text-[#4c6c79]";
  if (/geography|world|history/.test(subject)) return "bg-[#f0e8da] text-[#806948]";
  if (/computer|coding|technology/.test(subject)) return "bg-[#eae6ef] text-[#6b5a80]";
  return "bg-[#f1e9df] text-[#765f4d]";
}

function GameCard({ item, language }) {
  const Icon = gameIcon(item);
  return <Link to={`/student/games/${item.slug}`} className="group w-[218px] shrink-0 overflow-hidden rounded-xl border border-[#e4e1da] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#bcb5cd] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#76699d] sm:w-[238px]">
    <div className={`relative grid aspect-[16/10] place-items-center ${gameTone(item)}`}>
      <Icon size={42} strokeWidth={1.5} aria-hidden="true" />
      <span className="absolute bottom-2.5 start-3 rounded-full bg-white/85 px-2 py-1 text-[10px] font-semibold text-[#504a41]">{gradeOf(item)}</span>
      <span className="absolute bottom-2.5 end-3 text-[10px] font-bold uppercase tracking-wide">{item.game?.subject || item.game?.category || gameText(language, "schoolGame")}</span>
    </div>
    <div className="p-3.5"><h3 className="m-0 truncate text-sm font-bold text-[#302d28]">{titleOf(item)}</h3><p className="mb-3 mt-1.5 line-clamp-2 min-h-10 text-xs leading-5 text-[#716c63]">{summaryOf(item) || gameText(language, "noGameDescription")}</p><span className="inline-flex items-center gap-1 text-xs font-semibold text-[#514483]">{gameText(language, "playNow")}<ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" /></span></div>
  </Link>;
}

function GameShelf({ title, items, language }) {
  if (!items.length) return null;
  return <section className="min-w-0">
    <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="m-0 text-lg font-bold text-[#302d28]">{title}</h2><span className="text-xs text-[#817b72]">{items.length}</span></div>
    <div className="flex gap-3 overflow-x-auto pb-3 [scrollbar-color:#c8c2b7_transparent] [scrollbar-width:thin]">{items.map((item) => <GameCard key={item.id} item={item} language={language} />)}</div>
  </section>;
}

function FeaturedGame({ item, language }) {
  const Icon = gameIcon(item);
  return <section className="grid overflow-hidden rounded-2xl border border-[#393344] bg-[#302b38] text-white md:grid-cols-[1.1fr_.9fr]">
    <div className="flex flex-col items-start justify-center p-5 sm:p-7"><p className="m-0 text-[11px] font-bold uppercase tracking-[.15em] text-[#c9bddf]">{gameText(language, "spotlight")}</p><p className="mb-0 mt-3 text-xs font-semibold uppercase tracking-wide text-[#d7d0e0]">{item.game?.subject || item.game?.category || gameText(language, "schoolGame")} · {gradeOf(item)}</p><h2 className="mb-0 mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{titleOf(item)}</h2>{summaryOf(item) && <p className="mb-0 mt-2 max-w-xl text-sm leading-6 text-[#ded9e5]">{summaryOf(item)}</p>}<Link to={`/student/games/${item.slug}`} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-[#302b38] hover:bg-[#f0edf4]">{gameText(language, "playNow")}<ArrowRight size={16} /></Link></div>
    <div className={`relative hidden min-h-56 items-center justify-center border-s border-white/10 md:flex ${gameTone(item)}`}><span className="grid size-28 place-items-center rounded-2xl border border-current/15 bg-white/45"><Icon size={58} strokeWidth={1.3} aria-hidden="true" /></span></div>
  </section>;
}

function SubjectCard({ item, language }) {
  return <Link to={`/student/subjects/${item.slug}`} className="group flex items-start gap-4 rounded-xl border border-[#e6e3dc] bg-white p-4 transition-colors hover:border-[#bcb5cd] hover:bg-[#fdfcff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#76699d]">
    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#f0eee8] text-[#655d52]"><BookOpen size={19} /></span>
    <span className="min-w-0 flex-1"><span className="text-[11px] font-semibold uppercase tracking-wide text-[#817a70]">{gradeOf(item)}</span><span className="mt-1 block font-bold text-[#302d28]">{titleOf(item)}</span><span className="mt-1 block line-clamp-2 text-sm leading-5 text-[#716c63]">{summaryOf(item)}</span></span>
    <ChevronRight size={17} className="mt-1 shrink-0 text-[#8c867c] transition-transform group-hover:translate-x-0.5" />
  </Link>;
}

function CurriculumRows({ items, language, emptyMessage, prefix }) {
  return items.length ? <div className="divide-y divide-[#ece9e3] rounded-xl border border-[#e6e3dc] bg-white">
    {items.map((item, index) => <Link key={item.id} to={`/student/${prefix}/${item.slug}`} className="group flex items-center gap-4 px-4 py-4 first:rounded-t-xl last:rounded-b-xl hover:bg-[#faf9f6]">
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#dedbd4] text-xs font-semibold text-[#6f695f]">{String(index + 1).padStart(2, "0")}</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold text-[#302d28]">{titleOf(item)}</span><span className="mt-1 block line-clamp-2 text-sm text-[#716c63]">{summaryOf(item)}</span></span>
      <ChevronRight size={17} className="shrink-0 text-[#817b72] transition-transform group-hover:translate-x-0.5" />
    </Link>)}
  </div> : <p className="rounded-xl border border-dashed border-[#d9d5cc] bg-[#faf9f6] px-5 py-8 text-sm text-[#706a61]">{emptyMessage}</p>;
}

export function StudentDashboard() {
  const { user, language } = useApp();
  const grade = user?.grade || "All grades";
  const firstName = user?.name?.trim().split(/\s+/)[0] || gameText(language, "studentFallback");
  const locale = language === "fa" ? "fa-AF" : language === "ps" ? "ps-AF" : "en-AF";
  const today = new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(new Date());
  const { items: allGames, loading: gamesLoading } = usePublicContent("GAME", language, 100);
  const { items: allSubjects, loading: subjectsLoading } = usePublicContent("SUBJECT", language, 100);
  const games = useMemo(() => allGames.filter((item) => item.game?.entryUrl && matchesGrade(item, grade)).slice(0, 4), [allGames, grade]);
  const subjects = useMemo(() => allSubjects.filter((item) => matchesGrade(item, grade)).slice(0, 6), [allSubjects, grade]);

  return <div className="mx-auto max-w-6xl space-y-9 px-4 py-5 sm:px-7 sm:py-7">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e3dc] pb-5">
      <div><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{today}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{gameText(language, "welcomeBack")}, {firstName}</h1><p className="mb-0 mt-2 text-sm text-[#706a61]">{gameText(language, "dashboardIntro")}</p></div>
      <span className="rounded-full border border-[#dedbd4] bg-white px-3 py-1.5 text-xs font-semibold text-[#68635b]">{grade === "All grades" ? gameText(language, "allGrades") : grade}</span>
    </header>

    <section>
      <SectionHeading eyebrow={gameText(language, "gameLibraryEyebrow")} title={gameText(language, "dashboardGamesIntro")} link={gameText(language, "viewAllGames")} to="/student/games" />
      {gamesLoading ? <LoadingState language={language} /> : games.length ? <div className="flex gap-3 overflow-x-auto pb-3 [scrollbar-color:#c8c2b7_transparent] [scrollbar-width:thin]">{games.map((item) => <GameCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedGames")} to="/student/games" linkLabel={gameText(language, "viewAllGames")} />}
    </section>

    <section>
      <SectionHeading eyebrow={gameText(language, "subjectsEyebrow")} title={gameText(language, "subjectsTitle")} link={gameText(language, "viewAllSubjects")} to="/student/subjects" />
      {subjectsLoading ? <LoadingState language={language} /> : subjects.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{subjects.map((item) => <SubjectCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedSubjects")} />}
    </section>
  </div>;
}

export function StudentLearning() {
  const { user, language } = useApp();
  const [grade, setGrade] = useState(user?.grade || "All grades");
  const { items, loading } = usePublicContent("SUBJECT", language, 100);
  const subjects = useMemo(() => items.filter((item) => matchesGrade(item, grade)), [items, grade]);
  return <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e3dc] pb-5"><div><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{gameText(language, "subjectsEyebrow")}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{gameText(language, "learningPathTitle")}</h1><p className="mb-0 mt-2 text-sm text-[#706a61]">{gameText(language, "learningPathIntro")}</p></div><GradeSelect value={grade} onChange={setGrade} language={language} /></header>
    {loading ? <LoadingState language={language} /> : subjects.length ? <div className="grid gap-3 md:grid-cols-2">{subjects.map((item) => <SubjectCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedSubjects")} />}
  </div>;
}

export function StudentSubjects() {
  const { language } = useApp();
  const { items, loading } = usePublicContent("SUBJECT", language, 100);
  return <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
    <header className="border-b border-[#e6e3dc] pb-5"><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{gameText(language, "subjectsEyebrow")}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{gameText(language, "subjectsTitle")}</h1><p className="mb-0 mt-2 text-sm text-[#706a61]">{gameText(language, "subjectsIntro")}</p></header>
    {loading ? <LoadingState language={language} /> : items.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <SubjectCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedSubjects")} />}
  </div>;
}

export function StudentSubject() {
  const { subjectSlug } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(subjectSlug, language);
  if (loading) return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7"><LoadingState language={language} /></div>;
  if (!item || item.type !== "SUBJECT") return <Navigate to="/student/subjects" replace />;
  const chapters = (item.children || []).filter((child) => child.type === "CHAPTER");
  return <div className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
    <Link to={item.parent?.slug ? `/student/subjects/${item.parent.slug}` : "/student/subjects"} className="inline-flex items-center gap-2 text-sm font-semibold text-[#514483]"><ArrowLeft size={16} />{gameText(language, "viewAllSubjects")}</Link>
    <header className="rounded-xl border border-[#e6e3dc] bg-white p-5 sm:p-7"><span className="text-xs font-semibold uppercase tracking-wide text-[#817b72]">{gradeOf(item)}</span><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{titleOf(item)}</h1>{summaryOf(item) && <p className="mb-0 mt-3 max-w-2xl leading-7 text-[#706a61]">{summaryOf(item)}</p>}</header>
    <section><SectionHeading eyebrow={gameText(language, "curriculumEyebrow")} title={gameText(language, "chaptersTitle")} />{chapters.length ? <CurriculumRows items={chapters} language={language} emptyMessage={gameText(language, "noPublishedChapters")} prefix="chapters" /> : <EmptyState language={language} message={gameText(language, "noPublishedChapters")} />}</section>
  </div>;
}

export function StudentChapter() {
  const { chapterSlug } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(chapterSlug, language);
  if (loading) return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7"><LoadingState language={language} /></div>;
  if (!item || item.type !== "CHAPTER") return <Navigate to="/student/subjects" replace />;
  const lessons = (item.children || []).filter((child) => child.type === "LESSON");
  return <div className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
    <Link to="/student/subjects" className="inline-flex items-center gap-2 text-sm font-semibold text-[#514483]"><ArrowLeft size={16} />{gameText(language, "viewAllSubjects")}</Link>
    <header className="border-b border-[#e6e3dc] pb-5"><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{gameText(language, "chapterLabel")}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{titleOf(item)}</h1>{summaryOf(item) && <p className="mb-0 mt-2 max-w-2xl leading-7 text-[#706a61]">{summaryOf(item)}</p>}</header>
    <section><SectionHeading eyebrow={gameText(language, "curriculumEyebrow")} title={gameText(language, "lessonsTitle")} />{lessons.length ? <CurriculumRows items={lessons} language={language} emptyMessage={gameText(language, "noPublishedLessons")} prefix="lessons" /> : <EmptyState language={language} message={gameText(language, "noPublishedLessons")} />}</section>
  </div>;
}

export function StudentLesson() {
  const { lessonSlug } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(lessonSlug, language);
  if (loading) return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7"><LoadingState language={language} /></div>;
  if (!item || item.type !== "LESSON") return <Navigate to="/student/subjects" replace />;
  const bodyText = typeof item.translation?.body?.text === "string" ? item.translation.body.text : summaryOf(item);
  return <article className="mx-auto max-w-4xl px-4 py-5 sm:px-7 sm:py-7">
    <Link to={item.parent?.slug ? `/student/chapters/${item.parent.slug}` : "/student/subjects"} className="inline-flex items-center gap-2 text-sm font-semibold text-[#514483]"><ArrowLeft size={16} />{gameText(language, "backToChapter")}</Link>
    <header className="mt-5 border-b border-[#e6e3dc] pb-5"><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{gameText(language, "lessonLabel")}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{titleOf(item)}</h1>{summaryOf(item) && <p className="mb-0 mt-3 text-lg leading-8 text-[#655f56]">{summaryOf(item)}</p>}</header>
    <div className="prose prose-stone mt-6 max-w-none text-[#514d45]">{bodyText ? bodyText.split(/\n{2,}/).map((paragraph, index) => <p key={index} className="leading-8">{paragraph}</p>) : <EmptyState language={language} message={gameText(language, "lessonContentPending")} />}</div>
  </article>;
}

export function StudentGames() {
  const { language, user } = useApp();
  const { items, loading } = usePublicContent("GAME", language, 100);
  const [category, setCategory] = useState("All games");
  const grade = user?.grade || "All grades";
  const games = useMemo(() => items.filter((item) => item.game?.entryUrl && matchesGrade(item, grade)), [grade, items]);
  const categories = useMemo(() => ["All games", ...new Set(games.map((item) => item.game.subject || item.game.category).filter(Boolean))], [games]);
  const filtered = category === "All games" ? games : games.filter((item) => (item.game.subject || item.game.category) === category);
  const shelves = useMemo(() => {
    const grouped = new Map();
    for (const item of filtered) {
      const shelf = item.game.subject || item.game.category || gameText(language, "schoolGame");
      grouped.set(shelf, [...(grouped.get(shelf) || []), item]);
    }
    return [...grouped.entries()];
  }, [filtered, language]);
  const featured = games.find((item) => item.isFeatured) || games[0];
  return <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-7 sm:py-7">
    <header className="border-b border-[#e6e3dc] pb-5"><p className="m-0 text-xs font-semibold uppercase tracking-[.14em] text-[#817b72]">{gameText(language, "gameLibraryEyebrow")}</p><h1 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-[#302d28]">{gameText(language, "title")}</h1><p className="mb-0 mt-2 text-sm text-[#706a61]">{gameText(language, "gameLibraryIntro")}</p></header>
    {loading ? <LoadingState language={language} /> : games.length ? <>
      {featured && <FeaturedGame item={featured} language={language} />}
      <div className="flex flex-wrap gap-2" aria-label={gameText(language, "browseBySubject")}>{categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${category === item ? "border-[#514483] bg-[#514483] text-white" : "border-[#dedbd4] bg-white text-[#68635b] hover:border-[#aaa1bd]"}`}>{item === "All games" ? gameText(language, "allGames") : item}</button>)}</div>
      <div className="space-y-7">{shelves.map(([name, items]) => <GameShelf key={name} title={name} items={items} language={language} />)}</div>
    </> : <EmptyState language={language} message={gameText(language, "noPublishedGames")} />}
  </div>;
}

export function StudentGame() {
  const { gameSlug } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(gameSlug, language);
  if (loading) return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-7"><LoadingState language={language} /></div>;
  if (!item || item.type !== "GAME" || !item.game?.entryUrl) return <Navigate to="/student/games" replace />;
  return <div className="mx-auto max-w-6xl space-y-4 px-4 py-5 sm:px-7 sm:py-7">
    <Link to="/student/games" className="inline-flex items-center gap-2 text-sm font-semibold text-[#514483]"><ArrowLeft size={16} />{gameText(language, "viewAllGames")}</Link>
    <section className="overflow-hidden rounded-xl border border-[#e6e3dc] bg-white">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ece9e3] p-4 sm:p-5"><div><p className="m-0 text-xs font-semibold uppercase tracking-wide text-[#817b72]">{item.game.subject || item.game.category || gameText(language, "schoolGame")} · {gradeOf(item)}</p><h1 className="mb-0 mt-1 text-2xl font-bold text-[#302d28]">{titleOf(item)}</h1>{summaryOf(item) && <p className="mb-0 mt-2 text-sm text-[#706a61]">{summaryOf(item)}</p>}</div><a href={item.game.entryUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[#dedbd4] px-3 py-2 text-xs font-semibold text-[#514483] hover:bg-[#faf9f6]">{gameText(language, "openGame")} ↗</a></header>
      <div className="bg-[#f5f4f0] p-2 sm:p-4"><iframe title={titleOf(item)} src={item.game.entryUrl} sandbox="allow-scripts allow-forms allow-pointer-lock" allow="fullscreen; gamepad" allowFullScreen referrerPolicy="no-referrer" className="h-[min(72vh,760px)] min-h-[420px] w-full rounded-lg border-0 bg-white" /></div>
    </section>
  </div>;
}
