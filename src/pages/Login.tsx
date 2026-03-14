import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { signInWithGoogle } from '../lib/firebase';
import { MapPin, Compass } from 'lucide-react';

const Login: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !loading) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen bg-emerald-600 flex flex-col items-center justify-center p-6 text-white relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-10 -left-10 opacity-20"><Compass size={200} /></div>
      <div className="absolute -bottom-20 -right-20 opacity-20"><MapPin size={300} /></div>
      
      <div className="z-10 w-full max-w-sm flex flex-col items-center">
        <div className="bg-white p-4 rounded-full shadow-xl mb-8">
          <MapPin size={48} className="text-emerald-600 fill-emerald-100" />
        </div>
        
        <h1 className="text-4xl font-black tracking-tight mb-2 text-center">TreasureHunt</h1>
        <p className="text-emerald-100 text-center mb-12 text-lg">
          Explore your city, find hidden codes, and win real rewards from local shops.
        </p>
        
        <button
          onClick={handleLogin}
          className="w-full bg-white text-emerald-700 font-bold py-4 px-6 rounded-2xl shadow-lg hover:bg-zinc-50 transition-colors flex items-center justify-center space-x-3"
        >
          <svg className="w-6 h-6" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
        
        <p className="mt-8 text-xs text-emerald-200 text-center px-4">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
};

export default Login;
