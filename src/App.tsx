import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { SyllabusHubPage } from './pages/SyllabusHubPage';
import { TutorPage } from './pages/TutorPage';
import { QuizPage } from './pages/QuizPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { PlannerPage } from './pages/PlannerPage';
import { ReviewPage } from './pages/ReviewPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { ClassOverviewPage } from './pages/teacher/ClassOverviewPage';
import { TeacherStudentsPage } from './pages/teacher/TeacherStudentsPage';
import { TeacherHeatmapPage } from './pages/teacher/TeacherHeatmapPage';
import { TeacherMaterialsPage } from './pages/teacher/TeacherMaterialsPage';
import { TeacherAssignmentsPage } from './pages/teacher/TeacherAssignmentsPage';
import { TeacherAnnouncementsPage } from './pages/teacher/TeacherAnnouncementsPage';
import { TeacherTutorInsightsPage } from './pages/teacher/TeacherTutorInsightsPage';
import { TeacherReportsPage } from './pages/teacher/TeacherReportsPage';
import type { UserRole } from './types';

interface RoleGuardProps {
  allow: UserRole;
  children: React.ReactElement;
}

const RoleGuard: React.FC<RoleGuardProps> = ({ allow, children }) => {
  const { state } = useApp();
  if (state.userRole !== allow) {
    return <Navigate to={state.userRole === 'teacher' ? '/teacher' : '/'} replace />;
  }
  return children;
};

const EvaluationRedirect: React.FC = () => {
  const { state } = useApp();
  return <Navigate to={state.userRole === 'teacher' ? '/teacher/evaluation' : '/'} replace />;
};

const FallbackRedirect: React.FC = () => {
  const { state } = useApp();
  return <Navigate to={state.userRole === 'teacher' ? '/teacher' : '/'} replace />;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Student Routes */}
            <Route path="/" element={<RoleGuard allow="student"><DashboardPage /></RoleGuard>} />
            <Route path="/syllabus" element={<RoleGuard allow="student"><SyllabusHubPage /></RoleGuard>} />
            <Route path="/tutor" element={<RoleGuard allow="student"><TutorPage /></RoleGuard>} />
            <Route path="/quiz" element={<RoleGuard allow="student"><QuizPage /></RoleGuard>} />
            <Route path="/review" element={<RoleGuard allow="student"><ReviewPage /></RoleGuard>} />
            <Route path="/planner" element={<RoleGuard allow="student"><PlannerPage /></RoleGuard>} />
            <Route path="/analytics" element={<RoleGuard allow="student"><AnalyticsPage /></RoleGuard>} />

            {/* Teacher Routes */}
            <Route path="/teacher" element={<RoleGuard allow="teacher"><ClassOverviewPage /></RoleGuard>} />
            <Route path="/teacher/students" element={<RoleGuard allow="teacher"><TeacherStudentsPage /></RoleGuard>} />
            <Route path="/teacher/heatmap" element={<RoleGuard allow="teacher"><TeacherHeatmapPage /></RoleGuard>} />
            <Route path="/teacher/materials" element={<RoleGuard allow="teacher"><TeacherMaterialsPage /></RoleGuard>} />
            <Route path="/teacher/assignments" element={<RoleGuard allow="teacher"><TeacherAssignmentsPage /></RoleGuard>} />
            <Route path="/teacher/announcements" element={<RoleGuard allow="teacher"><TeacherAnnouncementsPage /></RoleGuard>} />
            <Route path="/teacher/tutor-insights" element={<RoleGuard allow="teacher"><TeacherTutorInsightsPage /></RoleGuard>} />
            <Route path="/teacher/evaluation" element={<RoleGuard allow="teacher"><EvaluationPage /></RoleGuard>} />
            <Route path="/teacher/reports" element={<RoleGuard allow="teacher"><TeacherReportsPage /></RoleGuard>} />

            {/* Legacy /evaluation redirect */}
            <Route path="/evaluation" element={<EvaluationRedirect />} />
            <Route path="*" element={<FallbackRedirect />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
