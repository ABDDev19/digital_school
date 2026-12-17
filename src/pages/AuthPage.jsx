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

export function AuthPage({ role = "student", mode = "login" }) {
  const { signIn, setLanguage } = useApp();
  const navigate = useNavigate();
  const isAdmin = role === "admin";
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    grade: "",
    language: "en",
  });
  const change = (event) =>
    setForm((value) => ({ ...value, [event.target.name]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (mode === "forgot") {
      setSuccess(
        "If this were a connected account, a reset link would be sent. This demo does not send email.",
      );
      return;
    }
    if (mode === "reset") {
      if (form.password.length < 6) {
        setError("Choose a password with at least 6 characters.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Those passwords do not match yet.");
        return;
      }
      setSuccess(
        "Your demo password is ready to be updated after backend connection.",
      );
      return;
    }
    if (mode === "register") {
      if (form.password.length < 6) {
        setError("Choose a password with at least 6 characters.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Those passwords do not match yet.");
        return;
      }
      if (!form.grade) {
        setError("Choose a grade to personalize your learning space.");
        return;
      }
      setLanguage(form.language);
      const user = {
        name: form.name.trim(),
        email: form.email.trim(),
        grade: form.grade,
        language: form.language,
        role: "student",
      };
      signIn(user);
      navigate("/student/dashboard");
      return;
    }
    if (!form.email.trim() || form.password.length < 6) {
      setError("Enter your email and a password of at least 6 characters.");
      return;
    }
    if (
      isAdmin &&
      (form.email !== "admin@digitalschool.demo" ||
        form.password !== "School2026!")
    ) {
      setError("For this demo, use the sample admin credentials shown below.");
      return;
    }
    const user = isAdmin
      ? { name: "School Admin", email: form.email.trim(), role: "admin" }
      : {
          name: form.email
            .split("@")[0]
            .replace(/[._-]/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase()),
          email: form.email.trim(),
          grade: "Grade 5",
          role: "student",
          language: "en",
        };
    signIn(user);
    navigate(isAdmin ? "/admin/dashboard" : "/student/dashboard");
  };

  const heading =
    mode === "register"
      ? "Your learning adventure starts here."
      : mode === "forgot"
        ? "Let’s get you back in."
        : mode === "reset"
          ? "Choose a fresh password."
          : isAdmin
            ? "Welcome back, educator."
            : "Welcome back, learner.";
  const sub =
    mode === "register"
      ? "Create your free student account."
      : mode === "forgot"
        ? "Enter your email to continue the demo reset flow."
        : mode === "reset"
          ? "Set a new password for the demo flow."
          : isAdmin
            ? "Sign in to your school workspace."
            : "Sign in and pick up right where you left off.";
  const title =
    mode === "register"
      ? "Create your account"
      : mode === "forgot"
        ? "Reset your password"
        : mode === "reset"
          ? "Set a new password"
          : isAdmin
            ? "Admin sign in"
            : "Student sign in";
  return (
    <AuthLayout>
      <div
        className={`auth-card ${mode === "register" ? "auth-card-register" : ""}`}>
        <span className="eyebrow">
          <LocalizedText>{isAdmin
            ? "DIGITAL SCHOOL · FOR SCHOOLS"
            : "DIGITAL SCHOOL · FOR LEARNERS"}</LocalizedText>
        </span>
        <h1><LocalizedText>{heading}</LocalizedText></h1>
        <p><LocalizedText>{sub}</LocalizedText></p>
        <h2><LocalizedText>{title}</LocalizedText></h2>
        {error && <div className="alert-box error-box"><LocalizedText>{error}</LocalizedText></div>}
        {success && (
          <div className="alert-box success-box">
            <CheckCircle2 />
            <LocalizedText>{success}</LocalizedText>
          </div>
        )}
        {mode !== "reset" && (
          <form onSubmit={submit}>
            {mode === "register" && (
              <Field
                label="Full name"
                name="name"
                placeholder="Your name"
                autoComplete="name"
                required
                value={form.name}
                onChange={change}
              />
            )}
            <Field
              label="Email address"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              value={form.email}
              onChange={change}
            />
            {mode !== "forgot" && (
              <Field
                label="Password"
                name="password"
                type="password"
                placeholder={
                  mode === "register"
                    ? "At least 6 characters"
                    : "Enter your password"
                }
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                required
                value={form.password}
                onChange={change}
              />
            )}
            {mode === "register" && (
              <>
                <Field
                  label="Confirm password"
                  name="confirm"
                  type="password"
                  placeholder="Type it one more time"
                  autoComplete="new-password"
                  required
                  value={form.confirm}
                  onChange={change}
                />
                <label className="field-label"><LocalizedText>
                  Your grade
                  </LocalizedText><select
                    name="grade"
                    value={form.grade}
                    onChange={change}
                    required>
                    <option value=""><LocalizedText>Choose a grade</LocalizedText></option>
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index}><LocalizedText>Grade </LocalizedText><LocalizedText>{index + 1}</LocalizedText></option>
                    ))}
                  </select>
                </label>
                <div className="field-label">
                  <span><LocalizedText>Preferred language</LocalizedText></span>
                  <LanguagePicker
                    value={form.language}
                    onChange={(language) => {
                      setForm((value) => ({ ...value, language }));
                      setLanguage(language);
                    }}
                  />
                </div>
              </>
            )}
            {mode === "login" && !isAdmin && (
              <div className="auth-links">
                <Link to="/forgot-password"><LocalizedText>Forgot password?</LocalizedText></Link>
              </div>
            )}
            <Button type="submit" className="full-width" icon={ArrowRight}>
              <LocalizedText>{mode === "register"
                ? "Create my account"
                : mode === "forgot"
                  ? "Continue"
                  : "Sign in"}</LocalizedText>
            </Button>
          </form>
        )}
        {mode === "reset" && (
          <form onSubmit={submit}>
            <Field
              label="New password"
              name="password"
              type="password"
              placeholder="At least 6 characters"
              required
              value={form.password}
              onChange={change}
            />
            <Field
              label="Confirm new password"
              name="confirm"
              type="password"
              placeholder="Type it one more time"
              required
              value={form.confirm}
              onChange={change}
            />
            <Button type="submit" className="full-width" icon={Check}><LocalizedText>
              Save new password
            </LocalizedText></Button>
          </form>
        )}
        {mode === "login" && isAdmin && (
          <div className="demo-credentials">
            <b><LocalizedText>Demo access</LocalizedText></b>
            <span><LocalizedText>admin@digitalschool.demo</LocalizedText></span>
            <span><LocalizedText>School2026!</LocalizedText></span>
          </div>
        )}
        {mode === "login" && !isAdmin && (
          <div className="demo-hint">
            <Sparkles size={15} /><LocalizedText> Any email and password with 6+ characters
            opens a sample student account.
          </LocalizedText></div>
        )}
        <div className="auth-switch">
          {mode === "register" ? (
            <>
              Already learning here? <Link to="/login"><LocalizedText>Sign in</LocalizedText></Link>
            </>
          ) : mode === "login" ? (
            <>
              {isAdmin ? "Student learner?" : "New to Digital School?"}{" "}
              <Link to={isAdmin ? "/login" : "/register"}>
                <LocalizedText>{isAdmin ? "Student sign in" : "Create an account"}</LocalizedText>
              </Link>
            </>
          ) : (
            <>
              Remembered it? <Link to="/login"><LocalizedText>Back to sign in</LocalizedText></Link>
            </>
          )}
        </div>
        {!isAdmin && mode === "login" && (
          <Link className="admin-login-link" to="/admin/login">
            <ShieldCheck size={15} /><LocalizedText> School administrator? Admin sign in
          </LocalizedText></Link>
        )}
      </div>
    </AuthLayout>
  );
}
