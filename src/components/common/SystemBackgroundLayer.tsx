import React from 'react';
import { useAccounting } from '../../context/AccountingContext';

interface SystemBackgroundLayerProps {
  forceInclude?: boolean;
}

export const SystemBackgroundLayer: React.FC<SystemBackgroundLayerProps> = ({
  forceInclude = false,
}) => {
  const { systemBackground, isDarkMode } = useAccounting();

  if (!systemBackground?.imageUrl) {
    return null;
  }

  // Calculate overlay styling based on user preference and active theme
  const getOverlayClasses = () => {
    switch (systemBackground.overlay) {
      case 'none':
        return '';
      case 'dark':
        return 'bg-slate-950/65';
      case 'light':
        return 'bg-white/75';
      case 'cyan':
        return 'bg-slate-950/50 [background-image:radial-gradient(ellipse_at_top,rgba(6,182,212,0.15),transparent_70%)]';
      case 'auto':
      default:
        return isDarkMode ? 'bg-slate-950/65' : 'bg-slate-50/80';
    }
  };

  const isTile = systemBackground.fit === 'tile';
  const isContain = systemBackground.fit === 'contain';

  return (
    <div 
      aria-hidden="true" 
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none transition-opacity duration-700"
    >
      {/* Background Graphic Engine */}
      <div
        className="absolute inset-0 transition-all duration-700 ease-out will-change-transform"
        style={{
          backgroundImage: `url("${systemBackground.imageUrl}")`,
          backgroundSize: isTile ? 'auto' : isContain ? 'contain' : 'cover',
          backgroundRepeat: isTile ? 'repeat' : 'no-repeat',
          backgroundPosition: 'center center',
          backgroundAttachment: 'fixed',
          opacity: Math.max(0.04, Math.min(1, systemBackground.opacity ?? 0.35)),
          filter: systemBackground.blur > 0 ? `blur(${systemBackground.blur}px)` : 'none',
          transform: systemBackground.blur > 0 ? 'scale(1.05)' : 'scale(1.0)',
        }}
      />

      {/* Theme Overlay Layer to ensure WCAG AA contrast & readability */}
      <div className={`absolute inset-0 transition-colors duration-500 ${getOverlayClasses()}`} />
      
      {/* Subtle bottom vignette to ground the viewport */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-950/40 to-transparent opacity-60" />
    </div>
  );
};
