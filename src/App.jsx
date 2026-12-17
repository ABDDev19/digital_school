import { Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./context/AppContext.jsx";
import { PublicLayout } from "./layouts/PublicLayout.jsx";
import {
  RoleGate,
  StudentLayout,
  AdminLayout,
} from "./layouts/DashboardLayouts.jsx";
import {
  LandingPage,
  InfoPage,
  SubjectsPage,
  ContactPage,
} from "./pages/PublicPages.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import {
  StudentDashboard,
  StudentLearning,
  StudentSubjects,
  StudentSubject,
  StudentChapter,
  StudentLesson,
  StudentGames,
  StudentGame,
  StudentQuizzes,
  StudentQuiz,
  StudentProgress,
  StudentAchievements,
  StudentNotifications,
  StudentProfile,
  StudentSettings,
} from "./pages/StudentPages.jsx";
import {
  AdminDashboard,
  AdminSectionPage,
  AdminQuizManager,
  AdminMedia,
  AdminReports,
  AdminSettings,
} from "./pages/AdminPages.jsx";
import { NotFound } from "./pages/NotFound.jsx";

function App() {
  return (
    <AppProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<InfoPage kind="about" />} />
          <Route
            path="/how-it-works"
            element={<InfoPage kind="how-it-works" />}
          />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
          <Route path="/reset-password" element={<AuthPage mode="reset" />} />
          <Route path="/admin/login" element={<AuthPage role="admin" />} />
        </Route>
        <Route element={<RoleGate role="student" />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="learning" element={<StudentLearning />} />
            <Route path="grades" element={<StudentLearning />} />
            <Route path="subjects" element={<StudentSubjects />} />
            <Route path="subjects/:subjectSlug" element={<StudentSubject />} />
            <Route path="chapters/:chapterSlug" element={<StudentChapter />} />
            <Route path="lessons/:lessonSlug" element={<StudentLesson />} />
            <Route path="games" element={<StudentGames />} />
            <Route path="games/:gameSlug" element={<StudentGame />} />
            <Route path="quizzes" element={<StudentQuizzes />} />
            <Route path="quizzes/:quizSlug" element={<StudentQuiz />} />
            <Route path="progress" element={<StudentProgress />} />
            <Route path="achievements" element={<StudentAchievements />} />
            <Route path="notifications" element={<StudentNotifications />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="settings" element={<StudentSettings />} />
          </Route>
        </Route>
        <Route element={<RoleGate role="admin" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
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
              element={<AdminSectionPage section="subjects" />}
            />
            <Route
              path="chapters"
              element={<AdminSectionPage section="chapters" />}
            />
            <Route
              path="lessons"
              element={<AdminSectionPage section="lessons" />}
            />
            <Route path="quizzes" element={<AdminQuizManager />} />
            <Route
              path="games"
              element={<AdminSectionPage section="games" />}
            />
            <Route path="media" element={<AdminMedia />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppProvider>
  );
}

export default App;
