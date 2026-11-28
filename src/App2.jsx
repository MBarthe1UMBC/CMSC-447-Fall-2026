import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

//load app's pages
import Login from './pages/login-page';
import SignUp from './pages/sign-up-page';
import Dashboard from './pages/main-dashboard';
import UserRequests from './pages/user-requests-page';
import DetailedPageView from './pages/detailed-page-view';
import ReportPreview from './pages/report-preview';
import AdminUsersPage from './pages/admin-users-page';
import ProtectedRoute from './utilities/ProtectedRoute';
import { ReportProvider } from './utilities/ReportProvider';
import './styles/DatasetCharts.css';

export default function App() {

  return (
    <BrowserRouter>
      <ReportProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route
            path="/dashboard/user-requests"
            element={<ProtectedRoute adminOnly><UserRequests /></ProtectedRoute>}
          />
          <Route
            path="/dashboard/users"
            element={<ProtectedRoute adminOnly><AdminUsersPage /></ProtectedRoute>}
          />
          <Route
            path="/dashboard/:entryId/data"
            element={<ProtectedRoute><DetailedPageView /></ProtectedRoute>}
          />
          <Route
            path="/dashboard/report"
            element={<ProtectedRoute><ReportPreview /></ProtectedRoute>}
          />
        </Routes>
      </ReportProvider>
    </BrowserRouter>
  );
}