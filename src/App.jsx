import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AcademyLoader from "./components/AcademyLoader.jsx";
import { AppProvider } from "./context/AppContext.jsx";
import { PublicLayout } from "./layouts/PublicLayout.jsx";
import {
  RoleGate,
  StudentLayout,
  AdminLayout,
} from "./layouts/DashboardLayouts.jsx";
import { useApp } from "./context/AppContext.jsx";
import { libraryText } from "./lib/libraryCopy.js";

const lazyNamed = (load, name) =>
  lazy(() => load().then((module) => ({ default: module[name] })));
const publicPage = (name) =>
  lazyNamed(() => import("./pages/PublicPages.jsx"), name);
const studentPage = (name) =>
  lazyNamed(() => import("./pages/StudentPages.jsx"), name);
const studentContentPage = (name) =>
  lazyNamed(() => import("./pages/StudentContentPages.jsx"), name);
const adminPage = (name) =>
  lazyNamed(() => import("./pages/AdminPages.jsx"), name);
const bookPage = (name) =>
  lazyNamed(() => import("./pages/BookLibraryPage.jsx"), name);

const LandingPage = publicPage("LandingPage");
const InfoPage = publicPage("InfoPage");
const SubjectsPage = publicPage("SubjectsPage");
const ContactPage = publicPage("ContactPage");
const AuthPage = lazyNamed(() => import("./pages/AuthPage.jsx"), "AuthPage");
const StudentBookDetailPage = bookPage("StudentBookDetailPage");
const StudentBooksPage = bookPage("StudentBooksPage");
const StudentBookReaderPage = bookPage("StudentBookReaderPage");
const StudentDashboard = studentContentPage("StudentDashboard");
const StudentLearning = studentContentPage("StudentLearning");
const StudentSubjects = studentContentPage("StudentSubjects");
const StudentSubject = studentContentPage("StudentSubject");
const StudentChapter = studentContentPage("StudentChapter");
const StudentLesson = studentContentPage("StudentLesson");
const StudentGames = studentContentPage("StudentGames");
const StudentGame = studentContentPage("StudentGame");
const StudentQuizzes = studentPage("StudentQuizzes");
const StudentQuiz = studentPage("StudentQuiz");
const StudentProfile = studentPage("StudentProfile");
const StudentSettings = lazy(() => import("./pages/StudentSettingsPage.jsx"));
const AdminDashboard = adminPage("AdminDashboard");
const AdminSectionPage = adminPage("AdminSectionPage");
const AdminCurriculumPage = lazyNamed(
  () => import("./pages/AdminCurriculumPage.jsx"),
  "AdminCurriculumPage",
);
const AdminGamesPage = lazyNamed(
  () => import("./pages/AdminGamesPage.jsx"),
  "AdminGamesPage",
);
const AdminQuizManager = adminPage("AdminQuizManager");
const AdminMedia = adminPage("AdminMedia");
const AdminReports = adminPage("AdminReports");
const AdminSettings = adminPage("AdminSettings");
const AdminBooksPage = lazyNamed(
  () => import("./pages/AdminBooksPage.jsx"),
  "AdminBooksPage",
);
const AdminWebsiteContentPage = lazyNamed(
  () => import("./pages/AdminWebsiteContentPage.jsx"),
  "AdminWebsiteContentPage",
);
const CmsPublicPage = lazyNamed(
  () => import("./pages/CmsPublicPage.jsx"),
  "CmsPublicPage",
);
const NotFound = lazyNamed(() => import("./pages/NotFound.jsx"), "NotFound");

function RouteLoading() {
  const { language } = useApp();
  const label = libraryText(language, "loading");
  return <AcademyLoader label={label} />;
}

function App() {
  return (
    <AppProvider>
      <Suspense fallback={<RouteLoading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<InfoPage kind="about" />} />
            <Route
              path="/how-it-works"
              element={<InfoPage kind="how-it-works" />}
            />
            <Route path="/page/:slug" element={<CmsPublicPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route
              path="/forgot-password"
              element={<AuthPage mode="forgot" />}
            />
            <Route path="/reset-password" element={<AuthPage mode="reset" />} />
            <Route path="/admin/login" element={<AuthPage role="admin" />} />
          </Route>
          <Route element={<RoleGate role="student" />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="learning" element={<StudentLearning />} />
              <Route path="books" element={<StudentBooksPage />} />
              <Route path="books/:slug/read" element={<StudentBookReaderPage />} />
              <Route path="books/:slug" element={<StudentBookDetailPage />} />
              <Route path="grades" element={<StudentLearning />} />
              <Route path="subjects" element={<StudentSubjects />} />
              <Route
                path="subjects/:subjectSlug"
                element={<StudentSubject />}
              />
              <Route
                path="chapters/:chapterSlug"
                element={<StudentChapter />}
              />
              <Route path="lessons/:lessonSlug" element={<StudentLesson />} />
              <Route path="games" element={<StudentGames />} />
              <Route path="games/:gameSlug" element={<StudentGame />} />
              <Route path="quizzes" element={<StudentQuizzes />} />
              <Route path="quizzes/:quizSlug" element={<StudentQuiz />} />
              <Route
                path="progress"
                element={
                  <Navigate to="/student/settings?section=progress" replace />
                }
              />
              <Route
                path="achievements"
                element={
                  <Navigate
                    to="/student/settings?section=achievements"
                    replace
                  />
                }
              />
              <Route
                path="notifications"
                element={
                  <Navigate
                    to="/student/settings?section=notifications"
                    replace
                  />
                }
              />
              <Route path="profile" element={<StudentProfile />} />
              <Route path="settings" element={<StudentSettings />} />
            </Route>
          </Route>
          <Route element={<RoleGate role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="pages" element={<AdminWebsiteContentPage />} />
              <Route
                path="students"
                element={<AdminSectionPage section="students" />}
              />
              <Route
                path="grades"
                element={<AdminSectionPage section="grades" />}
              />
              <Route
                path="subjects"
                element={<AdminCurriculumPage type="SUBJECT" />}
              />
              <Route path="books" element={<AdminBooksPage />} />
              <Route
                path="chapters"
                element={<AdminCurriculumPage type="CHAPTER" />}
              />
              <Route
                path="lessons"
                element={<AdminCurriculumPage type="LESSON" />}
              />
              <Route path="quizzes" element={<AdminQuizManager />} />
              <Route path="games" element={<AdminGamesPage />} />
              <Route path="media" element={<AdminMedia />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppProvider>
  );
}

export default App;
