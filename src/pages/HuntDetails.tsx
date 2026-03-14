import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { MapPin, Clock, Trophy, AlertCircle, Play, ChevronLeft } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

const HuntDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hunt, setHunt] = useState<any>(null);
  const [clueCount, setClueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [alreadyJoined, setAlreadyJoined] = useState(false);

  useEffect(() => {
    const fetchHunt = async () => {
      if (!id || !user) return;
      try {
        const docRef = doc(db, 'hunts', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setHunt({ id: docSnap.id, ...docSnap.data() });
        }

        // Get total clues
        const cluesQuery = query(collection(db, 'clues'), where('huntId', '==', id));
        const cluesSnap = await getDocs(cluesQuery);
        setClueCount(cluesSnap.size);

        // Check if already joined
        const progressRef = doc(db, 'progress', `${user.uid}_${id}`);
        const progressSnap = await getDoc(progressRef);
        if (progressSnap.exists()) {
          setAlreadyJoined(true);
        }
      } catch (error) {
        console.error("Error fetching hunt details", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHunt();
  }, [id, user]);

  const handleJoin = async () => {
    if (!id || !user || !hunt) return;
    setJoining(true);
    try {
      const progressRef = doc(db, 'progress', `${user.uid}_${id}`);
      await setDoc(progressRef, {
        userId: user.uid,
        huntId: id,
        currentClue: 1, // Start with first clue
        timeStarted: new Date().toISOString()
      });
      navigate(`/hunt/${id}/play`);
    } catch (error) {
      console.error("Error joining hunt", error);
      alert("Failed to join hunt. Please try again.");
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;
  if (!hunt) return <div className="p-6 text-center mt-20 font-bold text-zinc-500">Hunt not found</div>;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pb-32 bg-zinc-50 min-h-screen"
    >
      <div className="h-64 bg-emerald-600 relative overflow-hidden rounded-b-[3rem] shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
        
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 z-20 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>

        <div className="absolute bottom-8 left-6 right-6 text-white z-20">
          <div className="bg-emerald-500/80 backdrop-blur-md text-xs font-bold px-3 py-1.5 rounded-full inline-block mb-3 border border-emerald-400/30 shadow-sm">
            {clueCount} Clues
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight">{hunt.title}</h1>
        </div>
        
        {/* Decorative background elements */}
        <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-500 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute -left-10 top-20 w-32 h-32 bg-emerald-400 rounded-full blur-3xl opacity-30"></div>
      </div>

      <div className="p-6 space-y-6 -mt-6 relative z-30">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-sm border border-zinc-100 p-5 flex justify-between items-center"
        >
          <div className="flex flex-col items-center justify-center flex-1 border-r border-zinc-100">
            <Trophy size={28} className="text-amber-500 mb-2" />
            <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest mb-1">Reward</span>
            <span className="font-bold text-zinc-900 text-center text-sm">Points & Badges</span>
          </div>
          <div className="flex flex-col items-center justify-center flex-1 border-r border-zinc-100">
            <MapPin size={28} className="text-blue-500 mb-2" />
            <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest mb-1">Clues</span>
            <span className="font-bold text-zinc-900 text-sm">{clueCount} Locations</span>
          </div>
          <div className="flex flex-col items-center justify-center flex-1">
            <Clock size={28} className="text-purple-500 mb-2" />
            <span className="text-[10px] text-zinc-400 uppercase font-black tracking-widest mb-1">Ends</span>
            <span className="font-bold text-zinc-900 text-xs text-center">
              {hunt.endTime ? format(new Date(hunt.endTime), 'MMM d') : 'N/A'}
            </span>
          </div>
        </motion.div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-4 bg-white p-6 rounded-3xl shadow-sm border border-zinc-100"
        >
          <h3 className="font-black text-xl text-zinc-900 tracking-tight">Mission Briefing</h3>
          <p className="text-zinc-600 text-sm leading-relaxed whitespace-pre-wrap">
            {hunt.description}
          </p>
          
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100/50 flex items-start space-x-3 mt-6">
            <AlertCircle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-amber-900 text-sm">How to play</h4>
              <p className="text-amber-700/80 text-xs mt-1.5 leading-relaxed">
                Follow the clues to find hidden QR codes. You must be within 50 meters of the location to scan and unlock the next clue.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-zinc-100 p-4 pb-safe z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
        {alreadyJoined ? (
          <button 
            onClick={() => navigate(`/hunt/${id}/play`)}
            className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] flex items-center justify-center space-x-2"
          >
            <Play size={20} fill="currentColor" />
            <span>Resume Mission</span>
          </button>
        ) : (
          <button 
            onClick={handleJoin}
            disabled={joining}
            className="w-full bg-zinc-900 text-white font-black py-4 rounded-2xl shadow-lg shadow-zinc-900/20 hover:bg-zinc-800 disabled:bg-zinc-300 disabled:text-zinc-500 disabled:shadow-none transition-all active:scale-[0.98] flex items-center justify-center space-x-2"
          >
            {joining ? 'Initializing...' : 'Accept Mission'}
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default HuntDetails;
