import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  Sparkles,
  FileJson,
  FileSpreadsheet,
  FileText,
  Upload,
  Image as ImageIcon,
  Building2,
  FolderLock,
  HardDriveDownload,
  Wifi,
  WifiOff,
  ArrowLeft,
  UserPlus,
  LogOut,
  Trash2,
  Plus,
  Film,
  Sliders,
} from 'lucide-react';
import { SuiteAuthProvider, useSuiteAuth } from './context/SuiteAuthContext';
import { AccountAccessModal, UpgradeGuestModal } from './components/SuiteAuthGate';
import { DossierView } from './components/DossierView';
import { SummaryTableView } from './components/SummaryTableView';
import { TaxInvoiceView } from './components/TaxInvoiceView';
import { AIItineraryGeneratorModal } from './components/AIItineraryGeneratorModal';
import { DestinationGalleryPanel } from './components/DestinationGalleryPanel';
import { HotelRatesAndGmailPanel } from './components/HotelRatesAndGmailPanel';
import { TravelVaultPanel } from './components/TravelVaultPanel';
import { SuiteVideoStudioPanel } from './components/SuiteVideoStudioPanel';
import { SuiteAdminStudioPanel } from './components/SuiteAdminStudioPanel';
import {
  GalleryPhoto,
  SuiteFormatMode,
  SuiteItinerary,
  SuiteWorkspaceTab,
} from './types';
import { PRESET_GALLERY_PHOTOS } from './data/presetGallery';
import {
  exportItineraryCSV,
  exportItineraryJSON,
  exportItineraryPDF,
} from './utils/suiteExports';
import {
  cacheItinerariesOffline,
  cachePhotoDataUrlOffline,
  getOfflineCacheStats,
  loadOfflineItineraries,
} from './utils/suiteOfflineDB';

const SuiteWorkspace: React.FC<{ onExitToErp: () => void }> = ({ onExitToErp }) => {
  const { user, isOnline, suiteFetch, logout } = useSuiteAuth();

  const [activeTab, setActiveTab] = useState<SuiteWorkspaceTab>(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
      if (tabParam === 'admin' || tabParam === 'admin_studio') return 'admin_studio';
      if (tabParam === 'video' || tabParam === 'video_studio') return 'video_studio';
    }
    return 'itineraries';
  });
  const [formatMode, setFormatMode] = useState<SuiteFormatMode>('dossier');
  const [itineraries, setItineraries] = useState<SuiteItinerary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customPhotos, setCustomPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [offlineStats, setOfflineStats] = useState({ itinerariesCount: 0, pinnedDocsCount: 0 });
  const [hotelLookupPreset, setHotelLookupPreset] = useState<{
    destination: string;
    hotel: string;
    checkIn: string;
  }>({ destination: 'Sigiriya', hotel: '', checkIn: '' });

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const activeItinerary =
    itineraries.find((it) => it.id === selectedId) || itineraries[0] || null;

  const notify = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3500);
  };

  const refreshOfflineStats = async (uid: string) => {
    const stats = await getOfflineCacheStats(uid);
    setOfflineStats({
      itinerariesCount: stats.itinerariesCount,
      pinnedDocsCount: stats.pinnedDocsCount,
    });
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const bootstrap = async () => {
      setLoading(true);
      try {
        if (!isOnline) {
          const cached = await loadOfflineItineraries(user.id);
          if (!cancelled) {
            setItineraries(cached);
            setSelectedId((prev) => prev || cached[0]?.id || null);
            await refreshOfflineStats(user.id);
          }
          return;
        }

        const [itinRes, galRes] = await Promise.all([
          suiteFetch('/api/suite/itineraries'),
          suiteFetch('/api/suite/gallery'),
        ]);

        const itinData = itinRes.ok ? await itinRes.json() : { itineraries: [] };
        const galData = galRes.ok ? await galRes.json() : { photos: [] };

        if (!cancelled) {
          const loadedItins: SuiteItinerary[] = itinData.itineraries || [];
          setItineraries(loadedItins);
          setSelectedId((prev) => prev || loadedItins[0]?.id || null);
          setCustomPhotos(galData.photos || []);

          // Proactively cache circuits and preset gallery photos in IndexedDB for remote offline areas
          await cacheItinerariesOffline(user.id, loadedItins);
          for (const preset of PRESET_GALLERY_PHOTOS) {
            cachePhotoDataUrlOffline(preset.id, preset.imageUrl);
          }
          await refreshOfflineStats(user.id);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [user, isOnline, suiteFetch]);

  const handleUpdateItinerary = async (target: SuiteItinerary, updates: Partial<SuiteItinerary>) => {
    const merged: SuiteItinerary = {
      ...target,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const nextList = itineraries.map((it) => (it.id === merged.id ? merged : it));
    setItineraries(nextList);
    if (user) {
      await cacheItinerariesOffline(user.id, nextList);
    }

    if (isOnline) {
      const res = await suiteFetch(`/api/suite/itineraries/${merged.id}`, {
        method: 'PUT',
        body: JSON.stringify(merged),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.itinerary) {
          setItineraries((prev) => {
            const synced = prev.map((it) => (it.id === merged.id ? data.itinerary : it));
            if (user) cacheItinerariesOffline(user.id, synced);
            return synced;
          });
        }
      } else {
        notify(data?.error || 'Failed to sync circuit changes to server.');
      }
    }
  };

  const handleAssignPhotoToDay = async (dayNumber: number, photo: GalleryPhoto) => {
    if (!activeItinerary) return;
    const nextDays = activeItinerary.days.map((d) =>
      d.dayNumber === dayNumber
        ? { ...d, photoId: photo.id, photoTitle: photo.title }
        : d
    );
    await handleUpdateItinerary(activeItinerary, { days: nextDays });
    notify(`Assigned "${photo.title}" to Day ${dayNumber}`);
  };

  const handleInquireHotelForDay = (dayNumber: number) => {
    if (!activeItinerary) return;
    const day = activeItinerary.days.find((d) => d.dayNumber === dayNumber);
    if (!day) return;
    setHotelLookupPreset({
      destination: day.destination,
      hotel: day.accommodation,
      checkIn: day.date,
    });
    setActiveTab('hotels_gmail');
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await suiteFetch('/api/suite/itineraries/import', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Import failed.');
      const next = [data.itinerary, ...itineraries];
      setItineraries(next);
      setSelectedId(data.itinerary.id);
      if (user) await cacheItinerariesOffline(user.id, next);
      notify(`Imported circuit "${data.itinerary.title}"`);
    } catch (err: any) {
      notify(err?.message || 'Invalid itinerary JSON file.');
    }
  };

  const handleCreateBlankItinerary = async () => {
    const startDate = new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0];
    const draft = {
      title: 'Custom Sri Lanka Private Circuit',
      clientName: user?.displayName || 'Private Client',
      pax: 2,
      startDate,
      endDate: startDate,
      currency: 'USD',
      taxRate: 15,
      status: 'draft',
      overview: 'Tailored private circuit itinerary crafted in Hansana Tours Itinerary Suite.',
      inclusions: ['Private luxury A/C touring vehicle with chauffeur-guide', 'Boutique accommodations'],
      exclusions: ['International airfares'],
      routeStops: [{ code: 'CMB', name: 'Colombo', lat: 6.9271, lng: 79.8612, day: 1 }],
      days: [
        {
          dayNumber: 1,
          date: startDate,
          destination: 'Sigiriya',
          title: 'Day 1: Cultural Triangle Arrival',
          morning: 'Airport greeting and scenic transfer north.',
          afternoon: 'Afternoon heritage site exploration.',
          evening: 'Dinner at boutique resort.',
          accommodation: 'Water Garden Sigiriya',
          meals: 'Half Board',
          transport: 'Private Van',
          estimatedCost: 450,
          photoId: 'preset-sigiriya',
          photoTitle: 'Sigiriya Lion Rock Fortress',
        },
      ],
      invoiceLineItems: [{ description: 'Custom Circuit Package', quantity: 1, unitPrice: 450 }],
    };

    const res = await suiteFetch('/api/suite/itineraries', {
      method: 'POST',
      body: JSON.stringify(draft),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.itinerary) {
      const next = [data.itinerary, ...itineraries];
      setItineraries(next);
      setSelectedId(data.itinerary.id);
      if (user) await cacheItinerariesOffline(user.id, next);
      notify('Created new blank circuit');
    } else {
      notify(data?.error || 'Failed to create new circuit.');
    }
  };

  const handleDeleteItinerary = async (id: string) => {
    const res = await suiteFetch(`/api/suite/itineraries/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const remaining = itineraries.filter((it) => it.id !== id);
      setItineraries(remaining);
      if (selectedId === id) setSelectedId(remaining[0]?.id || null);
      if (user) await cacheItinerariesOffline(user.id, remaining);
      notify('Circuit deleted');
    } else {
      notify(data?.error || 'Failed to delete circuit.');
    }
  };

  const handleSyncOfflinePack = async () => {
    if (!user) return;
    await cacheItinerariesOffline(user.id, itineraries);
    for (const preset of PRESET_GALLERY_PHOTOS) {
      await cachePhotoDataUrlOffline(preset.id, preset.imageUrl);
    }
    await refreshOfflineStats(user.id);
    notify('Remote PWA & IndexedDB offline pack synced');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <Compass className="w-5 h-5" />
          </div>
          <div className="text-sm font-semibold">Opening Hansana Tours Itinerary Suite...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Hansana Tours Itinerary Suite</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {user.displayName} {user.email ? `· ${user.email}` : '· Guest Workspace'}
              </div>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex flex-wrap items-center gap-1">
            {[
              { id: 'itineraries' as SuiteWorkspaceTab, label: 'Circuits & Formats', icon: FileText },
              { id: 'gallery' as SuiteWorkspaceTab, label: 'Destination Gallery', icon: ImageIcon },
              { id: 'hotels_gmail' as SuiteWorkspaceTab, label: 'Hotel Rates & Gmail', icon: Building2 },
              { id: 'video_studio' as SuiteWorkspaceTab, label: 'Video Studio', icon: Film },
              { id: 'vault' as SuiteWorkspaceTab, label: 'Travel Vault (FTS5)', icon: FolderLock },
              { id: 'admin_studio' as SuiteWorkspaceTab, label: 'Suite Admin', icon: Sliders },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-emerald-600'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncOfflinePack}
              title="Cache circuit maps, schedules, and pinned tickets in IndexedDB for remote areas"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer tabular-nums"
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              )}
              <HardDriveDownload className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Offline ({offlineStats.itinerariesCount}c / {offlineStats.pinnedDocsCount}d)
              </span>
            </button>

            {user.isGuest && (
              <button
                type="button"
                onClick={() => setIsUpgradeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Save Account</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAccountModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {user.email ? 'Switch Account' : 'Sign In'}
            </button>

            {user.email && (
              <button
                type="button"
                onClick={logout}
                title="Reset to Guest Workspace"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onExitToErp}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Main ERP</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {statusNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
            {statusNotice}
          </div>
        )}

        {activeTab === 'itineraries' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Circuit Selector Rail */}
            <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Saved Circuits ({itineraries.length})
                </h2>
                <button
                  type="button"
                  onClick={handleCreateBlankItinerary}
                  disabled={!isOnline}
                  title="New Blank Circuit"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => setIsAiModalOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Generate Circuit</span>
                </button>

                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => importInputRef.current?.click()}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJsonFile}
                  className="hidden"
                />
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                {loading ? (
                  <div className="text-xs text-slate-500 py-4 text-center">Loading circuits...</div>
                ) : itineraries.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4 text-center">
                    No circuits yet. Use AI Generate or Import JSON.
                  </div>
                ) : (
                  itineraries.map((itin) => {
                    const isSelected = activeItinerary?.id === itin.id;
                    return (
                      <div
                        key={itin.id}
                        className={`p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/50'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                        onClick={() => setSelectedId(itin.id)}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {itin.referenceCode} · {itin.days.length}d
                          </div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {itin.title}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{itin.clientName}</div>
                        </div>
                        {isOnline && itineraries.length > 1 && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleDeleteItinerary(itin.id);
                            }}
                            aria-label="Delete circuit"
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right Format Workspace */}
            <section className="lg:col-span-9 space-y-4">
              {activeItinerary && (
                <>
                  {/* Format Switcher & Export Bar */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        { id: 'dossier' as SuiteFormatMode, label: 'Executive Circuit Dossier' },
                        { id: 'summary' as SuiteFormatMode, label: 'Summary Table' },
                        { id: 'invoice' as SuiteFormatMode, label: 'Commercial Tax Invoice' },
                      ].map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setFormatMode(fmt.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            formatMode === fmt.id
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveTab('video_studio')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Create Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportItineraryJSON(activeItinerary)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        <FileJson className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportItineraryCSV(activeItinerary)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await exportItineraryPDF(activeItinerary, formatMode, customPhotos);
                            notify('PDF exported successfully');
                          } catch (err: any) {
                            notify(err?.message || 'PDF export failed');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Export PDF</span>
                      </button>
                    </div>
                  </div>

                  {formatMode === 'dossier' && (
                    <DossierView
                      itinerary={activeItinerary}
                      customPhotos={customPhotos}
                      onAssignPhotoToDay={handleAssignPhotoToDay}
                      onInquireHotelForDay={handleInquireHotelForDay}
                    />
                  )}

                  {formatMode === 'summary' && (
                    <SummaryTableView
                      itinerary={activeItinerary}
                      onInquireHotelForDay={handleInquireHotelForDay}
                    />
                  )}

                  {formatMode === 'invoice' && (
                    <TaxInvoiceView
                      itinerary={activeItinerary}
                      onSaveInvoiceChanges={(updates) =>
                        handleUpdateItinerary(activeItinerary, updates)
                      }
                    />
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {activeTab === 'gallery' && (
          <DestinationGalleryPanel
            activeItinerary={activeItinerary}
            customPhotos={customPhotos}
            onPhotoUploaded={(p) => setCustomPhotos((prev) => [p, ...prev])}
            onPhotoDeleted={(id) => setCustomPhotos((prev) => prev.filter((p) => p.id !== id))}
            onAssignToDay={handleAssignPhotoToDay}
          />
        )}

        {activeTab === 'hotels_gmail' && (
          <HotelRatesAndGmailPanel
            activeItinerary={activeItinerary}
            initialDestination={hotelLookupPreset.destination}
            initialHotel={hotelLookupPreset.hotel}
            initialCheckIn={hotelLookupPreset.checkIn}
          />
        )}

        {activeTab === 'video_studio' && (
          <SuiteVideoStudioPanel
            activeItinerary={activeItinerary}
            customPhotos={customPhotos}
          />
        )}

        {activeTab === 'vault' && <TravelVaultPanel activeItinerary={activeItinerary} />}

        {activeTab === 'admin_studio' && (
          <SuiteAdminStudioPanel
            itineraries={itineraries}
            activeItinerary={activeItinerary}
            customPhotos={customPhotos}
            onSelectItinerary={(id) => setSelectedId(id)}
            onUpdateItinerary={handleUpdateItinerary}
            onCreateBlankItinerary={handleCreateBlankItinerary}
            onImportJsonFile={handleImportJsonFile}
            onDeleteItinerary={handleDeleteItinerary}
            onPhotoUploaded={(p) => setCustomPhotos((prev) => [p, ...prev])}
            onPhotoDeleted={(id) => setCustomPhotos((prev) => prev.filter((p) => p.id !== id))}
            onSyncOfflinePack={handleSyncOfflinePack}
            onOpenVideoStudio={() => setActiveTab('video_studio')}
          />
        )}
      </main>

      <AIItineraryGeneratorModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onGenerated={async (newItin) => {
          const next = [newItin, ...itineraries];
          setItineraries(next);
          setSelectedId(newItin.id);
          if (user) await cacheItinerariesOffline(user.id, next);
          notify(`AI generated "${newItin.title}" with destination imagery`);
        }}
      />

      <UpgradeGuestModal isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} />
      <AccountAccessModal isOpen={isAccountModalOpen} onClose={() => setIsAccountModalOpen(false)} />
    </div>
  );
};

export const ItinerarySuiteApp: React.FC<{ onExitToErp: () => void }> = ({ onExitToErp }) => {
  return (
    <SuiteAuthProvider>
      <SuiteWorkspace onExitToErp={onExitToErp} />
    </SuiteAuthProvider>
  );
};
