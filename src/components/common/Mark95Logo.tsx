import React, { useRef, useState } from 'react';
import { useAccounting } from '../../context/AccountingContext';
import { Upload, X, RotateCcw, Maximize2, Building2 } from 'lucide-react';

interface Mark95LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const Mark95Logo: React.FC<Mark95LogoProps> = ({ className = '', size = 'md', showText = true }) => {
  const { company, updateCompanySettings } = useAccounting();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Balanced, neat sizes that fit comfortably in headers and sidebars
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-10 h-10',
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        updateCompanySettings({ logoUrl: dataUrl });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    updateCompanySettings({ logoUrl: undefined });
  };

  return (
    <>
      <div 
        onClick={() => setIsExpanded(true)}
        className={`flex items-center gap-2.5 select-none cursor-pointer group transition-transform active:scale-95 ${className}`}
        title="Click logo to expand and view or upload image"
      >
        {/* Logo Icon Graphic */}
        <div 
          className={`relative flex items-center justify-center bg-white text-white rounded-xl shadow-xs border border-slate-700/80 p-0.5 overflow-hidden transition-all group-hover:border-emerald-500/80 group-hover:shadow-md ${iconSizes[size]}`}
        >
          <img 
            src={company?.logoUrl || '/assets/aistudio/images_bbd1a3a5.jpg'} 
            alt="Hansana Tours and Travels" 
            className="w-full h-full object-contain rounded-lg" 
          />

          {/* Quick expand hover badge */}
          <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
            <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
        </div>

        {/* Logo Text */}
        {showText && (
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold tracking-wider text-slate-900 dark:text-white text-xs sm:text-sm">
                HANSANA
              </span>
              <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.2 rounded tracking-widest uppercase shadow-2xs">TOURS</span>
            </div>
            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase -mt-0.5 truncate max-w-[170px]">
              {company?.name || 'Hansana Tours And Travels PVT LTD'}
            </span>
          </div>
        )}
      </div>

      {/* Hidden file input triggered from inside the expanded modal */}
      <input 
        ref={fileInputRef}
        type="file" 
        accept="image/*" 
        onChange={handleFileChange} 
        className="hidden" 
      />

      {/* Expanded Logo Modal Lightbox */}
      {isExpanded && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsExpanded(false)}
        >
          <div 
            className="ios-modal w-full max-w-sm p-6 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 text-center animate-in zoom-in-95 duration-200 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ios-grabber -mt-1 mb-4" />

            <button
              onClick={() => setIsExpanded(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* High-Res Logo Frame */}
            <div className="mx-auto w-32 h-32 rounded-3xl bg-slate-900 text-white shadow-xl border-2 border-slate-700/60 p-4 flex items-center justify-center overflow-hidden mb-4 relative group">
              {company?.logoUrl ? (
                <img 
                  src={company.logoUrl} 
                  alt={company.name} 
                  className="w-full h-full object-contain rounded-2xl" 
                />
              ) : (
                <svg viewBox="0 0 40 40" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 30L12 18L18 24L28 10L36 30" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M12 24V34H32V24" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M17 30V27" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round"/>
                  <path d="M22 30V22" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round"/>
                  <path d="M27 30V25" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round"/>
                </svg>
              )}
            </div>

            {/* Brand Title & Info */}
            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {company?.name || 'Mark 95 PRO'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {company?.address || 'Tourism & Travel Operations ERP'}
            </p>
            {company?.taxNumber && (
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Tax ID: {company.taxNumber}
              </span>
            )}

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Logo from Device</span>
              </button>

              {company?.logoUrl && (
                <button
                  onClick={handleResetLogo}
                  className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Default Logo</span>
                </button>
              )}

              <button
                onClick={() => setIsExpanded(false)}
                className="w-full py-2 px-4 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-xs font-medium transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
