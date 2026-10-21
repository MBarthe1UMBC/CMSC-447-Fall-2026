import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

//load app's pages
import Login from './pages/login-page';
import Dashboard from './pages/main-dashboard';

export default function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}