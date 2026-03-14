import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Link } from 'react-router-dom';
import { MapPin, Trophy, CheckCircle, Clock, Play } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

const MyHunts: React.FC = () => {
  const { user } = useAuth();
  const [hunts, setHunts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyHunts = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'progress'), where('userId', '==', user.uid));
        const snapshot = await getDocs(q);
        
        const huntsData = [];
        for (const docSnap of snapshot.docs) {
          const progressData = docSnap.data();
          const huntRef = doc(db, 'hunts', progressData.huntId);
          const huntSnap = await getDoc(huntRef);
          
          if (huntSnap.exists()) {
            huntsData.push({
              id: huntSnap.id,
              ...huntSnap.data(),
              progress: progressData
            });
          }
        }
        
        // Sort by timeStarted descending
        huntsData.sort((a, b) => new Date(b.progress.timeStarted).getTime() - new Date(a.progress.timeStarted).getTime());
        setHunts(huntsData);
      } catch (error) {
        console.error("Error fetching my hunts", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyHunts();
  }, [user]);

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 space-y-6 pb-24"
    >
      <div className="flex items-center justify-between mb-2 px-2">
        <h2 className="text-3xl font-black text-zinc-900 tracking-tight">My Missions</h2>
      </div>
      
      {hunts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-zinc-100 shadow-sm">
          <MapPin size={48} className="mx-auto text-zinc-300 mb-4" />
          <p className="text-zinc-500 font-medium mb-6">You haven't joined any missions yet.</p>
          <Link to="/" className="inline-block bg-emerald-600 text-white font-bold py-3 px-8 rounded-full shadow-md hover:bg-emerald-700 transition-colors">
            Find a Mission
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {hunts.map((hunt, index) => {
            const isFinished = !!hunt.progress.timeFinished;
            
            return (
              <motion.div
                key={hunt.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link 
                  to={`/hunt/${hunt.id}${!isFinished ? '/play' : ''}`}
                  className="block bg-white border border-zinc-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all active:scale-[0.98] relative overflow-hidden"
                >
                  {isFinished && (
                    <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-black tracking-widest px-4 py-1.5 rounded-bl-2xl flex items-center shadow-sm">
                      <CheckCircle size={12} className="mr-1.5" /> COMPLETED
                    </div>
                  )}
                  
                  <div className="flex justify-between items-start mb-3">
                    <div className="pr-24">
                      <h4 className="text-lg font-bold text-zinc-900 leading-tight mb-1">{hunt.title}</h4>
                      <p className="text-sm text-zinc-500 line-clamp-1">{hunt.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-100">
                    <div className="flex items-center space-x-4 text-xs font-medium">
                      <div className="flex items-center text-zinc-600 bg-zinc-50 px-2.5 py-1.5 rounded-lg">
                        <Clock size={14} className="mr-1.5 text-zinc-400" />
                        Started {format(new Date(hunt.progress.timeStarted), 'MMM d')}
                      </div>
                    </div>
                    
                    {!isFinished ? (
                      <div className="bg-amber-50 text-amber-700 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center border border-amber-100">
                        <Play size={12} fill="currentColor" className="mr-1.5" />
                        Clue {hunt.progress.currentClue}
                      </div>
                    ) : (
                      <div className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center border border-emerald-100">
                        <Trophy size={12} className="mr-1.5" />
                        Finished
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

export default MyHunts;
