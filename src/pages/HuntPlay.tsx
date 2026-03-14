import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { MapContainer, TileLayer, Marker, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Navigation, ScanLine, Lock, Unlock, AlertTriangle, CheckCircle2, Trophy } from 'lucide-react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const clueIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Haversine formula
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

const LocationUpdater: React.FC<{ position: [number, number] | null }> = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom());
    }
  }, [position, map]);
  return null;
};

const HuntPlay: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [hunt, setHunt] = useState<any>(null);
  const [clues, setClues] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !user) return;
      try {
        const huntRef = doc(db, 'hunts', id);
        const huntSnap = await getDoc(huntRef);
        if (huntSnap.exists()) {
          setHunt({ id: huntSnap.id, ...huntSnap.data() });
        } else {
          setError("Hunt not found");
          return;
        }

        const cluesQuery = query(collection(db, 'clues'), where('huntId', '==', id));
        const cluesSnap = await getDocs(cluesQuery);
        const cluesData = cluesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        cluesData.sort((a: any, b: any) => a.order - b.order);
        setClues(cluesData);

      } catch (err) {
        console.error("Error fetching game data", err);
        setError("Failed to load game data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user]);

  useEffect(() => {
    if (!id || !user) return;
    const progressRef = doc(db, 'progress', `${user.uid}_${id}`);
    const unsubscribe = onSnapshot(progressRef, (docSnap) => {
      if (docSnap.exists()) {
        setProgress({ id: docSnap.id, ...docSnap.data() });
      } else {
        navigate(`/hunt/${id}`); // Redirect if not joined
      }
    });
    return () => unsubscribe();
  }, [id, user, navigate]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newPos: [number, number] = [position.coords.latitude, position.coords.longitude];
        setUserLocation(newPos);
        
        if (progress && clues.length > 0) {
          const currentClueIndex = progress.currentClue - 1;
          if (currentClueIndex < clues.length) {
            const currentClue = clues[currentClueIndex];
            if (currentClue.location) {
              const dist = getDistance(newPos[0], newPos[1], currentClue.location.latitude, currentClue.location.longitude);
              setDistance(dist);
            } else {
              setDistance(null);
            }
          }
        }
      },
      (err) => {
        console.error("Geolocation error", err);
        setError("Please enable location services to play");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [progress, clues]);

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;
  if (error) return <div className="p-6 text-center text-red-500 mt-20 font-bold">{error}</div>;
  if (!hunt || !progress) return null;

  const currentClueIndex = progress.currentClue - 1;
  const isFinished = progress.timeFinished != null || currentClueIndex >= clues.length;
  const currentClue = !isFinished ? clues[currentClueIndex] : null;

  const getDistanceHint = () => {
    if (isFinished) return { text: "Finished!", color: "text-emerald-600", bg: "bg-emerald-100" };
    if (distance === null) return { text: "Locating...", color: "text-zinc-500", bg: "bg-zinc-100" };
    if (distance > 500) return { text: "Cold", color: "text-blue-600", bg: "bg-blue-100" };
    if (distance > 200) return { text: "Warm", color: "text-amber-600", bg: "bg-amber-100" };
    if (distance > 50) return { text: "Hot", color: "text-orange-600", bg: "bg-orange-100" };
    return { text: "Very Close!", color: "text-red-600", bg: "bg-red-100" };
  };

  const hint = getDistanceHint();

  return (
    <div className="flex flex-col h-screen bg-zinc-50 pb-16">
      <div className="h-1/2 relative">
        {userLocation ? (
          <MapContainer 
            center={userLocation} 
            zoom={16} 
            scrollWheelZoom={false} 
            className="h-full w-full z-0"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
              url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            />
            <Marker position={userLocation} icon={userIcon} />
            {currentClue && currentClue.location && (
              <>
                <Marker position={[currentClue.location.latitude, currentClue.location.longitude]} icon={clueIcon} />
                <Circle 
                  center={[currentClue.location.latitude, currentClue.location.longitude]} 
                  radius={50} // 50 meters unlock radius
                  pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.2, weight: 2, dashArray: '5, 5' }} 
                />
              </>
            )}
            <LocationUpdater position={userLocation} />
          </MapContainer>
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-zinc-200">
            <div className="flex flex-col items-center">
              <Navigation className="animate-pulse text-zinc-400 mb-2" size={48} />
              <p className="text-zinc-500 font-medium text-sm">Acquiring GPS signal...</p>
            </div>
          </div>
        )}
        
        <div className="absolute top-4 left-4 right-4 z-[400] flex justify-between items-start pointer-events-none">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-lg p-3 pointer-events-auto flex items-center space-x-3 border border-zinc-100">
            <div className={clsx("w-10 h-10 rounded-full flex items-center justify-center", hint.bg, hint.color)}>
              <MapPin size={20} />
            </div>
            <div>
              <div className="text-[10px] uppercase font-black text-zinc-400 tracking-widest">Radar</div>
              <div className={clsx("font-black text-lg leading-none tracking-tight", hint.color)}>{hint.text}</div>
            </div>
          </div>
          
          {!isFinished && (
            <button 
              onClick={() => navigate(`/hunt/${id}/scan`)}
              className="bg-zinc-900 text-white rounded-2xl p-4 shadow-xl pointer-events-auto hover:bg-zinc-800 transition-transform active:scale-95 flex items-center justify-center"
            >
              <ScanLine size={24} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bg-white rounded-t-[2rem] -mt-6 z-10 p-6 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black tracking-tight text-zinc-900">Mission Log</h2>
          <div className="bg-zinc-100 text-zinc-600 px-3 py-1 rounded-full text-xs font-bold">
            {isFinished ? 'Completed' : `Clue ${progress.currentClue} of ${clues.length}`}
          </div>
        </div>
        
        {isFinished ? (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-emerald-50 border border-emerald-100 rounded-3xl p-8 text-center"
          >
            <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trophy size={40} className="text-emerald-600" />
            </div>
            <h3 className="text-2xl font-black text-emerald-900 mb-2">Mission Accomplished!</h3>
            <p className="text-emerald-700 font-medium mb-6">You have successfully found all the clues and completed the hunt.</p>
            <button 
              onClick={() => navigate('/')}
              className="bg-emerald-600 text-white font-bold py-3 px-8 rounded-full shadow-md hover:bg-emerald-700 transition-colors"
            >
              Return to Base
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-200 before:to-transparent">
            {clues.map((clue, index) => {
              const isUnlocked = index < progress.currentClue;
              const isCurrent = index === progress.currentClue - 1;
              const isCompleted = index < progress.currentClue - 1;

              return (
                <div key={clue.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className={clsx(
                    "flex items-center justify-center w-12 h-12 rounded-full border-4 border-white shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10",
                    isCompleted ? "bg-emerald-500 text-white" : isCurrent ? "bg-amber-500 text-white" : "bg-zinc-200 text-zinc-400"
                  )}>
                    {isCompleted ? <CheckCircle2 size={20} /> : isCurrent ? <Unlock size={20} /> : <Lock size={20} />}
                  </div>
                  
                  <div className={clsx(
                    "w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] p-5 rounded-3xl border shadow-sm transition-all",
                    isCurrent ? "bg-white border-amber-200 shadow-amber-100/50" : isCompleted ? "bg-zinc-50 border-zinc-200 opacity-70" : "bg-zinc-50 border-zinc-100 opacity-50"
                  )}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={clsx(
                        "text-[10px] font-black uppercase tracking-widest",
                        isCurrent ? "text-amber-600" : isCompleted ? "text-emerald-600" : "text-zinc-400"
                      )}>
                        Clue {index + 1}
                      </span>
                    </div>
                    {isUnlocked ? (
                      <div>
                        <p className="font-bold text-zinc-900 leading-snug">{clue.clueText}</p>
                        {isCurrent && distance !== null && (
                          <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center text-xs font-bold text-zinc-500">
                            <Navigation size={14} className="mr-1.5 text-amber-500" />
                            {distance > 1000 ? `${(distance / 1000).toFixed(1)} km away` : `${Math.round(distance)} meters away`}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-400 font-medium flex items-center">
                        <Lock size={14} className="mr-1.5" /> Locked
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default HuntPlay;
