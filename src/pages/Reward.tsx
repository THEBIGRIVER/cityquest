import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Trophy, Clock, Star, ArrowRight, Medal } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDistanceStrict } from 'date-fns';

const Reward: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [hunt, setHunt] = useState<any>(null);
  const [progress, setProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !user) return;
      try {
        const huntRef = doc(db, 'hunts', id);
        const huntSnap = await getDoc(huntRef);
        if (huntSnap.exists()) {
          setHunt({ id: huntSnap.id, ...huntSnap.data() });
        }

        const progressRef = doc(db, 'progress', `${user.uid}_${id}`);
        const progressSnap = await getDoc(progressRef);
        if (progressSnap.exists()) {
          setProgress(progressSnap.data());
        }
      } catch (err) {
        console.error("Error fetching reward data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user]);

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;
  if (!hunt || !progress) return <div className="p-6 text-center text-zinc-500 mt-20">Mission data not found</div>;

  const timeTaken = progress.timeFinished && progress.timeStarted 
    ? formatDistanceStrict(new Date(progress.timeStarted), new Date(progress.timeFinished))
    : 'Unknown';

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col pb-24">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="flex-1 flex flex-col items-center justify-center p-6 text-center mt-12"
      >
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-emerald-400 blur-3xl opacity-20 rounded-full"></div>
          <div className="w-32 h-32 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30 relative z-10 border-4 border-white">
            <Trophy size={56} strokeWidth={1.5} />
          </div>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className="absolute -bottom-2 -right-2 bg-amber-400 text-amber-900 p-2 rounded-full border-4 border-white z-20 shadow-lg"
          >
            <Star size={24} fill="currentColor" />
          </motion.div>
        </div>
        
        <h1 className="text-4xl font-black text-zinc-900 mb-3 tracking-tight">Mission Accomplished!</h1>
        <p className="text-zinc-500 mb-10 text-lg">You've successfully completed <span className="font-bold text-zinc-900">{hunt.title}</span>.</p>
        
        <div className="w-full max-w-sm space-y-4 mb-10">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white border border-zinc-200 rounded-3xl p-5 flex items-center shadow-sm"
          >
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mr-4">
              <Clock size={24} />
            </div>
            <div className="text-left flex-1">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Time Taken</p>
              <p className="text-xl font-black text-zinc-900">{timeTaken}</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white border border-zinc-200 rounded-3xl p-5 flex items-center shadow-sm"
          >
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mr-4">
              <Medal size={24} />
            </div>
            <div className="text-left flex-1">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-0.5">Points Earned</p>
              <p className="text-xl font-black text-zinc-900">+500 <span className="text-sm font-medium text-zinc-500">XP</span></p>
            </div>
          </motion.div>
        </div>
        
        <div className="w-full max-w-sm space-y-3">
          <Link 
            to="/leaderboard"
            className="w-full bg-zinc-900 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-zinc-900/20 hover:bg-zinc-800 transition-all active:scale-[0.98] flex items-center justify-center"
          >
            View Leaderboard <ArrowRight size={18} className="ml-2" />
          </Link>
          <Link 
            to="/"
            className="w-full bg-white text-zinc-900 font-bold py-4 px-6 rounded-2xl border border-zinc-200 hover:bg-zinc-50 transition-all active:scale-[0.98] flex items-center justify-center"
          >
            Find Another Mission
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Reward;
