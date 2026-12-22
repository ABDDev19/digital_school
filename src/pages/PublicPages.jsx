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
import { usePublicContentItem } from "../lib/usePublicContent.js";
import { useCmsMeta } from "../lib/useCmsMeta.js";
import Button from "../components/Button.jsx";
import Brand from "../components/Brand.jsx";
import MascotIllustration from "../components/MascotIllustration.jsx";
import LanguagePicker from "../components/LanguagePicker.jsx";
import PageTitle from "../components/PageTitle.jsx";
import Field from "../components/Field.jsx";
import Toggle from "../components/Toggle.jsx";
import AuthLayout from "../layouts/AuthLayout.jsx";

const subjectVisuals = {
  mathematics: Calculator,
  science: FlaskConical,
  english: Languages,
  reading: BookOpen,
  geography: Globe2,
  "computer-science": Monitor,
};

const gameVisuals = {
  "math-challenge": Calculator,
  "word-builder": Languages,
  "memory-match": Brain,
  "science-quiz": FlaskConical,
};

function SubjectVisual({ slug, size = 21 }) {
  const Icon = subjectVisuals[slug] || BookOpen;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

function GameVisual({ slug }) {
  const Icon = gameVisuals[slug] || Brain;
  return <Icon size={30} strokeWidth={1.8} aria-hidden="true" />;
}

function HeroArtwork() {
  return (
    <div className="hero-photo-scene">
      <figure className="hero-photo-frame">
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/8/8c/Afghan_students_learn_English.jpg"
          alt="Afghan students learning English together in their classroom"
          fetchPriority="high"
        />
        <figcaption>
          <LocalizedText>Afghan students learning English</LocalizedText>
          <LocalizedText> </LocalizedText>
          <span>
            <LocalizedText>
              Photo: Staff Sgt. Marcus J. Quarterman, U.S. Army · Public domain
            </LocalizedText>
          </span>
        </figcaption>
      </figure>
      <div className="hero-photo-badge">
        <span>
          <Users size={19} />
        </span>
        <div>
          <b>
            <LocalizedText>Learning together</LocalizedText>
          </b>
          <small>
            <LocalizedText>One curious question at a time</LocalizedText>
          </small>
        </div>
      </div>
      <div className="hero-photo-location">
        <MapPin size={14} />
        <LocalizedText> Afghanistan</LocalizedText>
      </div>
    </div>
  );
}

export function LandingPage() {
  const { t, language } = useApp();
  const { item: homePage } = usePublicContentItem("home", language);
  const homeTranslation = homePage?.translation;
  useCmsMeta(homeTranslation);
  const heroTitle = homeTranslation?.title?.trim();
  const heroDescription = homeTranslation?.summary?.trim() || homeTranslation?.body?.text?.trim();
  const heroExtra = homeTranslation?.summary?.trim() ? homeTranslation?.body?.text?.trim() : "";
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={15} />
              <LocalizedText> A school for curious minds</LocalizedText>
            </span>
            <h1>
              {heroTitle ? <span className="gradient-text">{heroTitle}</span> : <>
                <LocalizedText>Little questions.</LocalizedText>
                <br />
                <span className="gradient-text"><LocalizedText>Huge horizons.</LocalizedText></span>
              </>}
            </h1>
            <p className={heroDescription ? "cms-page-copy" : undefined}>
              {heroDescription || <LocalizedText>A pocket-sized school for curious minds in Grades 1–12. Pick a topic, try a lesson, and earn a little win.</LocalizedText>}
            </p>
            {heroExtra && <p className="cms-page-copy cms-page-extra">{heroExtra}</p>}
            <div className="hero-cta">
              <Button to="/register" size="large" icon={ArrowRight}>
                <LocalizedText>{t("start")}</LocalizedText>
                <LocalizedText> for free</LocalizedText>
              </Button>
              <Button
                to="/how-it-works"
                variant="quiet"
                size="large"
                icon={Play}>
                <LocalizedText>Take a look inside</LocalizedText>
              </Button>
            </div>
            <div className="hero-proof">
              <div className="proof-avatars">
                <i>
                  <Users size={16} />
                </i>
              </div>
              <div>
                <b>
                  <LocalizedText>A little learning, a real win</LocalizedText>
                </b>
                <small>
                  <LocalizedText>See what clicks today</LocalizedText>
                </small>
              </div>
              <span className="proof-stars" aria-label="five stars">
                <LocalizedText>★★★★★</LocalizedText>
              </span>
            </div>
          </div>
          <HeroArtwork />
        </div>
        <div className="hero-bottom container">
          <span>
            <ShieldCheck size={16} />
            <LocalizedText> Safe for young learners</LocalizedText>
          </span>
          <span>
            <Heart size={16} />
            <LocalizedText> Made for grades 1–12</LocalizedText>
          </span>
          <span>
            <Globe2 size={16} />
            <LocalizedText> English · دری · پښتو</LocalizedText>
          </span>
        </div>
      </section>

      <section className="feature-strip">
        <div className="container strip-inner">
          <span>
            <LocalizedText>A learning club for big questions</LocalizedText>
          </span>
          <div className="strip-pills">
            <span>
              <LocalizedText>01 — Learn at your pace</LocalizedText>
            </span>
            <span>
              <LocalizedText>02 — Play with purpose</LocalizedText>
            </span>
            <span>
              <LocalizedText>03 — Celebrate progress</LocalizedText>
            </span>
          </div>
        </div>
      </section>

      <section className="section section-features">
        <div className="container">
          <div className="section-heading center">
            <span className="eyebrow">
              <LocalizedText>A three-part learning loop</LocalizedText>
            </span>
            <h2>
              <LocalizedText>Learn a little.</LocalizedText>
              <br />
              <span className="gradient-text">
                <LocalizedText>See a lot.</LocalizedText>
              </span>
            </h2>
            <p>
              <LocalizedText>
                No long lectures here. Just clear lessons, useful practice, and
                plenty of room to wonder why.
              </LocalizedText>
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-card-blue">
              <div className="feature-card-kicker">
                <span>
                  <LocalizedText>01 / LEARN</LocalizedText>
                </span>
                <BookOpenCheck size={19} />
              </div>
              <div className="feature-visual books-visual">
                <span className="feature-visual-caption">
                  <LocalizedText>Ideas, one page at a time</LocalizedText>
                </span>
                <div className="feature-mascot">
                  <MascotIllustration type="owl" />
                </div>
              </div>
              <h3>
                <LocalizedText>Small lessons. Clear ideas.</LocalizedText>
              </h3>
              <p>
                <LocalizedText>
                  Small, friendly lessons turn big topics into steps you can
                  actually enjoy.
                </LocalizedText>
              </p>
              <Link to="/student/learning">
                <LocalizedText>Explore learning </LocalizedText>
                <ArrowRight size={16} />
              </Link>
            </article>
            <article className="feature-card feature-card-lilac">
              <div className="feature-card-kicker">
                <span>
                  <LocalizedText>02 / PRACTICE</LocalizedText>
                </span>
                <Brain size={19} />
              </div>
              <div className="feature-visual game-visual">
                <span className="feature-visual-caption">
                  <LocalizedText>Try it. Learn from it.</LocalizedText>
                </span>
                <div className="feature-mascot">
                  <MascotIllustration type="fox" />
                </div>
              </div>
              <h3>
                <LocalizedText>Keep the pencil moving</LocalizedText>
              </h3>
              <p>
                <LocalizedText>
                  Playful games make it easy to practice skills and learn from
                  every try.
                </LocalizedText>
              </p>
              <Link to="/student/games">
                <LocalizedText>Find your next game </LocalizedText>
                <ArrowRight size={16} />
              </Link>
            </article>
            <article className="feature-card feature-card-yellow">
              <div className="feature-card-kicker">
                <span>
                  <LocalizedText>03 / GROW</LocalizedText>
                </span>
                <BarChart3 size={19} />
              </div>
              <div className="feature-visual progress-visual">
                <span className="feature-visual-caption">
                  <LocalizedText>Every step counts</LocalizedText>
                </span>
                <div className="feature-mascot">
                  <MascotIllustration type="bear" />
                </div>
              </div>
              <h3>
                <LocalizedText>Your effort shows</LocalizedText>
              </h3>
              <p>
                <LocalizedText>
                  See your progress, build a streak, and celebrate the things
                  you learn.
                </LocalizedText>
              </p>
              <Link to="/student/progress">
                <LocalizedText>See your progress </LocalizedText>
                <ArrowRight size={16} />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="section how-section">
        <div className="container how-grid">
          <div className="section-heading">
            <span className="eyebrow">
              <LocalizedText>Your learning journey</LocalizedText>
            </span>
            <h2>
              <LocalizedText>Your curiosity</LocalizedText>
              <br />
              <LocalizedText>can take you </LocalizedText>
              <span className="gradient-text">
                <LocalizedText>farther.</LocalizedText>
              </span>
            </h2>
            <p>
              <LocalizedText>
                Start with what you know. Follow the next question wherever it
                leads.
              </LocalizedText>
            </p>
            <Button to="/how-it-works" variant="outline" icon={ArrowRight}>
              <LocalizedText>See how it works</LocalizedText>
            </Button>
          </div>
          <div className="steps-list">
            <div className="step-row">
              <span className="step-number">
                <LocalizedText>01</LocalizedText>
              </span>
              <div>
                <h3>
                  <LocalizedText>Pick the question</LocalizedText>
                </h3>
                <p>
                  <LocalizedText>
                    Find your grade and the subjects that make you curious.
                  </LocalizedText>
                </p>
              </div>
              <div className="step-art step-art-book">
                <BookOpen size={25} />
              </div>
            </div>
            <div className="step-row">
              <span className="step-number">
                <LocalizedText>02</LocalizedText>
              </span>
              <div>
                <h3>
                  <LocalizedText>Try it with your hands</LocalizedText>
                </h3>
                <p>
                  <LocalizedText>
                    Explore bite-sized lessons, stories, and playful challenges.
                  </LocalizedText>
                </p>
              </div>
              <div className="step-art step-art-star">
                <PencilLine size={25} />
              </div>
            </div>
            <div className="step-row">
              <span className="step-number">
                <LocalizedText>03</LocalizedText>
              </span>
              <div>
                <h3>
                  <LocalizedText>Mark another win</LocalizedText>
                </h3>
                <p>
                  <LocalizedText>
                    Earn points, collect badges, and feel proud of every step.
                  </LocalizedText>
                </p>
              </div>
              <div className="step-art step-art-trophy">
                <Trophy size={25} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section subject-section">
        <div className="container">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">
                <LocalizedText>Pick a direction</LocalizedText>
              </span>
              <h2>
                <LocalizedText>What do you</LocalizedText>
                <br />
                <LocalizedText>want to </LocalizedText>
                <span className="gradient-text">
                  <LocalizedText>figure out?</LocalizedText>
                </span>
              </h2>
            </div>
            <Link to="/subjects" className="text-link">
              <LocalizedText>All subjects </LocalizedText>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="subject-teasers">
            {subjects.slice(0, 6).map((subject) => (
              <Link
                to="/subjects"
                className={`subject-teaser subject-teaser-${subject.color}`}
                key={subject.slug}>
                <span className={`subject-symbol ${subject.color}`}>
                  <SubjectVisual slug={subject.slug} />
                </span>
                <b>
                  <LocalizedText>{subject.name}</LocalizedText>
                </b>
                <small>
                  <LocalizedText>{subject.lessons}</LocalizedText>
                  <LocalizedText> short lessons</LocalizedText>
                </small>
                <ArrowUpRight size={17} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section preview-section">
        <div className="container preview-card">
          <div className="preview-copy">
            <span className="eyebrow">
              <LocalizedText>Your learning notebook</LocalizedText>
            </span>
            <h2>
              <LocalizedText>Look how far</LocalizedText>
              <br />
              <span className="gradient-text">
                <LocalizedText>you have come.</LocalizedText>
              </span>
            </h2>
            <p>
              <LocalizedText>
                Every lesson, quiz, and challenge brings you one step closer to
                your next big idea.
              </LocalizedText>
            </p>
            <Button to="/login" icon={ArrowRight}>
              <LocalizedText>See your learning space</LocalizedText>
            </Button>
          </div>
          <div className="preview-dashboard">
            <div className="preview-top">
              <span>
                <LocalizedText>MY LEARNING</LocalizedText>
              </span>
              <span className="preview-avatar">
                <LocalizedText>M</LocalizedText>
              </span>
            </div>
            <h3>
              <LocalizedText>Hi, Mina! </LocalizedText>
              <span>
                <LocalizedText>✦</LocalizedText>
              </span>
            </h3>
            <p>
              <LocalizedText>You're doing wonderful. Keep it up!</LocalizedText>
            </p>
            <div className="preview-stats">
              <div>
                <small>
                  <LocalizedText>Learning streak</LocalizedText>
                </small>
                <b>
                  <LocalizedText>🔥 6 days</LocalizedText>
                </b>
              </div>
              <div>
                <small>
                  <LocalizedText>Total points</LocalizedText>
                </small>
                <b>
                  <LocalizedText>⭐ 420 XP</LocalizedText>
                </b>
              </div>
            </div>
            <div className="preview-progress">
              <div>
                <span>
                  <LocalizedText>Weekly goal</LocalizedText>
                </span>
                <b>
                  <LocalizedText>4 of 5 days</LocalizedText>
                </b>
              </div>
              <div className="progress-track">
                <i />
              </div>
            </div>
            <div className="preview-next">
              <div className="mini-icon peach">
                <LocalizedText>½</LocalizedText>
              </div>
              <span>
                <b>
                  <LocalizedText>Understanding fractions</LocalizedText>
                </b>
                <small>
                  <LocalizedText>Mathematics · 8 min</LocalizedText>
                </small>
              </span>
              <span className="preview-play">
                <Play size={14} fill="currentColor" />
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section game-teaser-section">
        <div className="container game-teaser-grid">
          <div>
            <span className="eyebrow">
              <LocalizedText>A smart kind of play</LocalizedText>
            </span>
            <h2>
              <LocalizedText>A quick game.</LocalizedText>
              <br />
              <span className="gradient-text">
                <LocalizedText>A new idea.</LocalizedText>
              </span>
            </h2>
            <p>
              <LocalizedText>
                Five minutes of play can leave you knowing one more thing.
              </LocalizedText>
            </p>
            <Button to="/student/games" variant="outline" icon={ArrowRight}>
              <LocalizedText>Choose a challenge</LocalizedText>
            </Button>
          </div>
          <div className="game-collage">
            {games.slice(0, 4).map((game, i) => (
              <Link
                to={`/student/games/${game.slug}`}
                className={`collage-card collage-${i + 1}`}
                key={game.slug}>
                <span className="collage-icon">
                  <GameVisual slug={game.slug} />
                </span>
                <b>
                  <LocalizedText>{game.name}</LocalizedText>
                </b>
                <small>
                  <LocalizedText>{game.time}</LocalizedText>
                  <LocalizedText> play</LocalizedText>
                </small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section reason-section">
        <div className="container reason-card">
          <div>
            <span className="eyebrow">
              <LocalizedText>A little more possible</LocalizedText>
            </span>
            <h2>
              <LocalizedText>School with room</LocalizedText>
              <br />
              <LocalizedText>for </LocalizedText>
              <span className="gradient-text">
                <LocalizedText>your questions.</LocalizedText>
              </span>
            </h2>
          </div>
          <div className="reason-points">
            <p>
              <CheckCircle2 />
              <LocalizedText>
                {" "}
                Lessons broken into friendly, doable steps
              </LocalizedText>
            </p>
            <p>
              <CheckCircle2 />
              <LocalizedText>
                {" "}
                Progress that celebrates effort, not perfection
              </LocalizedText>
            </p>
            <p>
              <CheckCircle2 />
              <LocalizedText>
                {" "}
                A welcoming space built for curious learners
              </LocalizedText>
            </p>
            <p>
              <CheckCircle2 />
              <LocalizedText>
                {" "}
                A parent and teacher friendly learning experience
              </LocalizedText>
            </p>
          </div>
          <div className="reason-doodle">
            <LocalizedText>✦</LocalizedText>
          </div>
        </div>
      </section>

      <section className="section faq-section">
        <div className="container faq-grid">
          <div className="section-heading">
            <span className="eyebrow">
              <LocalizedText>Good questions</LocalizedText>
            </span>
            <h2>
              <LocalizedText>A few things</LocalizedText>
              <br />
              <LocalizedText> you might </LocalizedText>
              <span className="gradient-text">
                <LocalizedText>wonder.</LocalizedText>
              </span>
            </h2>
            <p>
              <LocalizedText>
                Something else on your mind? Our team would love to hear from
                you.
              </LocalizedText>
            </p>
            <Link to="/contact" className="text-link">
              <LocalizedText>Ask us anything </LocalizedText>
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="faq-list">
            <details open>
              <summary>
                <LocalizedText>Who is Little Academy for?</LocalizedText>
                <ChevronDown />
              </summary>
              <p>
                <LocalizedText>
                  Little Academy is designed for curious students in Grades
                  1–12, with lessons and games that grow with you.
                </LocalizedText>
              </p>
            </details>
            <details>
              <summary>
                <LocalizedText>Can I learn at my own pace?</LocalizedText>
                <ChevronDown />
              </summary>
              <p>
                <LocalizedText>
                  Absolutely. Choose a subject, take a short lesson, and come
                  back whenever you are ready for more.
                </LocalizedText>
              </p>
            </details>
            <details>
              <summary>
                <LocalizedText>Is it free to try?</LocalizedText>
                <ChevronDown />
              </summary>
              <p>
                <LocalizedText>
                  Yes. The frontend demo includes sample lessons, games,
                  quizzes, and progress so you can explore the experience.
                </LocalizedText>
              </p>
            </details>
            <details>
              <summary>
                <LocalizedText>What languages can I use?</LocalizedText>
                <ChevronDown />
              </summary>
              <p>
                <LocalizedText>
                  The interface is prepared for English, Dari, and Pashto,
                  including right-to-left layouts.
                </LocalizedText>
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-banner">
          <div className="cta-spark cta-spark-a">
            <LocalizedText>✦</LocalizedText>
          </div>
          <div className="cta-spark cta-spark-b">
            <LocalizedText>✳</LocalizedText>
          </div>
          <span className="eyebrow">
            <LocalizedText>Your next adventure starts here</LocalizedText>
          </span>
          <h2>
            <LocalizedText>Got another</LocalizedText>
            <br />
            <LocalizedText>question? </LocalizedText>
            <span>
              <LocalizedText>Good.</LocalizedText>
            </span>
          </h2>
          <p>
            <LocalizedText>
              Pick your first question. We will meet you there.
            </LocalizedText>
          </p>
          <Button to="/register" variant="white" size="large" icon={ArrowRight}>
            <LocalizedText>Create your free account</LocalizedText>
          </Button>
        </div>
      </section>
    </>
  );
}

export function InfoPage({ kind }) {
  const config = {
    about: {
      kicker: "A little about us",
      title: "Learning should feel like an open door.",
      body: "Little Academy is a joyful learning space for students in Grades 1–12. We bring subjects, stories, games, and progress together so every learner can find a rhythm that feels right.",
      icon: <Lightbulb size={24} />,
      action: "Explore the subjects",
      link: "/subjects",
    },
    "how-it-works": {
      kicker: "Your learning journey",
      title: "A simple path to your next big idea.",
      body: "Choose a grade, explore a subject, then turn a short lesson into a small win. Learn, play, and come back to see how far you have grown.",
      icon: <Compass size={24} />,
      action: "Start exploring",
      link: "/register",
    },
  }[kind];
  const { language } = useApp();
  const { item: cmsPage } = usePublicContentItem(kind, language);
  useCmsMeta(cmsPage?.translation);
  const pageTitle = cmsPage?.translation?.title?.trim();
  const pageBody = cmsPage?.translation?.body?.text?.trim() || cmsPage?.translation?.summary?.trim();
  return (
    <section className="inner-page">
      <div className="container">
        <div className="inner-hero">
          <span className="inner-orbit">
            <LocalizedText>{config.icon}</LocalizedText>
          </span>
          <span className="eyebrow">
            <LocalizedText>{config.kicker}</LocalizedText>
          </span>
          <h1>{pageTitle ? <span className="gradient-text">{pageTitle}</span> : <>
            <LocalizedText>{config.title.split(" ").slice(0, -2).join(" ")}</LocalizedText>
            <LocalizedText> </LocalizedText>
            <span className="gradient-text"><LocalizedText>{config.title.split(" ").slice(-2).join(" ")}</LocalizedText></span>
          </>}</h1>
          <p>
            {pageBody || <LocalizedText>{config.body}</LocalizedText>}
          </p>
          <Button to={config.link} icon={ArrowRight}>
            <LocalizedText>{config.action}</LocalizedText>
          </Button>
        </div>
        <div className="info-cards">
          <article>
            <span className="mini-icon blue">
              <BookOpen />
            </span>
            <h3>
              <LocalizedText>Learn in small steps</LocalizedText>
            </h3>
            <p>
              <LocalizedText>
                Explore lessons designed to make challenging ideas feel clear
                and friendly.
              </LocalizedText>
            </p>
          </article>
          <article>
            <span className="mini-icon peach">
              <Brain />
            </span>
            <h3>
              <LocalizedText>Try a playful challenge</LocalizedText>
            </h3>
            <p>
              <LocalizedText>
                Practice what you know with games and quizzes made to keep
                curiosity moving.
              </LocalizedText>
            </p>
          </article>
          <article>
            <span className="mini-icon mint">
              <Award />
            </span>
            <h3>
              <LocalizedText>Celebrate your growth</LocalizedText>
            </h3>
            <p>
              <LocalizedText>
                See your effort add up with streaks, points, and achievements
                along the way.
              </LocalizedText>
            </p>
          </article>
        </div>
        <div className="info-steps">
          {[
            "Pick your grade and a subject",
            "Learn with a short lesson",
            "Practice and celebrate your progress",
          ].map((step, index) => (
            <div key={step}>
              <span>
                <LocalizedText>0</LocalizedText>
                <LocalizedText>{index + 1}</LocalizedText>
              </span>
              <b>
                <LocalizedText>{step}</LocalizedText>
              </b>
              <ArrowRight size={17} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SubjectsPage() {
  const { language } = useApp();
  const { item: cmsPage } = usePublicContentItem("subjects", language);
  const translation = cmsPage?.translation;
  useCmsMeta(translation);
  const pageTitle = translation?.title?.trim();
  const pageIntro = translation?.summary?.trim() || translation?.body?.text?.trim();
  const [grade, setGrade] = useState("All grades");
  const list =
    grade === "All grades"
      ? subjects
      : subjects.filter((item) => item.grade === grade);
  return (
    <section className="inner-page">
      <div className="container">
        <div className="page-intro">
          <span className="eyebrow">
            <LocalizedText>Follow what interests you</LocalizedText>
          </span>
          <h1>{pageTitle ? <span className="gradient-text">{pageTitle}</span> : <>
            <LocalizedText>Find a subject</LocalizedText><br /><span className="gradient-text"><LocalizedText>you love.</LocalizedText></span>
          </>}</h1>
          <p>
            {pageIntro || <LocalizedText>
              From number puzzles to stories and science, there's a new idea
              waiting for you.
            </LocalizedText>}
          </p>
        </div>
        <div className="filter-pills">
          {["All grades", "Grade 4", "Grade 5", "Grade 6", "Grade 7"].map(
            (item) => (
              <button
                key={item}
                className={grade === item ? "is-active" : ""}
                onClick={() => setGrade(item)}>
                <LocalizedText>{item}</LocalizedText>
              </button>
            ),
          )}
        </div>
        <div className="subject-list-grid">
          {list.map((subject) => (
            <Link
              to={`/student/subjects/${subject.slug}`}
              key={subject.slug}
              className="subject-list-card">
              <div className={`subject-symbol ${subject.color}`}>
                <LocalizedText>{subject.icon}</LocalizedText>
              </div>
              <span className="subject-grade">
                <LocalizedText>{subject.grade}</LocalizedText>
              </span>
              <h3>
                <LocalizedText>{subject.name}</LocalizedText>
              </h3>
              <p>
                <LocalizedText>{subject.detail}</LocalizedText>
              </p>
              <div className="subject-card-bottom">
                <span>
                  <LocalizedText>{subject.lessons}</LocalizedText>
                  <LocalizedText> lessons</LocalizedText>
                </span>
                <span className="round-arrow">
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactPage() {
  const { language } = useApp();
  const { item: cmsPage } = usePublicContentItem("contact", language);
  const translation = cmsPage?.translation;
  useCmsMeta(translation);
  const pageTitle = translation?.title?.trim();
  const pageIntro = translation?.summary?.trim() || translation?.body?.text?.trim();
  const [sent, setSent] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    setSent(true);
  };
  return (
    <section className="inner-page">
      <div className="container contact-grid">
        <div className="page-intro">
          <span className="eyebrow">
            <LocalizedText>We'd love to hear from you</LocalizedText>
          </span>
          <h1>{pageTitle ? <span className="gradient-text">{pageTitle}</span> : <>
            <LocalizedText>Let's talk</LocalizedText><br /><span className="gradient-text"><LocalizedText>learning.</LocalizedText></span>
          </>}</h1>
          <p>
            {pageIntro || <LocalizedText>
              Questions, ideas, or just a hello? Send us a note and we'll be
              happy to help.
            </LocalizedText>}
          </p>
          <div className="contact-note">
            <MessageCircle />
            <div>
              <b>
                <LocalizedText>A friendly note</LocalizedText>
              </b>
              <small>
                <LocalizedText>
                  This is a demo contact form. Your message stays in this
                  browser.
                </LocalizedText>
              </small>
            </div>
          </div>
        </div>
        <form className="form-card contact-form" onSubmit={submit}>
          <h2>
            <LocalizedText>Write us a note</LocalizedText>
          </h2>
          <p>
            <LocalizedText>
              We usually reply within one school day.
            </LocalizedText>
          </p>
          {sent ? (
            <div className="success-box">
              <CheckCircle2 />
              <LocalizedText>
                {" "}
                Thanks for your message! This demo form is ready for the future
                backend.
              </LocalizedText>
            </div>
          ) : (
            <>
              <Field
                label="Your name"
                name="name"
                placeholder="How should we call you?"
                required
              />
              <Field
                label="Email address"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
              <label className="field-label">
                <LocalizedText>What can we help with?</LocalizedText>
                <select required defaultValue="">
                  <option value="" disabled>
                    <LocalizedText>Choose a topic</LocalizedText>
                  </option>
                  <option>
                    <LocalizedText>Student learning</LocalizedText>
                  </option>
                  <option>
                    <LocalizedText>School partnership</LocalizedText>
                  </option>
                  <option>
                    <LocalizedText>Something else</LocalizedText>
                  </option>
                </select>
              </label>
              <label className="field-label">
                <LocalizedText>Your message</LocalizedText>
                <textarea
                  rows="4"
                  placeholder="Tell us a little more..."
                  required
                />
              </label>
              <Button type="submit" icon={ArrowRight}>
                <LocalizedText>Send your message</LocalizedText>
              </Button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
