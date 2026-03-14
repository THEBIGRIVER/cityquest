import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Trophy, ChevronRight, Compass } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

interface Hunt {
  id: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
}

const Home: React.FC = () => {
  const [hunts, setHunts] = useState<Hunt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'hunts'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const huntsData: Hunt[] = [];
      snapshot.forEach((doc) => {
        huntsData.push({ id: doc.id, ...doc.data() } as Hunt);
      });
      setHunts(huntsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching hunts:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="p-6 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div></div>;
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 space-y-6 pb-24"
    >
      <div className="bg-emerald-600 text-white rounded-3xl p-6 shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-black mb-2 tracking-tight">Ready to explore?</h2>
          <p className="text-emerald-100 text-sm mb-6 font-medium">Find hidden QR codes around the city, solve clues, and earn points.</p>
          <button className="bg-white text-emerald-800 px-6 py-3 rounded-full text-sm font-bold shadow-sm hover:bg-emerald-50 transition-colors">
            How to play
          </button>
        </div>
        <MapPin size={160} className="absolute -right-8 -bottom-8 text-emerald-500 opacity-40" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4 px-2">
          <h3 className="text-xl font-black text-zinc-900 tracking-tight">Active Hunts</h3>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">{hunts.length} available</span>
        </div>

        {hunts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-zinc-100 shadow-sm">
            <Compass size={48} className="mx-auto text-zinc-300 mb-3" />
            <p className="text-zinc-500 font-medium">No active hunts right now.</p>
            <p className="text-zinc-400 text-sm mt-1">Check back later!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {hunts.map((hunt, index) => (
              <motion.div
                key={hunt.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link to={`/hunt/${hunt.id}`} className="block bg-white border border-zinc-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all active:scale-[0.98]">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="text-lg font-bold text-zinc-900 leading-tight mb-1">{hunt.title}</h4>
                      <p className="text-sm text-zinc-500 line-clamp-2">{hunt.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-100">
                    <div className="flex items-center space-x-4 text-xs font-medium">
                      <div className="flex items-center text-zinc-600 bg-zinc-50 px-2 py-1 rounded-lg">
                        <Clock size={14} className="mr-1.5 text-zinc-400" />
                        {hunt.endTime ? format(new Date(hunt.endTime), 'MMM d, h:mm a') : 'Ongoing'}
                      </div>
                    </div>
                    <div className="bg-emerald-50 text-emerald-700 p-2 rounded-full">
                      <ChevronRight size={16} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Home;
