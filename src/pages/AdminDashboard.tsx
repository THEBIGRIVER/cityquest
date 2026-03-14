import React, { useEffect, useState } from 'react';
import { collection, query, getDocs, doc, setDoc, deleteDoc, addDoc, where, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Navigate } from 'react-router-dom';
import { Plus, Trash2, Edit2, MapPin, ChevronLeft, QrCode, Users, Image as ImageIcon, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';

const AdminDashboard: React.FC = () => {
  const { userData } = useAuth();
  const [hunts, setHunts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [view, setView] = useState<'hunts' | 'hunt_details' | 'clue_edit'>('hunts');
  const [selectedHunt, setSelectedHunt] = useState<any>(null);
  const [clues, setClues] = useState<any[]>([]);
  const [progress, setProgress] = useState<any[]>([]);
  
  const [editingClue, setEditingClue] = useState<any>(null);

  useEffect(() => {
    const fetchHunts = async () => {
      try {
        const huntsSnap = await getDocs(query(collection(db, 'hunts')));
        const huntsData = huntsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setHunts(huntsData);
      } catch (error) {
        console.error("Error fetching hunts", error);
      } finally {
        setLoading(false);
      }
    };

    if (userData?.role === 'admin') {
      fetchHunts();
    } else {
      setLoading(false);
    }
  }, [userData, view]);

  const loadHuntDetails = async (hunt: any) => {
    setSelectedHunt(hunt);
    setView('hunt_details');
    
    try {
      // Load clues
      const cluesSnap = await getDocs(query(collection(db, 'clues'), where('huntId', '==', hunt.id), orderBy('order')));
      setClues(cluesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      // Load progress
      const progressSnap = await getDocs(query(collection(db, 'progress'), where('huntId', '==', hunt.id)));
      setProgress(progressSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error loading hunt details", error);
    }
  };

  const handleDeleteHunt = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this hunt? This will not delete associated clues/progress.')) {
      try {
        await deleteDoc(doc(db, 'hunts', id));
        setHunts(hunts.filter(h => h.id !== id));
      } catch (error) {
        console.error("Error deleting hunt", error);
      }
    }
  };

  const handleCreateHunt = async () => {
    const title = prompt("Enter hunt title:");
    if (!title) return;
    
    const description = prompt("Enter hunt description:");
    if (!description) return;

    try {
      const newHunt = {
        title,
        description,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 86400000 * 30).toISOString(), // 30 days from now
      };
      
      const docRef = await addDoc(collection(db, 'hunts'), newHunt);
      setHunts([...hunts, { id: docRef.id, ...newHunt }]);
    } catch (error) {
      console.error("Error creating hunt", error);
      alert("Failed to create hunt");
    }
  };

  const handleCreateClue = () => {
    setEditingClue({
      huntId: selectedHunt.id,
      clueText: "",
      location: { latitude: 0, longitude: 0 },
      qrCode: `QR_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      order: clues.length + 1,
      image: ""
    });
    setView('clue_edit');
  };

  const handleEditClue = (clue: any) => {
    setEditingClue(clue);
    setView('clue_edit');
  };

  const handleDeleteClue = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this clue?')) {
      try {
        await deleteDoc(doc(db, 'clues', id));
        setClues(clues.filter(c => c.id !== id));
      } catch (error) {
        console.error("Error deleting clue", error);
      }
    }
  };

  const saveClue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { id, ...clueData } = editingClue;
      
      // Ensure image is either a string or not present
      if (clueData.image === "") {
        delete clueData.image;
      }

      if (id) {
        await setDoc(doc(db, 'clues', id), clueData);
      } else {
        await addDoc(collection(db, 'clues'), clueData);
      }
      alert("Clue saved!");
      loadHuntDetails(selectedHunt); // Reload clues
    } catch (error) {
      console.error("Error saving clue", error);
      alert("Failed to save clue");
    }
  };

  const handleResetProgress = async () => {
    if (window.confirm('Are you sure you want to reset ALL player progress for this hunt? This cannot be undone.')) {
      try {
        for (const p of progress) {
          await deleteDoc(doc(db, 'progress', p.id));
        }
        setProgress([]);
        alert("Progress reset successfully.");
      } catch (error) {
        console.error("Error resetting progress", error);
        alert("Failed to reset progress");
      }
    }
  };

  if (loading) return <div className="p-6 flex justify-center items-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div></div>;
  if (userData?.role !== 'admin') return <Navigate to="/" />;

  return (
    <div className="p-4 pb-24 bg-zinc-50 min-h-screen">
      <div className="flex items-center mb-6">
        {view !== 'hunts' && (
          <button onClick={() => view === 'clue_edit' ? setView('hunt_details') : setView('hunts')} className="mr-3 p-2 bg-white rounded-full shadow-sm">
            <ChevronLeft size={20} />
          </button>
        )}
        <h1 className="text-2xl font-black text-zinc-900">
          {view === 'hunts' ? 'Admin Dashboard' : view === 'hunt_details' ? selectedHunt?.title : 'Edit Clue'}
        </h1>
      </div>

      {view === 'hunts' && (
        <div className="space-y-4">
          <button 
            onClick={handleCreateHunt}
            className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl shadow-sm hover:bg-emerald-700 flex items-center justify-center space-x-2"
          >
            <Plus size={20} />
            <span>Create New Hunt</span>
          </button>

          {hunts.map(hunt => (
            <div 
              key={hunt.id} 
              onClick={() => loadHuntDetails(hunt)}
              className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 cursor-pointer hover:border-emerald-300 transition-colors"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-zinc-900">{hunt.title}</h3>
              </div>
              <p className="text-sm text-zinc-500 line-clamp-2 mb-4">{hunt.description}</p>
              <div className="flex justify-between items-center pt-3 border-t border-zinc-100">
                <div className="text-xs text-zinc-500">
                  Starts: {format(new Date(hunt.startTime), 'MMM d, yyyy')}
                </div>
                <button onClick={(e) => handleDeleteHunt(hunt.id, e)} className="p-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'hunt_details' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200">
            <h3 className="font-bold text-zinc-900 mb-4 flex items-center"><Users size={18} className="mr-2 text-emerald-600" /> Player Progress</h3>
            <div className="flex justify-between items-center mb-4">
              <div className="text-sm text-zinc-600">Total Players: <span className="font-bold text-zinc-900">{progress.length}</span></div>
              <button onClick={handleResetProgress} className="text-xs text-red-600 font-bold px-3 py-1.5 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">Reset All</button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {progress.map(p => (
                <div key={p.id} className="flex justify-between items-center text-sm p-2 bg-zinc-50 rounded-lg">
                  <span className="truncate w-32">{p.userId}</span>
                  <span className="font-bold text-emerald-600">Clue {p.currentClue}</span>
                  {p.timeFinished && <CheckCircle size={14} className="text-emerald-500" />}
                </div>
              ))}
              {progress.length === 0 && <div className="text-sm text-zinc-500 italic">No players yet.</div>}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-zinc-900 text-lg">Clues</h3>
              <button 
                onClick={handleCreateClue}
                className="bg-emerald-100 text-emerald-700 font-bold px-3 py-1.5 rounded-lg flex items-center text-sm hover:bg-emerald-200 transition-colors"
              >
                <Plus size={16} className="mr-1" /> Add Clue
              </button>
            </div>

            <div className="space-y-4">
              {clues.map((clue, index) => (
                <div key={clue.id} className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-zinc-900">Clue {clue.order}</h4>
                    <div className="flex space-x-2">
                      <button onClick={() => handleEditClue(clue)} className="p-1.5 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => handleDeleteClue(clue.id)} className="p-1.5 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-700 mb-3">{clue.clueText}</p>
                  
                  <div className="flex flex-wrap gap-2 text-xs">
                    <div className="flex items-center text-zinc-500 bg-zinc-50 px-2 py-1 rounded-md">
                      <MapPin size={12} className="mr-1" /> {clue.location.latitude.toFixed(4)}, {clue.location.longitude.toFixed(4)}
                    </div>
                    <div className="flex items-center text-zinc-500 bg-zinc-50 px-2 py-1 rounded-md">
                      <QrCode size={12} className="mr-1" /> {clue.qrCode}
                    </div>
                  </div>
                </div>
              ))}
              {clues.length === 0 && (
                <div className="text-center p-8 bg-white rounded-2xl border border-zinc-200 text-zinc-500">
                  No clues added yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'clue_edit' && editingClue && (
        <form onSubmit={saveClue} className="space-y-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-zinc-200 space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Order</label>
              <input 
                type="number" 
                value={editingClue.order} 
                onChange={e => setEditingClue({...editingClue, order: parseInt(e.target.value)})}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Clue Text</label>
              <textarea 
                value={editingClue.clueText} 
                onChange={e => setEditingClue({...editingClue, clueText: e.target.value})}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[100px]"
                required
                placeholder="Enter the riddle or hint..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Latitude</label>
                <input 
                  type="number" 
                  step="any"
                  value={editingClue.location.latitude} 
                  onChange={e => setEditingClue({...editingClue, location: {...editingClue.location, latitude: parseFloat(e.target.value)}})}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Longitude</label>
                <input 
                  type="number" 
                  step="any"
                  value={editingClue.location.longitude} 
                  onChange={e => setEditingClue({...editingClue, location: {...editingClue.location, longitude: parseFloat(e.target.value)}})}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>
            
            <button 
              type="button"
              onClick={() => {
                if (navigator.geolocation) {
                  navigator.geolocation.getCurrentPosition(
                    (position) => {
                      setEditingClue({
                        ...editingClue,
                        location: {
                          latitude: position.coords.latitude,
                          longitude: position.coords.longitude
                        }
                      });
                    },
                    (error) => alert("Error getting location: " + error.message)
                  );
                }
              }}
              className="w-full py-2 bg-blue-50 text-blue-600 font-bold rounded-xl flex items-center justify-center text-sm"
            >
              <MapPin size={16} className="mr-2" /> Use Current Location
            </button>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">QR Code Secret</label>
              <div className="flex space-x-2">
                <input 
                  type="text" 
                  value={editingClue.qrCode} 
                  onChange={e => setEditingClue({...editingClue, qrCode: e.target.value})}
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-sm"
                  required
                />
                <button 
                  type="button"
                  onClick={() => setEditingClue({...editingClue, qrCode: `QR_${Date.now()}_${Math.random().toString(36).substring(7)}`})}
                  className="px-4 bg-zinc-200 text-zinc-700 font-bold rounded-xl text-sm"
                >
                  Generate
                </button>
              </div>
            </div>

            {editingClue.qrCode && (
              <div className="flex flex-col items-center justify-center p-4 bg-zinc-50 rounded-xl border border-zinc-200">
                <p className="text-xs text-zinc-500 mb-2 font-bold uppercase">Printable QR Code</p>
                <div className="bg-white p-2 rounded-lg shadow-sm">
                  <QRCodeSVG value={editingClue.qrCode} size={150} />
                </div>
                <p className="text-[10px] text-zinc-400 mt-2 text-center">Players will scan this to unlock the clue.</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase mb-1">Image URL (Optional)</label>
              <div className="flex items-center bg-zinc-50 border border-zinc-200 rounded-xl px-3 focus-within:ring-2 focus-within:ring-emerald-500">
                <ImageIcon size={18} className="text-zinc-400 mr-2" />
                <input 
                  type="url" 
                  value={editingClue.image || ''} 
                  onChange={e => setEditingClue({...editingClue, image: e.target.value})}
                  className="w-full bg-transparent py-3 text-zinc-900 focus:outline-none"
                  placeholder="https://..."
                />
              </div>
              {editingClue.image && (
                <img src={editingClue.image} alt="Clue preview" className="mt-2 w-full h-32 object-cover rounded-xl border border-zinc-200" />
              )}
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl shadow-md hover:bg-emerald-700 transition-colors"
          >
            Save Clue
          </button>
        </form>
      )}
    </div>
  );
};

export default AdminDashboard;
