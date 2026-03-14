import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import admin from "firebase-admin";

// Lazy initialize Firebase Admin
let adminApp: admin.app.App | null = null;

function getFirebaseAdmin() {
  if (!adminApp) {
    const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountStr) {
      return null;
    }
    try {
      const serviceAccount = JSON.parse(serviceAccountStr);
      adminApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    } catch (error) {
      console.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY", error);
      return null;
    }
  }
  return adminApp;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Backend is running!" });
  });

  // Secure endpoint for scanning a clue
  app.post("/api/scan-clue", async (req, res) => {
    const { huntId, userId, qrCode, userLocation } = req.body;
    
    const firebaseAdmin = getFirebaseAdmin();
    if (!firebaseAdmin) {
      return res.status(501).json({ error: "Firebase Admin not configured. Please use client-side validation." });
    }

    try {
      const db = firebaseAdmin.firestore();
      
      await db.runTransaction(async (t) => {
        // 1. Get user progress
        const progressRef = db.collection('progress').doc(`${userId}_${huntId}`);
        const progressDoc = await t.get(progressRef);
        
        if (!progressDoc.exists) throw new Error("You haven't joined this hunt");
        const progressData = progressDoc.data()!;
        
        if (progressData.timeFinished) throw new Error("You have already completed this hunt");
        
        const currentClueOrder = progressData.currentClue;

        // 2. Get the current clue
        const cluesSnapshot = await t.get(db.collection('clues')
          .where('huntId', '==', huntId)
          .where('order', '==', currentClueOrder));
          
        if (cluesSnapshot.empty) throw new Error("Clue not found");
        const currentClue = cluesSnapshot.docs[0].data();

        // 3. Validate QR Code
        if (currentClue.qrCode !== qrCode) {
          throw new Error("Invalid QR code for this clue");
        }

        // 4. Validate GPS Location (within 50 meters)
        if (userLocation && currentClue.location) {
          const distance = calculateDistance(
            userLocation.latitude, userLocation.longitude,
            currentClue.location.latitude, currentClue.location.longitude
          );
          if (distance > 50) {
            throw new Error(`You are too far from the clue location. Distance: ${Math.round(distance)}m`);
          }
        }

        // 5. Check if there is a next clue
        const nextClueSnapshot = await t.get(db.collection('clues')
          .where('huntId', '==', huntId)
          .where('order', '==', currentClueOrder + 1));

        const userRef = db.collection('users').doc(userId);

        if (nextClueSnapshot.empty) {
          // Hunt completed!
          t.update(progressRef, { 
            timeFinished: new Date().toISOString() 
          });
          
          // Award points (e.g., 500 for finishing, plus time bonus)
          t.update(userRef, {
            huntsCompleted: admin.firestore.FieldValue.increment(1),
            score: admin.firestore.FieldValue.increment(500)
          });
        } else {
          // Move to next clue
          t.update(progressRef, { 
            currentClue: currentClueOrder + 1 
          });
          
          // Award points for finding a clue (e.g., 100)
          t.update(userRef, {
            score: admin.firestore.FieldValue.increment(100)
          });
        }
      });
      
      res.json({ success: true });
    } catch (error: any) {
      console.error("Transaction failed:", error);
      res.status(400).json({ error: error.message || "Validation failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

// Haversine formula to calculate distance in meters
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180; // φ, λ in radians
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}

startServer();
