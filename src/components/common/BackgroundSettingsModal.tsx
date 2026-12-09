import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  Image as ImageIcon, 
  Trash2, 
  Check, 
  Sliders, 
  Layers, 
  Sparkles, 
  Eye, 
  Link as LinkIcon,
  RotateCcw,
  Sun,
  Moon,
  Compass
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { BACKGROUND_PRESETS, BackgroundPreset } from '../../utils/backgroundPresets';
import { BackgroundFitMode, BackgroundOverlayMode } from '../../types/accounting';

interface BackgroundSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackgroundSettingsModal: React.FC<BackgroundSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { 
    systemBackground, 
    updateSystemBackground, 
    uploadBackgroundImage, 
    removeSystemBackground,
    isDarkMode,
    company
  } = useAccounting();

  const [activeTab, setActiveTab] = useState<'upload' | 'presets' | 'adjust'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    // Reset file input so re-selecting same file triggers change
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP, or SVG).');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      await uploadBackgroundImage(file);
      setActiveTab('adjust');
    } catch (err: any) {
      console.error('Failed to process image:', err);
      setUploadError(err.message || 'Failed to optimize and upload image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    updateSystemBackground({ imageUrl: urlInput.trim() });
    setUrlInput('');
    setActiveTab('adjust');
  };

  const handleSelectPreset = (preset: BackgroundPreset) => {
    updateSystemBackground({
      imageUrl: preset.fullUrl,
      opacity: preset.suggestedOpacity,
      blur: preset.suggestedBlur,
    });
  };

  const handleRemove = () => {
    removeSystemBackground();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="background-modal-title"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 id="background-modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                System Background Wallpaper
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload your picture or select a backdrop for the entire accounting system
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'upload'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Picture</span>
          </button>

          <button
            onClick={() => setActiveTab('presets')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'presets'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Curated Presets</span>
          </button>

          <button
            onClick={() => setActiveTab('adjust')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-all ${
              activeTab === 'adjust'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Adjust Opacity & Blur</span>
            {systemBackground.imageUrl && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            )}
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-slate-200">
          
          {/* TAB 1: UPLOAD PICTURE */}
          {activeTab === 'upload' && (
            <div className="space-y-6 animate-in fade-in duration-100">
              {/* Drag & Drop Upload Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                  isDragOver
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 scale-[0.99]'
                    : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/50 dark:bg-slate-800/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/svg+xml"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-sm">
                  {isUploading ? (
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-6 h-6" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isUploading ? 'Optimizing & applying picture...' : 'Click to upload or drag & drop background picture'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                    Upload any photo of your tours, headquarters, branding, or scenery. PNG, JPG, WEBP, or SVG up to 25MB.
                  </p>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
                  <span>Automatic client-side optimization</span>
                  <span>·</span>
                  <span>Zero lag rendering</span>
                  <span>·</span>
                  <span>Offline persisted</span>
                </div>
              </div>

              {uploadError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs rounded-xl">
                  {uploadError}
                </div>
              )}

              {/* URL Input Alternative */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>Or enter an image web URL:</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://example.com/wallpaper.jpg"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  <button
                    onClick={handleApplyUrl}
                    disabled={!urlInput.trim()}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Load URL
                  </button>
                </div>
              </div>

              {/* Currently Active Background Card */}
              {systemBackground.imageUrl && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div 
                      className="w-14 h-10 rounded-lg bg-cover bg-center border border-slate-300 dark:border-slate-700 shrink-0 shadow-2xs"
                      style={{ backgroundImage: `url("${systemBackground.imageUrl}")` }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Background Picture Active</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Opacity: {Math.round((systemBackground.opacity ?? 0.35) * 100)}% · Blur: {systemBackground.blur}px · Fit: {systemBackground.fit}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setActiveTab('adjust')}
                      className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      Adjust Settings
                    </button>
                    <button
                      onClick={handleRemove}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      title="Remove Background Picture"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CURATED PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-4 animate-in fade-in duration-100">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Choose from signature photography and artistic themes crafted for Hansana Tours & Travels:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {BACKGROUND_PRESETS.map((preset) => {
                  const isSelected = systemBackground.imageUrl === preset.fullUrl;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`group relative rounded-xl border overflow-hidden cursor-pointer transition-all text-left ${
                        isSelected 
                          ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md' 
                          : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 hover:shadow-md'
                      }`}
                    >
                      {/* Thumbnail Preview */}
                      <div 
                        className="h-28 w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                        style={{ backgroundImage: `url("${preset.thumbnailUrl}")` }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                      </div>

                      {/* Card Content Overlay */}
                      <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold truncate pr-2">
                            {preset.name}
                          </h4>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-300 line-clamp-1 mt-0.5">
                          {preset.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: ADJUST OPACITY, BLUR & CONTRAST */}
          {activeTab === 'adjust' && (
            <div className="space-y-6 animate-in fade-in duration-100">
              
              {!systemBackground.imageUrl ? (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
                  <ImageIcon className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    No background image currently selected
                  </div>
                  <p className="text-xs text-slate-500">
                    Please upload an image or pick a preset from the previous tabs first.
                  </p>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Go to Upload
                  </button>
                </div>
              ) : (
                <>
                  {/* Slider 1: Opacity */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-slate-800 dark:text-slate-200">
                        Wallpaper Opacity
                      </label>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {Math.round((systemBackground.opacity ?? 0.35) * 100)}%
                      </span>
                    </div>

                    <input
                      type="range"
                      min="5"
                      max="100"
                      step="5"
                      value={Math.round((systemBackground.opacity ?? 0.35) * 100)}
                      onChange={(e) => updateSystemBackground({ opacity: parseInt(e.target.value) / 100 })}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <button 
                        type="button" 
                        onClick={() => updateSystemBackground({ opacity: 0.15 })}
                        className="hover:text-emerald-600 underline-offset-2 hover:underline cursor-pointer"
                      >
                        Subtle (15%)
                      </button>
                      <button 
                        type="button" 
                        onClick={() => updateSystemBackground({ opacity: 0.35 })}
                        className="hover:text-emerald-600 underline-offset-2 hover:underline cursor-pointer"
                      >
                        Balanced (35%)
                      </button>
                      <button 
                        type="button" 
                        onClick={() => updateSystemBackground({ opacity: 0.60 })}
                        className="hover:text-emerald-600 underline-offset-2 hover:underline cursor-pointer"
                      >
                        Vivid (60%)
                      </button>
                      <button 
                        type="button" 
                        onClick={() => updateSystemBackground({ opacity: 0.90 })}
                        className="hover:text-emerald-600 underline-offset-2 hover:underline cursor-pointer"
                      >
                        Strong (90%)
                      </button>
                    </div>
                  </div>

                  {/* Slider 2: Frosted Blur */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-slate-800 dark:text-slate-200">
                        Frosted Glass Blur
                      </label>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {systemBackground.blur || 0}px
                      </span>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max="20"
                      step="1"
                      value={systemBackground.blur || 0}
                      onChange={(e) => updateSystemBackground({ blur: parseInt(e.target.value) })}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>0px (Crisp Sharp)</span>
                      <span>4px (Soft)</span>
                      <span>10px (Frosted)</span>
                      <span>20px (Deep Ambient)</span>
                    </div>
                  </div>

                  {/* Fit Options & Overlay Modes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Fit Mode */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Image Scaling & Fit
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        {(['cover', 'contain', 'tile'] as BackgroundFitMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => updateSystemBackground({ fit: mode })}
                            className={`py-1.5 text-xs font-medium rounded-lg capitalize transition-all cursor-pointer ${
                              systemBackground.fit === mode
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Overlay Mode */}
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Legibility Overlay Tint
                      </label>
                      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        {(['auto', 'dark', 'light', 'cyan'] as BackgroundOverlayMode[]).map((overlay) => (
                          <button
                            key={overlay}
                            type="button"
                            onClick={() => updateSystemBackground({ overlay })}
                            className={`py-1.5 text-[11px] font-medium rounded-lg capitalize transition-all cursor-pointer ${
                              systemBackground.overlay === overlay
                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                            }`}
                          >
                            {overlay}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Scope Checkbox */}
                  <div className="flex items-center gap-2.5 pt-2">
                    <input
                      type="checkbox"
                      id="bg-login-scope"
                      checked={systemBackground.includeLoginPortal}
                      onChange={(e) => updateSystemBackground({ includeLoginPortal: e.target.checked })}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                    <label htmlFor="bg-login-scope" className="text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      Also show this wallpaper on the Security Login Portal & PIN Lock Screen
                    </label>
                  </div>

                  {/* Live Simulation Card */}
                  <div className="space-y-1.5 pt-2">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Live Dashboard Readability Preview:
                    </div>

                    <div 
                      className="relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden p-4 min-h-[110px] flex items-center justify-between"
                      style={{
                        backgroundImage: `url("${systemBackground.imageUrl}")`,
                        backgroundSize: systemBackground.fit === 'tile' ? 'auto' : 'cover',
                        backgroundPosition: 'center center',
                      }}
                    >
                      {/* Background Simulation Tint */}
                      <div 
                        className="absolute inset-0"
                        style={{
                          backgroundColor: isDarkMode ? 'rgba(2, 6, 23, 0.70)' : 'rgba(255, 255, 255, 0.75)',
                          backdropFilter: systemBackground.blur ? `blur(${systemBackground.blur}px)` : 'none',
                        }}
                      />

                      <div className="relative z-10 space-y-1">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Hansana Tours & Travels
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          Cash Balance: $25,480.00 · Invoices: $48,200.00
                        </div>
                      </div>

                      <div className="relative z-10 flex gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                          Active Tour
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 text-[11px] font-semibold border border-slate-200 dark:border-slate-700">
                          Verified
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            {systemBackground.imageUrl ? (
              <button
                type="button"
                onClick={handleRemove}
                className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Wallpaper</span>
              </button>
            ) : (
              <span className="text-xs text-slate-400">Default clean theme active</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Done & Save
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
