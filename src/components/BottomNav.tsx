import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Map, Trophy, User, Compass } from 'lucide-react';
import { clsx } from 'clsx';

const BottomNav: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Compass, label: 'Explore' },
    { path: '/my-hunts', icon: Map, label: 'My Hunts' },
    { path: '/leaderboard', icon: Trophy, label: 'Rank' },
    { path: '/profile', icon: User, label: 'Profile' }
  ];

  return (
    <nav className="fixed bottom-0 w-full bg-white border-t border-zinc-200 z-50 pb-safe">
      <div className="max-w-md mx-auto flex justify-around items-center h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                "flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors",
                isActive ? "text-emerald-600" : "text-zinc-500 hover:text-zinc-900"
              )}
            >
              <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
