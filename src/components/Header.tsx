import React from 'react';
import { useAuth } from '../lib/AuthContext';
import { MapPin } from 'lucide-react';

const Header: React.FC = () => {
  const { userData } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-100">
      <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-emerald-600">
          <MapPin size={24} className="fill-emerald-100" />
          <h1 className="font-bold text-lg tracking-tight">TreasureHunt</h1>
        </div>
        
        {userData && (
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <div className="text-xs font-semibold text-zinc-900">{userData.score || 0} XP</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Score</div>
            </div>
            {userData.avatar ? (
              <img src={userData.avatar} alt="Profile" className="w-8 h-8 rounded-full border border-zinc-200 object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                {userData.name ? userData.name.charAt(0).toUpperCase() : '?'}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
