import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './lib/AuthContext';
import Layout from './components/Layout';

import Home from './pages/Home';
import Login from './pages/Login';
import Profile from './pages/Profile';
import HuntDetails from './pages/HuntDetails';
import HuntPlay from './pages/HuntPlay';
import ScanQR from './pages/ScanQR';
import Reward from './pages/Reward';
import Leaderboard from './pages/Leaderboard';
import AdminDashboard from './pages/AdminDashboard';
import MyHunts from './pages/MyHunts';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="my-hunts" element={<MyHunts />} />
            <Route path="profile" element={<Profile />} />
            <Route path="hunt/:id" element={<HuntDetails />} />
            <Route path="hunt/:id/play" element={<HuntPlay />} />
            <Route path="hunt/:id/scan" element={<ScanQR />} />
            <Route path="hunt/:id/reward" element={<Reward />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="admin" element={<AdminDashboard />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
