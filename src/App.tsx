/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from 'motion/react';
import { Compass, RotateCw, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';

// Direction Constants
const DIRECTIONS = [
  { label: 'N', labelBn: 'উত্তর', angle: 0 },
  { label: 'NE', labelBn: 'উত্তর-পূর্ব', angle: 45 },
  { label: 'E', labelBn: 'পূর্ব', angle: 90 },
  { label: 'SE', labelBn: 'দক্ষিণ-পূর্ব', angle: 135 },
  { label: 'S', labelBn: 'দক্ষিণ', angle: 180 },
  { label: 'SW', labelBn: 'দক্ষিণ-পশ্চিম', angle: 225 },
  { label: 'W', labelBn: 'পশ্চিম', angle: 270 },
  { label: 'NW', labelBn: 'উত্তর-পশ্চিম', angle: 315 },
];

export default function App() {
  const [heading, setHeading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [locationName, setLocationName] = useState<string>('খুঁজছি...');
  const [coords, setCoords] = useState<{ lat: number; lon: number; accuracy: number | null } | null>(null);

  // Check if DeviceOrientation is supported and get Geolocation
  useEffect(() => {
    if (!window.DeviceOrientationEvent) {
      setPermissionState('unsupported');
      setError('আপনার ডিভাইসটি এই কম্পাস অ্যাপটিকে সমর্থন করে না। (Your device does not support this compass app.)');
    }

    // Get Geolocation
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          setCoords({ lat, lon, accuracy });
          
          try {
            // Reverse Geocoding using BigDataCloud (Free, no key required for client-side)
            const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=bn`);
            const data = await response.json();
            const city = data.city || data.locality || data.principalSubdivision || 'অজানা শহর';
            const country = data.countryName || 'অজানা দেশ';
            setLocationName(`${city}, ${country}`);
          } catch (err) {
            console.error('Error fetching location name:', err);
            setLocationName(`${lat.toFixed(2)}°, ${lon.toFixed(2)}°`);
          }
        },
        (err) => {
          console.warn('Geolocation error:', err);
          setLocationName('অবস্থান পাওয়া যায়নি');
        },
        { enableHighAccuracy: true }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    } else {
      setLocationName('জিপিএস নেই');
    }
  }, []);

  const requestPermission = async () => {
    try {
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        const response = await (DeviceOrientationEvent as any).requestPermission();
        if (response === 'granted') {
          setPermissionState('granted');
          window.addEventListener('deviceorientation', handleOrientation, true);
        } else {
          setPermissionState('denied');
        }
      } else {
        setPermissionState('granted');
        window.addEventListener('deviceorientation', handleOrientation, true);
      }
    } catch (err) {
      console.error('Error requesting orientation permission:', err);
      setPermissionState('granted');
      window.addEventListener('deviceorientation', handleOrientation, true);
    }
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    let compassHeading = 0;
    if ((event as any).webkitCompassHeading !== undefined) {
      compassHeading = (event as any).webkitCompassHeading;
    } else if (event.alpha !== null) {
      compassHeading = 360 - event.alpha;
    }
    setHeading(Math.round(compassHeading));
  };

  const getDirectionText = (h: number) => {
    const active = DIRECTIONS.reduce((prev, curr) => {
      const diffPrev = Math.abs(prev.angle - h);
      const diffCurr = Math.abs(curr.angle - h);
      const wrapDiffPrev = Math.min(diffPrev, 360 - diffPrev);
      const wrapDiffCurr = Math.min(diffCurr, 360 - diffCurr);
      return wrapDiffCurr < wrapDiffPrev ? curr : prev;
    });
    return active;
  };

  const currentDir = heading !== null ? getDirectionText(heading) : null;

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-between p-8 text-[#F8FAFC] font-sans overflow-hidden">
      {/* Outer Glow Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[80px]" />
      </div>

      {/* Header Section */}
      <header className="w-full flex justify-between items-start relative z-10">
        <div>
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-4xl font-bold gradient-text"
          >
            কম্পাস
          </motion.h1>
          <p className="text-slate-400 text-lg uppercase tracking-widest">Bengali Compass</p>
        </div>
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card px-6 py-3 rounded-2xl text-right hidden sm:block shadow-xl shadow-black/20"
        >
          <p className="text-xs text-slate-400 uppercase tracking-tighter">অবস্থান (Location)</p>
          <p className="text-lg font-semibold">{locationName}</p>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 w-full">
        <AnimatePresence mode="wait">
          {permissionState === 'prompt' && (
            <motion.div
              key="prompt"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="text-center"
            >
              <div className="w-[320px] h-[320px] sm:w-[480px] sm:h-[480px] rounded-full border-8 border-white/5 flex items-center justify-center mb-8 relative bg-slate-900/50 shadow-[0_0_40px_rgba(16,185,129,0.1)]">
                <Compass className="w-24 h-24 text-emerald-500 animate-pulse" />
              </div>
              <button
                onClick={requestPermission}
                className="px-10 py-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 rounded-full font-bold text-lg transition-all shadow-lg shadow-emerald-900/30 flex items-center gap-3 mx-auto"
              >
                কম্পাস শুরু করুন
                <RotateCw size={20} />
              </button>
            </motion.div>
          )}

          {permissionState === 'granted' && (
            <motion.div
              key="granted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center"
            >
              {/* Compass Ring Visual */}
              <div className="relative w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full border-8 border-white/5 bg-slate-900/50 shadow-[0_0_40px_rgba(16,185,129,0.15)] flex items-center justify-center">
                
                {/* Fixed Directional Indicators on Outer Ring */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <span className="text-2xl font-bold text-rose-500">উত্তর</span>
                    <span className="text-sm font-bold text-rose-500/50">N</span>
                  </div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <span className="text-xl font-semibold text-slate-300">দক্ষিণ</span>
                    <span className="text-sm font-bold text-slate-500">S</span>
                  </div>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center">
                    <span className="text-xl font-semibold text-slate-300">পূর্ব</span>
                    <span className="text-sm font-bold text-slate-500">E</span>
                  </div>
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center">
                    <span className="text-xl font-semibold text-slate-300">পশ্চিম</span>
                    <span className="text-sm font-bold text-slate-500">W</span>
                  </div>
                </div>

                {/* Inner Rotating Dial */}
                <motion.div 
                  animate={{ rotate: -(heading || 0) }}
                  transition={{ type: 'spring', stiffness: 50, damping: 15 }}
                  className="w-4/5 h-4/5 rounded-full border border-white/5 relative flex items-center justify-center shadow-inner shadow-black/40"
                >
                  <div className="text-center z-10">
                    <div className="text-6xl sm:text-7xl font-bold text-white mb-1 tracking-tighter">
                      {heading}°
                    </div>
                    <div className="text-lg sm:text-xl font-medium text-emerald-400 uppercase tracking-[0.2em]">
                      {currentDir?.labelBn} ({currentDir?.label})
                    </div>
                  </div>

                  {/* Tick Marks */}
                  {[...Array(72)].map((_, i) => (
                    <div
                      key={i}
                      className={`absolute left-1/2 top-4 -translate-x-1/2 origin-[0_130px] sm:origin-[0_185px] ${
                        i % 9 === 0 ? 'h-5 w-[2px] bg-white/40' : 'h-3 w-[1px] bg-white/10'
                      }`}
                      style={{ transform: `translateX(-50%) rotate(${i * 5}deg)` }}
                    />
                  ))}
                </motion.div>

                {/* Fixed Needle Overlay (Red pointing North) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                  <svg width="40" height="340" className="w-[30px] h-[300px] sm:w-[40px] sm:h-[380px] drop-shadow-[0_0_10px_rgba(244,63,94,0.6)]" viewBox="0 0 40 380" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20 10L35 190H5L20 10Z" fill="#F43F5E"/>
                    <path d="M20 370L35 190H5L20 370Z" fill="#475569"/>
                    <circle cx="20" cy="190" r="6" fill="white"/>
                  </svg>
                </div>
              </div>
            </motion.div>
          )}

          {(permissionState === 'denied' || permissionState === 'unsupported') && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center p-8 glass-card rounded-3xl max-w-sm"
            >
              <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
              <p className="text-lg font-medium leading-relaxed">
                {error || 'অনুমতি প্রয়োজন। ব্রাউজার সেটিংসে সেন্সর অ্যাক্সেস অন করুন।'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Stats Footer Section */}
      <footer className="w-full grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
        <div className="glass-card p-4 rounded-3xl">
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-wider">অক্ষাংশ (LAT)</p>
          <p className="text-lg font-bold">{coords ? `${coords.lat.toFixed(4)}° উঃ` : '--'}</p>
        </div>
        <div className="glass-card p-4 rounded-3xl">
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-wider">দ্রাঘিমাংশ (LON)</p>
          <p className="text-lg font-bold">{coords ? `${coords.lon.toFixed(4)}° পূঃ` : '--'}</p>
        </div>
        <div className="glass-card p-4 rounded-3xl">
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-wider">উচ্চতা (ALT)</p>
          <p className="text-lg font-bold">৯ মিটার</p>
        </div>
        <div className="glass-card p-4 rounded-3xl relative overflow-hidden">
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-wider relative z-10">সঠিকতা (ACC)</p>
          <div className="flex items-center gap-2 relative z-10">
            <p className={`text-lg font-bold ${
              !coords?.accuracy ? 'text-slate-500' :
              coords.accuracy < 20 ? 'text-emerald-400' :
              coords.accuracy < 100 ? 'text-yellow-400' : 'text-rose-400'
            }`}>
              {coords?.accuracy ? `+/- ${Math.round(coords.accuracy)} মি.` : '--'}
            </p>
            {coords?.accuracy && (
              <motion.div
                animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0.2, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
                className={`w-2 h-2 rounded-full ${
                  coords.accuracy < 20 ? 'bg-emerald-400' :
                  coords.accuracy < 100 ? 'bg-yellow-400' : 'bg-rose-400'
                }`}
              />
            )}
          </div>
          {/* Pulsating background for accuracy */}
          {coords?.accuracy && (
            <motion.div
              animate={{ opacity: [0.05, 0.15, 0.05] }}
              transition={{ duration: 3, repeat: Infinity }}
              className={`absolute inset-0 ${
                coords.accuracy < 20 ? 'bg-emerald-500' :
                coords.accuracy < 100 ? 'bg-yellow-500' : 'bg-rose-500'
              }`}
            />
          )}
        </div>
      </footer>
    </div>
  );
}
