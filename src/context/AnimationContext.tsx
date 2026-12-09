import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { MotionConfig } from 'motion/react';

export type MotionProfile = 'cinematic' | 'balanced' | 'crisp' | 'reduced';

export interface AnimationSettings {
  motionProfile: MotionProfile;
  enableSplashIntro: boolean;
  enablePageTransitions: boolean;
  enableAmbientMotion: boolean;
}

interface AnimationContextType {
  settings: AnimationSettings;
  updateSettings: (updates: Partial<AnimationSettings>) => void;
  resetAnimationDefaults: () => void;
  isSplashVisible: boolean;
  replaySplash: () => void;
  dismissSplash: () => void;
  transitionDuration: number;
  staggerStep: number;
  animationsEnabled: boolean;
}

const ANIMATION_STORAGE_KEY = 'hansana_animation_settings_v1';

const DEFAULT_ANIMATION_SETTINGS: AnimationSettings = {
  motionProfile: 'balanced',
  enableSplashIntro: true,
  enablePageTransitions: true,
  enableAmbientMotion: true,
};

const AnimationContext = createContext<AnimationContextType | undefined>(undefined);

export const AnimationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AnimationSettings>(() => {
    try {
      const saved = localStorage.getItem(ANIMATION_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_ANIMATION_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {}
    return DEFAULT_ANIMATION_SETTINGS;
  });

  const [isSplashVisible, setIsSplashVisible] = useState<boolean>(() => {
    try {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      if (prefersReduced) return false;
      const saved = localStorage.getItem(ANIMATION_STORAGE_KEY);
      const parsed = saved ? { ...DEFAULT_ANIMATION_SETTINGS, ...JSON.parse(saved) } : DEFAULT_ANIMATION_SETTINGS;
      if (!parsed.enableSplashIntro || parsed.motionProfile === 'reduced') return false;
      const alreadyShown = sessionStorage.getItem('hansana_splash_played') === 'true';
      return !alreadyShown;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(ANIMATION_STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<AnimationSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetAnimationDefaults = useCallback(() => {
    setSettings(DEFAULT_ANIMATION_SETTINGS);
  }, []);

  const dismissSplash = useCallback(() => {
    setIsSplashVisible(false);
    try {
      sessionStorage.setItem('hansana_splash_played', 'true');
    } catch {}
  }, []);

  const replaySplash = useCallback(() => {
    setIsSplashVisible(true);
  }, []);

  const animationsEnabled = settings.motionProfile !== 'reduced';

  const transitionDuration =
    settings.motionProfile === 'reduced'
      ? 0
      : settings.motionProfile === 'crisp'
      ? 0.14
      : settings.motionProfile === 'cinematic'
      ? 0.34
      : 0.22;

  const staggerStep =
    settings.motionProfile === 'reduced'
      ? 0
      : settings.motionProfile === 'crisp'
      ? 0.02
      : settings.motionProfile === 'cinematic'
      ? 0.06
      : 0.035;

  return (
    <AnimationContext.Provider
      value={{
        settings,
        updateSettings,
        resetAnimationDefaults,
        isSplashVisible,
        replaySplash,
        dismissSplash,
        transitionDuration,
        staggerStep,
        animationsEnabled,
      }}
    >
      <MotionConfig reducedMotion={settings.motionProfile === 'reduced' ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </AnimationContext.Provider>
  );
};

export const useAppAnimation = () => {
  const ctx = useContext(AnimationContext);
  if (!ctx) {
    throw new Error('useAppAnimation must be used within an AnimationProvider');
  }
  return ctx;
};
