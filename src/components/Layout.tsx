import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import BottomNav from './BottomNav';
import Header from './Header';

const Layout: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-zinc-50">Loading...</div>;
  }

  if (!user && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  const hideNavPaths = ['/login', '/hunt/:id/scan'];
  const shouldHideNav = hideNavPaths.some(path => {
    if (path.includes(':id')) {
      const regex = new RegExp('^' + path.replace(':id', '[^/]+') + '$');
      return regex.test(location.pathname);
    }
    return location.pathname === path;
  });

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 pb-16">
      {!shouldHideNav && <Header />}
      <main className="max-w-md mx-auto min-h-screen bg-white shadow-sm relative">
        <Outlet />
      </main>
      {!shouldHideNav && <BottomNav />}
    </div>
  );
};

export default Layout;
