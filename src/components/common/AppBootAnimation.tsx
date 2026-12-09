import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, ShieldCheck } from 'lucide-react';
import { useAppAnimation } from '../../context/AnimationContext';
import { useAccounting } from '../../context/AccountingContext';
import { HANSANA_LOGO_SRC } from '../../utils/logoAsset';

export const AppBootAnimation: React.FC = () => {
  const { isSplashVisible, dismissSplash, settings } = useAppAnimation();
  const { company } = useAccounting();

  useEffect(() => {
    if (!isSplashVisible) return;

    const durationMs = settings.motionProfile === 'cinematic' ? 1850 : 1250;
    const timer = setTimeout(() => {
      dismissSplash();
    }, durationMs);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismissSplash();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSplashVisible, dismissSplash, settings.motionProfile]);

  return (
    <AnimatePresence>
      {isSplashVisible && (
        <motion.div
          key="app-boot-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          onClick={dismissSplash}
          className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-6 select-none cursor-pointer overflow-hidden"
          role="dialog"
          aria-label="Application Launch Animation"
        >
          {/* Ambient radial glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 0.7, scale: 1.1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[520px] h-[520px] rounded-full bg-emerald-500/15 blur-[110px] pointer-events-none"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 0.5, scale: 1.25 }}
            transition={{ duration: 1.2, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[360px] h-[360px] rounded-full bg-cyan-500/10 blur-[90px] pointer-events-none"
          />

          {/* Central Orbital Emblem */}
          <div className="relative flex flex-col items-center text-center z-10">
            <div className="relative w-32 h-32 flex items-center justify-center mb-6">
              {/* Outer rotating ring */}
              <motion.div
                initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 rounded-full border border-emerald-500/40 border-dashed"
              />
              {/* Inner counter-rotating ring */}
              <motion.div
                initial={{ opacity: 0, scale: 0.75, rotate: 90 }}
                animate={{ opacity: 0.8, scale: 1, rotate: -15 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-2.5 rounded-full border border-cyan-400/30"
              />

              {/* Orbiting compass accent */}
              <motion.div
                initial={{ opacity: 0, rotate: 0 }}
                animate={{ opacity: 1, rotate: 360 }}
                transition={{ duration: 1.6, ease: 'linear', repeat: Infinity }}
                className="absolute inset-0 pointer-events-none"
              >
                <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-slate-950 border border-emerald-400/70 flex items-center justify-center">
                  <Compass className="w-3 h-3 text-emerald-400" />
                </div>
              </motion.div>

              {/* Official Logo Surface */}
              <motion.div
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="w-20 h-20 rounded-2xl bg-white p-1.5 shadow-2xl border border-slate-700/80 flex items-center justify-center overflow-hidden relative"
              >
                <img
                  src={company?.logoUrl || HANSANA_LOGO_SRC}
                  alt={company?.name || 'Hansana Tours'}
                  className="w-full h-full object-contain rounded-xl"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-white shadow-lg"
              >
                <ShieldCheck className="w-4 h-4" />
              </motion.div>
            </div>

            {/* Brand Title */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-1.5"
            >
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {company?.name || 'Hansana Tours And Travels PVT LTD'}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-emerald-400 tracking-wide">
                Tourism Operations & Enterprise Accounting Studio
              </p>
            </motion.div>

            {/* Progress Sweep Bar */}
            <div className="mt-7 w-56 h-1 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: settings.motionProfile === 'cinematic' ? 1.6 : 1.0,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{ transformOrigin: 'left' }}
                className="h-full w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full"
              />
            </div>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.65 }}
              transition={{ delay: 0.45, duration: 0.3 }}
              className="mt-4 text-[11px] text-slate-400"
            >
              Click anywhere or press Esc to skip
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
