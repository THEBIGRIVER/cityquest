import React from 'react';
import { useAuth } from '../lib/AuthContext';
import { logOut } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';
import { User, Trophy, Map, Settings, LogOut, Shield } from 'lucide-react';

const Profile: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();

  if (!userData) return null;

  return (
    <div className="bg-zinc-50 min-h-screen pb-20">
      <div className="bg-white px-6 pt-12 pb-8 shadow-sm text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-32 bg-emerald-600"></div>
        <div className="relative z-10 flex flex-col items-center">
          {userData.avatar ? (
            <img src={userData.avatar} alt="Profile" className="w-24 h-24 rounded-full border-4 border-white shadow-md mb-4 object-cover" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-3xl border-4 border-white shadow-md mb-4">
              {userData.name ? userData.name.charAt(0).toUpperCase() : '?'}
            </div>
          )}
          <h1 className="text-2xl font-black text-zinc-900">{userData.name || 'Anonymous'}</h1>
          <p className="text-zinc-500 text-sm mb-6">{userData.email}</p>
          
          <div className="flex space-x-4 w-full justify-center">
            <div className="bg-zinc-50 rounded-2xl p-4 flex-1 border border-zinc-100">
              <Trophy size={24} className="text-amber-500 mx-auto mb-2" />
              <div className="text-2xl font-black text-zinc-900">{userData.huntsCompleted || 0}</div>
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Missions Won</div>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-4 flex-1 border border-zinc-100">
              <Map size={24} className="text-emerald-500 mx-auto mb-2" />
              <div className="text-2xl font-black text-zinc-900">{userData.score || 0}</div>
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Total XP</div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="p-4 border-b border-zinc-100 flex items-center justify-between text-zinc-700 hover:bg-zinc-50 cursor-pointer">
            <div className="flex items-center space-x-3">
              <Settings size={20} className="text-zinc-400" />
              <span className="font-medium">Account Settings</span>
            </div>
          </div>
          {userData.role === 'admin' && (
            <div 
              onClick={() => navigate('/admin')}
              className="p-4 border-b border-zinc-100 flex items-center justify-between text-emerald-700 hover:bg-emerald-50 cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <Shield size={20} className="text-emerald-500" />
                <span className="font-bold">Admin Dashboard</span>
              </div>
            </div>
          )}
          <div 
            onClick={logOut}
            className="p-4 flex items-center justify-between text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <LogOut size={20} className="text-red-500" />
              <span className="font-medium">Log Out</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
