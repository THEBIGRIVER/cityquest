import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Trophy, Medal } from 'lucide-react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

interface LeaderboardUser {
  uid: string;
  name: string;
  score: number;
  huntsCompleted: number;
  avatar: string;
}

const Leaderboard: React.FC = () => {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('score', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData: LeaderboardUser[] = [];
      snapshot.forEach((doc) => {
        usersData.push(doc.data() as LeaderboardUser);
      });
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching leaderboard:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;

  return (
    <div className="bg-zinc-50 min-h-screen pb-24">
      <div className="bg-emerald-600 pt-16 pb-24 px-6 rounded-b-[40px] shadow-md text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-emerald-500 blur-3xl opacity-50 rounded-full transform -translate-y-1/2"></div>
        <h1 className="text-4xl font-black text-white mb-2 relative z-10 tracking-tight">Leaderboard</h1>
        <p className="text-emerald-100 text-sm font-medium relative z-10">Top explorers worldwide</p>
        <Trophy size={160} className="absolute -right-10 -top-10 text-emerald-500 opacity-20" />
      </div>

      <div className="-mt-16 px-4 space-y-3 relative z-10 max-w-md mx-auto">
        {users.map((user, index) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            key={user.uid} 
            className={clsx(
              "bg-white rounded-3xl p-4 flex items-center shadow-sm border transition-all hover:shadow-md",
              index === 0 ? "border-yellow-400 shadow-yellow-400/20" : 
              index === 1 ? "border-zinc-300 shadow-zinc-300/20" : 
              index === 2 ? "border-amber-600 shadow-amber-600/20" : 
              "border-zinc-100"
            )}
          >
            <div className="w-10 flex justify-center mr-2">
              {index === 0 ? <Medal size={28} className="text-yellow-500 drop-shadow-sm" /> :
               index === 1 ? <Medal size={28} className="text-zinc-400 drop-shadow-sm" /> :
               index === 2 ? <Medal size={28} className="text-amber-600 drop-shadow-sm" /> :
               <span className="font-black text-zinc-400 text-lg">{index + 1}</span>}
            </div>
            
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full mr-4 border-2 border-zinc-100 object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-lg mr-4 border-2 border-emerald-50">
                {user.name ? user.name.charAt(0).toUpperCase() : '?'}
              </div>
            )}
            
            <div className="flex-1">
              <h3 className="font-bold text-zinc-900 text-lg leading-tight">{user.name || 'Anonymous'}</h3>
              <p className="text-xs font-medium text-zinc-500 mt-0.5">{user.huntsCompleted || 0} missions completed</p>
            </div>
            
            <div className="text-right ml-2 bg-zinc-50 px-3 py-2 rounded-2xl border border-zinc-100">
              <div className="font-black text-emerald-600 text-lg leading-none">{user.score || 0}</div>
              <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mt-1">XP</div>
            </div>
          </motion.div>
        ))}
        
        {users.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl border border-zinc-100 shadow-sm">
            <Trophy size={48} className="mx-auto text-zinc-300 mb-4" />
            <p className="text-zinc-500 font-medium">No explorers on the leaderboard yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
