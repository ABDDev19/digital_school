import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Calculator, CheckCircle2, ChevronRight, FlaskConical, Gamepad2, Globe2, Loader2, Maximize2, Minimize2, Monitor, RotateCcw } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";
import AcademyLoader from "../components/AcademyLoader.jsx";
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
  if (!grade || grade === "All grades" || itemGrade === "All grades" || itemGrade === grade) return true;
  const selectedGrade = Number(grade.match(/\d+/)?.[0]);
  const minGrade = Number(item.game?.minGrade);
  const maxGrade = Number(item.game?.maxGrade);
  if (selectedGrade && minGrade && maxGrade) return selectedGrade >= minGrade && selectedGrade <= maxGrade;
  return false;
}

function LoadingState({ language }) {
  return <div className="rounded-2xl border border-[#d9eeeb] bg-white px-4 py-5"><AcademyLoader label={gameText(language, "loadingContent")} variant="inline" /></div>;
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
  const Icon=gameIcon(item);
  const image=item.game?.thumbnailUrl||item.game?.coverUrl||item.game?.imageUrl||item.thumbnailUrl||item.coverUrl;
  const externalOnly = item.game?.accessType === "EXTERNAL_LINK" && (item.game?.playingMethod !== "EMBEDDED" || !item.game?.embedUrl);
  return <Link to={"/student/games/"+item.slug} className="game-library-card group">
    <div className="game-library-art">{image?<img src={image} alt="" loading="lazy"/>:<div className={"game-library-art-fallback "+gameTone(item)}><Icon size={58} strokeWidth={1.45}/></div>}
      </div>
    <div className="game-library-card-body"><h3 title={titleOf(item)}>{titleOf(item)}</h3>
      {item.game?.accessType === "EXTERNAL_LINK" && <span className="game-library-external-label">{gameText(language, "externalEnglish")}</span>}
      <span className="game-library-play">{externalOnly ? gameText(language, "openExternalGame") : gameText(language,"playNow")}<ArrowRight size={15}/></span></div>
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
  const games = useMemo(() => allGames
    .filter((item) => item.game?.entryUrl && matchesGrade(item, grade))
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder || new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, 8), [allGames, grade]);
  const subjects = useMemo(() => allSubjects.filter((item) => matchesGrade(item, grade)).slice(0, 6), [allSubjects, grade]);

  return <div className="student-dashboard-page">
    <section className="student-dashboard-hero">
      <div className="student-dashboard-hero-copy">
        <span className="student-dashboard-date">{today}</span>
        <h1>{gameText(language, "welcomeBack")}, {firstName}!</h1>
        <p>{gameText(language, "dashboardIntro")}</p>
        <div className="student-dashboard-actions">
          <Link to="/student/games" className="student-dashboard-primary-action"><Gamepad2 size={17} />{gameText(language, "viewAllGames")}<ArrowRight size={16} /></Link>
          <span className="student-dashboard-grade">{grade === "All grades" ? gameText(language, "allGrades") : grade}</span>
        </div>
      </div>
      <div className="student-dashboard-art" aria-hidden="true">
        <span className="student-art-note student-art-note-a">Aa</span>
        <span className="student-art-note student-art-note-b">2 + 3</span>
        <span className="student-art-star student-art-star-a">✦</span>
        <span className="student-art-star student-art-star-b">✦</span>
        <div className="student-art-book"><BookOpen size={68} strokeWidth={1.45} /></div>
      </div>
    </section>

    <section className="student-dashboard-section student-dashboard-games">
      <SectionHeading eyebrow={gameText(language, "gameLibraryEyebrow")} title={gameText(language, "dashboardGamesIntro")} link={gameText(language, "viewAllGames")} to="/student/games" />
      {gamesLoading ? <LoadingState language={language} /> : games.length ? <div className="student-dashboard-game-grid">{games.map((item) => <GameCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedGames")} to="/student/games" linkLabel={gameText(language, "viewAllGames")} />}
    </section>

    <section className="student-dashboard-section student-dashboard-subjects">
      <SectionHeading eyebrow={gameText(language, "subjectsEyebrow")} title={gameText(language, "subjectsTitle")} link={gameText(language, "viewAllSubjects")} to="/student/subjects" />
      {subjectsLoading ? <LoadingState language={language} /> : subjects.length ? <div className="student-dashboard-subject-grid">{subjects.map((item) => <SubjectCard key={item.id} item={item} language={language} />)}</div> : <EmptyState language={language} message={gameText(language, "noPublishedSubjects")} />}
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
  const {language,user}=useApp();
  const {items,loading}=usePublicContent("GAME",language,100);
  const grade=user?.grade||"All grades";
  const games=useMemo(()=>items.filter((item)=>item.game?.entryUrl&&matchesGrade(item,grade)),[grade,items]);
  return <div className="game-library-page"><header className="game-library-heading"><div>
    <p>{gameText(language,"gameLibraryEyebrow")}</p><h1>{gameText(language,"title")}</h1><span>{gameText(language,"gameLibraryIntro")}</span>
  </div><div className="game-library-heading-mark" aria-hidden="true"><Gamepad2 size={30}/></div></header>
  {loading?<LoadingState language={language}/>:games.length?<div className="game-library-grid">{games.map((item)=><GameCard key={item.id} item={item} language={language}/>)}</div>:<EmptyState language={language} message={gameText(language,"noPublishedGames")}/>}</div>;
}


export function StudentGame() {
  const { gameSlug } = useParams();
  const { language } = useApp();
  const { item, loading } = usePublicContentItem(gameSlug, language);
  const playerRef = useRef(null);
  const [frameLoading, setFrameLoading] = useState(true);
  const [frameError, setFrameError] = useState(false);
  const [frameAttempt, setFrameAttempt] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);

  useEffect(() => {
    setFrameLoading(true);
    setFrameError(false);
    setFrameAttempt(0);
    setFullscreenError(false);
  }, [gameSlug]);

  useEffect(() => {
    if (!frameLoading) return undefined;
    const timeout = window.setTimeout(() => {
      setFrameLoading(false);
      setFrameError(true);
    }, 15000);
    return () => window.clearTimeout(timeout);
  }, [frameLoading, frameAttempt, gameSlug]);

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(document.fullscreenElement === playerRef.current);
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement === playerRef.current) await document.exitFullscreen();
      else await playerRef.current?.requestFullscreen();
    } catch {
      setFullscreenError(true);
    }
  };

  const retryGame = () => {
    setFrameError(false);
    setFrameLoading(true);
    setFrameAttempt((attempt) => attempt + 1);
  };

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-7"><LoadingState language={language} /></div>;
  if (!item || item.type !== "GAME" || !item.game?.entryUrl) return <Navigate to="/student/games" replace />;

  const isExternal = item.game.accessType === "EXTERNAL_LINK";
  const originalUrl = isExternal ? (item.game.originalUrl || item.game.entryUrl) : item.game.entryUrl;
  const embedUrl = isExternal ? item.game.embedUrl : item.game.entryUrl;
  let sameOriginEmbed = false;
  try { sameOriginEmbed = new URL(embedUrl).origin === window.location.origin; } catch { sameOriginEmbed = true; }
  const canEmbed = !isExternal || (item.game.playingMethod === "EMBEDDED" && !!embedUrl && !sameOriginEmbed);
  let sourceWebsite = "";
  try { sourceWebsite = new URL(originalUrl).hostname; } catch { sourceWebsite = item.game.provider || ""; }

  if (isExternal && !canEmbed) return <div className="student-game-external-screen">
    <Link to="/student/games" className="student-game-back"><ArrowLeft size={17} />{gameText(language, "viewAllGames")}</Link>
    <section className="student-game-external-card">
      <span className="student-game-external-icon"><Globe2 size={30} /></span>
      <span className="student-game-external-label">{gameText(language, "externalEnglish")}</span>
      <h1>{titleOf(item)}</h1>
      {(item.game.subject || item.game.category) && <p>{item.game.subject || item.game.category} · {gradeOf(item)}</p>}
      {sourceWebsite && <p>{gameText(language, "sourceWebsite")}: {sourceWebsite}</p>}
      {summaryOf(item) && <p className="student-game-external-summary">{summaryOf(item)}</p>}
      <div className="student-game-external-note">{item.game.embeddingPermissionStatus === "BLOCKED" ? gameText(language, "embeddingBlocked") : item.game.embeddingPermissionStatus === "ALLOWED" ? gameText(language, "embedNeedsApproval") : gameText(language, "embeddingNotVerified")}</div>
      <a href={originalUrl} target="_blank" rel="noopener noreferrer" className="student-game-action-primary">{gameText(language, "openOriginalGame")}<ArrowRight size={16} /></a>
    </section>
  </div>;

  return <div ref={playerRef} className="student-game-player-screen" role="region" aria-label={titleOf(item)}>
    <header className="student-game-player-topbar">
      <Link to="/student/games" className="student-game-back"><ArrowLeft size={17} /><span>{gameText(language, "viewAllGames")}</span></Link>
      <div className="student-game-player-title">
        <h1 title={titleOf(item)}>{titleOf(item)}</h1>
        <div className={frameLoading ? "student-game-player-status is-loading" : frameError ? "student-game-player-status has-error" : "student-game-player-status is-ready"} role="status" aria-live="polite">
          {frameLoading ? <><Loader2 size={14} className="student-game-spin" />{gameText(language, "iframeLoading")}</> : frameError ? gameText(language, "iframeUnavailable") : <><CheckCircle2 size={14} />{gameText(language, "gamePageLoaded")}</>}
        </div>
      </div>
      <div className="student-game-player-actions">
        <a href={originalUrl} target="_blank" rel="noopener noreferrer" className="student-game-action"><span>{gameText(language, "openOriginalGame")}</span><ArrowRight size={15} /></a>
        <button type="button" onClick={() => void toggleFullscreen()} className="student-game-action">
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          <span>{isFullscreen ? gameText(language, "exitFullscreen") : gameText(language, "fullscreen")}</span>
        </button>
      </div>
    </header>

    <div className="student-game-player-stage">
      {frameLoading && <div role="status" className="student-game-player-loading"><Loader2 size={34} className="student-game-spin" /><span>{gameText(language, "iframeLoading")}</span></div>}
      {frameError && <div role="alert" className="student-game-player-error">
        <span>{gameText(language, "iframeUnavailable")}</span>
        <div className="student-game-player-error-actions">
          <button type="button" onClick={retryGame} className="student-game-action-primary"><RotateCcw size={15} />{gameText(language, "retryGame")}</button>
          <a href={originalUrl} target="_blank" rel="noopener noreferrer" className="student-game-action">{gameText(language, "openOriginalGame")}<ArrowRight size={15} /></a>
        </div>
      </div>}
      <iframe
        key={embedUrl + "-" + frameAttempt}
        title={titleOf(item)}
        src={embedUrl}
        onLoad={() => { setFrameLoading(false); setFrameError(false); }}
        onError={() => { setFrameLoading(false); setFrameError(true); }}
        sandbox={isExternal ? "allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups" : "allow-scripts allow-forms allow-pointer-lock allow-popups"}
        allow="fullscreen; gamepad; autoplay"
        allowFullScreen
        referrerPolicy="no-referrer"
        className="student-game-player-iframe"
      />
    </div>

    {fullscreenError && <p role="alert" className="student-game-player-toast">{gameText(language, "fullscreenUnavailable")}</p>}
  </div>;
}