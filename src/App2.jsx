import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

//load app's pages
import Login from './pages/login-page';
import Dashboard from './pages/main-dashboard';
import DetailedPageView from './pages/detailed-page-view';
import ReportPreview from './pages/report-preview';
import AdminUsersPage from './pages/admin-users-page';
import { ReportProvider } from './utilities/ReportProvider';
import './styles/DatasetCharts.css';

export default function App() {

  return (
    <BrowserRouter>
      <ReportProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/:entryId/data" element={<DetailedPageView />} />
          <Route path="/dashboard/report" element={<ReportPreview />} />
          <Route path="/dashboard/users" element={<AdminUsersPage />} />
        </Routes>
      </ReportProvider>
    </BrowserRouter>
  );
}