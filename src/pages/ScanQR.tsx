import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { doc, getDoc, updateDoc, setDoc, increment, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

const ScanQR: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number, longitude: number } | null>(null);

  useEffect(() => {
    // Get user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (err) => {
          console.error("Error getting location", err);
          // We don't set error here, let the backend handle missing location if required
        },
        { enableHighAccuracy: true }
      );
    }

    // Initialize scanner
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
      false
    );

    scanner.render(onScanSuccess, onScanFailure);

    function onScanSuccess(decodedText: string) {
      scanner.clear();
      setScanResult(decodedText);
      validateQR(decodedText);
    }

    function onScanFailure(error: any) {
      // Handle scan failure silently
    }

    return () => {
      scanner.clear().catch(console.error);
    };
  }, []);

  const validateQR = async (code: string) => {
    if (!id || !user) return;
    setValidating(true);
    setError(null);

    try {
      // Try backend validation first
      const response = await fetch('/api/scan-clue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          huntId: id, 
          userId: user.uid, 
          qrCode: code,
          userLocation: userLocation 
        })
      });
      
      const data = await response.json();
      
      if (response.status === 501) {
        // Fallback to client-side validation if backend isn't fully configured
        await clientSideValidation(code);
        return;
      }
      
      if (!response.ok) {
        setError(data.error || "Validation failed");
        setValidating(false);
        return;
      }
      
      // Success
      navigate(`/hunt/${id}/play`);
    } catch (err) {
      console.error("Backend validation error", err);
      // Fallback to client side if network error
      await clientSideValidation(code);
    }
  };

  const clientSideValidation = async (code: string) => {
    try {
      const huntRef = doc(db, 'hunts', id as string);
      const huntSnap = await getDoc(huntRef);
      
      if (!huntSnap.exists()) {
        setError("Hunt not found.");
        setValidating(false);
        return;
      }

      // Check participant status
      const progressRef = doc(db, 'progress', `${user?.uid}_${id}`);
      const progressSnap = await getDoc(progressRef);
      
      if (!progressSnap.exists()) {
        setError("You haven't joined this hunt.");
        setValidating(false);
        return;
      }

      const progressData = progressSnap.data();

      if (progressData.timeFinished) {
        setError("You have already completed this hunt.");
        setValidating(false);
        return;
      }

      // Get current clue
      const cluesQuery = query(collection(db, 'clues'), where('huntId', '==', id), where('order', '==', progressData.currentClue));
      const cluesSnap = await getDocs(cluesQuery);

      if (cluesSnap.empty) {
        setError("Clue not found.");
        setValidating(false);
        return;
      }

      const currentClue = cluesSnap.docs[0].data();

      if (code !== currentClue.qrCode) {
        setError("Invalid QR code for this clue.");
        setValidating(false);
        return;
      }

      // Check if there is a next clue
      const nextCluesQuery = query(collection(db, 'clues'), where('huntId', '==', id), where('order', '==', progressData.currentClue + 1));
      const nextCluesSnap = await getDocs(nextCluesQuery);

      if (nextCluesSnap.empty) {
        // Hunt finished
        await updateDoc(progressRef, { timeFinished: new Date().toISOString() });
        const userRef = doc(db, 'users', user?.uid as string);
        await updateDoc(userRef, { 
          huntsCompleted: increment(1),
          score: increment(500)
        });
      } else {
        // Next clue
        await updateDoc(progressRef, { currentClue: increment(1) });
        const userRef = doc(db, 'users', user?.uid as string);
        await updateDoc(userRef, { 
          score: increment(100)
        });
      }

      // Navigate back to play screen
      navigate(`/hunt/${id}/play`);

    } catch (err) {
      console.error("Validation error", err);
      setError("An error occurred while validating the code.");
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col relative">
      <div className="p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={() => navigate(-1)} className="p-2 bg-white/10 rounded-full backdrop-blur-md">
          <X size={24} />
        </button>
        <h2 className="font-bold">Scan QR Code</h2>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6">
        {!scanResult && !error && (
          <div className="w-full max-w-sm bg-white/5 p-4 rounded-3xl backdrop-blur-md border border-white/10">
            <div id="reader" className="w-full rounded-2xl overflow-hidden bg-black"></div>
            <p className="text-center text-sm text-zinc-400 mt-4">Point your camera at the hidden QR code</p>
          </div>
        )}

        {validating && (
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            <p className="font-medium animate-pulse">Validating code...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-6 flex flex-col items-center text-center max-w-sm w-full">
            <AlertCircle size={48} className="text-red-500 mb-4" />
            <h3 className="text-xl font-bold text-red-500 mb-2">Scan Failed</h3>
            <p className="text-red-200 mb-6">{error}</p>
            <button 
              onClick={() => { setError(null); setScanResult(null); window.location.reload(); }}
              className="bg-white text-black font-bold py-3 px-6 rounded-xl w-full"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScanQR;
