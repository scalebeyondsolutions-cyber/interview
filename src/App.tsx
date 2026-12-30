import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { QuestionsPage } from './pages/QuestionsPage';
import { ExamsPage } from './pages/ExamsPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { CandidateExamMapPage } from './pages/CandidateExamMapPage';
import { AssignExamPage } from './pages/AssignExamPage';
import { MyExamsPage } from './pages/portal/MyExamsPage';
import { OnlineExamPage } from './pages/portal/OnlineExamPage';
import { MyResultsPage } from './pages/portal/MyResultsPage';
import { ExamWiseReportPage } from './pages/ExamWiseReportPage';
import { RolesPage } from './pages/settings/RolesPage';
import { ManageRolePagesPage } from './pages/settings/ManageRolePagesPage';
import { UsersPage } from './pages/settings/UsersPage';
import { MasterDataPage } from './pages/settings/MasterDataPage';
import { AppSettingsPage } from './pages/settings/AppSettingsPage';

const ProtectedPage: React.FC<{ pageKey: string; children: React.ReactNode }> = ({ pageKey, children }) => {
  const { user, loading, hasPage, allowedPages } = useAuth();
  if (loading) return <div style={{ padding: 24 }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!hasPage(pageKey)) {
    const fallback = allowedPages[0]?.route_path;
    if (fallback && fallback !== window.location.pathname) {
      return <Navigate to={fallback} replace />;
    }
    return <div className="card">Access Denied: Your role does not have permission to view this page.</div>;
  }
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { user, loading, allowedPages } = useAuth();
  if (loading) return <div style={{ padding: 24 }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  const first = allowedPages[0]?.route_path || '/dashboard';
  return <Navigate to={first} replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/portal/exam/:attemptId"
            element={
              <ProtectedPage pageKey="my_exams">
                <OnlineExamPage />
              </ProtectedPage>
            }
          />
          <Route path="/" element={<Layout />}>
            <Route index element={<RootRedirect />} />
            <Route path="dashboard" element={<ProtectedPage pageKey="dashboard"><DashboardPage /></ProtectedPage>} />
            <Route path="questions" element={<ProtectedPage pageKey="questions"><QuestionsPage /></ProtectedPage>} />
            <Route path="exams" element={<ProtectedPage pageKey="exams"><ExamsPage /></ProtectedPage>} />
            <Route path="candidates" element={<ProtectedPage pageKey="candidates"><CandidatesPage /></ProtectedPage>} />
            <Route path="candidate-exam-map" element={<ProtectedPage pageKey="candidate_exam_map"><CandidateExamMapPage /></ProtectedPage>} />
            <Route path="candidate-exam-map/assign" element={<ProtectedPage pageKey="candidate_exam_map"><AssignExamPage /></ProtectedPage>} />
            <Route path="my-exams" element={<ProtectedPage pageKey="my_exams"><MyExamsPage /></ProtectedPage>} />
            <Route path="my-results" element={<ProtectedPage pageKey="my_results"><MyResultsPage /></ProtectedPage>} />
            <Route path="reports/exam-wise" element={<ProtectedPage pageKey="exam_wise_report"><ExamWiseReportPage /></ProtectedPage>} />
            <Route path="settings/roles" element={<ProtectedPage pageKey="roles"><RolesPage /></ProtectedPage>} />
            <Route path="settings/roles/:id/pages" element={<ProtectedPage pageKey="roles"><ManageRolePagesPage /></ProtectedPage>} />
            <Route path="settings/users" element={<ProtectedPage pageKey="users"><UsersPage /></ProtectedPage>} />
            <Route path="settings/master-data" element={<ProtectedPage pageKey="master_data"><MasterDataPage /></ProtectedPage>} />
            <Route path="settings/app" element={<ProtectedPage pageKey="app_settings"><AppSettingsPage /></ProtectedPage>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
