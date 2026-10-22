import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

//load app's pages
import Login from './pages/login-page';
import Dashboard from './pages/main-dashboard';
import DetailedPageView from './pages/detailed-page-view';

export default function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard/:entryId/data" element={<DetailedPageView />} />
      </Routes>
    </BrowserRouter>
  );
}