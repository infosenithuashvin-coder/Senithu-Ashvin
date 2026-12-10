import React, { useState, useEffect, useRef } from 'react';
import {
  Sliders,
  Image as ImageIcon,
  FileText,
  Building2,
  Rocket,
  Upload,
  Plus,
  Trash2,
  Save,
  Download,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Film,
  Loader2,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AdminHotelRate,
  GalleryPhoto,
  SuiteItinerary,
} from '../types';
import { useSuiteAuth } from '../context/SuiteAuthContext';
import { PRESET_GALLERY_PHOTOS } from '../data/presetGallery';
import { getItinerarySuiteUrl } from '../../utils/appUrls';

interface SuiteAdminStudioPanelProps {
  itineraries: SuiteItinerary[];
  activeItinerary: SuiteItinerary | null;
  customPhotos: GalleryPhoto[];
  onSelectItinerary: (id: string) => void;
  onUpdateItinerary: (target: SuiteItinerary, updates: Partial<SuiteItinerary>) => Promise<void>;
  onCreateBlankItinerary: () => Promise<void>;
  onImportJsonFile: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onDeleteItinerary: (id: string) => Promise<void>;
  onPhotoUploaded: (photo: GalleryPhoto) => void;
  onPhotoDeleted: (id: string) => void;
  onSyncOfflinePack: () => Promise<void>;
  onOpenVideoStudio: () => void;
}

type AdminSection = 'pictures' | 'itineraries' | 'hotel_rates' | 'republish';

const PUBLISHED_DOMAIN_URL = 'https://ledgerproproductofashvinsenithu.ai.studio/';

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size < 450_000) {
          resolve(rawUrl);
          return;
        }
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function parseHotelRatesCsv(csvText: string): Array<Record<string, any>> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line: string) => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return lines.slice(1).map((line) => {
    const cols = splitRow(line);
    const get = (...keys: string[]) => {
      const idx = headers.findIndex((h) => keys.some((k) => h.includes(k)));
      return idx >= 0 ? cols[idx] || '' : '';
    };
    return {
      hotelName: get('hotel', 'property', 'name'),
      destination: get('dest', 'city', 'location') || 'Sri Lanka',
      roomCategory: get('room', 'category') || 'Deluxe Room',
      boardBasis: get('board', 'meal') || 'HB',
      contractRate: Number(get('contract', 'net', 'rate')) || 0,
      rackRate: Number(get('rack', 'public')) || 0,
      currency: (get('currency', 'curr') || 'USD').toUpperCase(),
      reservationsEmail: get('email', 'mail'),
      phone: get('phone', 'tel'),
      websiteUrl: get('website', 'web', 'url'),
      bookingComUrl: get('booking'),
      validUntil: get('valid', 'expiry'),
      notes: get('note'),
    };
  });
}

export const SuiteAdminStudioPanel: React.FC<SuiteAdminStudioPanelProps> = ({
  itineraries,
  activeItinerary,
  customPhotos,
  onSelectItinerary,
  onUpdateItinerary,
  onCreateBlankItinerary,
  onImportJsonFile,
  onDeleteItinerary,
  onPhotoUploaded,
  onPhotoDeleted,
  onSyncOfflinePack,
  onOpenVideoStudio,
}) => {
  const { suiteFetch, isOnline } = useSuiteAuth();

  const [section, setSection] = useState<AdminSection>('pictures');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Pictures upload state
  const [photoDest, setPhotoDest] = useState('Sigiriya');
  const [photoTitlePrefix, setPhotoTitlePrefix] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Itinerary quick editor state
  const [itinTitle, setItinTitle] = useState('');
  const [itinClient, setItinClient] = useState('');
  const [itinPax, setItinPax] = useState(2);
  const [itinStatus, setItinStatus] = useState('confirmed');
  const [itinCurrency, setItinCurrency] = useState('USD');
  const [itinOverview, setItinOverview] = useState('');
  const [savingItin, setSavingItin] = useState(false);
  const itinImportRef = useRef<HTMLInputElement | null>(null);

  // Admin Curated Hotel Rates state
  const [hotelRates, setHotelRates] = useState<AdminHotelRate[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [savingRate, setSavingRate] = useState(false);
  const [bulkRateText, setBulkRateText] = useState('');
  const [rateForm, setRateForm] = useState({
    hotelName: '',
    destination: 'Sigiriya',
    roomCategory: 'Deluxe Room',
    boardBasis: 'HB',
    contractRate: '185',
    rackRate: '260',
    currency: 'USD',
    reservationsEmail: '',
    phone: '',
    websiteUrl: '',
    bookingComUrl: '',
    validUntil: '',
    notes: '',
  });
  const csvImportRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  useEffect(() => {
    if (!activeItinerary) return;
    setItinTitle(activeItinerary.title);
    setItinClient(activeItinerary.clientName);
    setItinPax(activeItinerary.pax);
    setItinStatus(activeItinerary.status);
    setItinCurrency(activeItinerary.currency);
    setItinOverview(activeItinerary.overview);
  }, [activeItinerary?.id, activeItinerary?.updatedAt]);

  useEffect(() => {
    if (!isOnline) return;
    setLoadingRates(true);
    suiteFetch('/api/suite/admin/hotel-rates')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.rates) setHotelRates(data.rates);
      })
      .catch(() => {})
      .finally(() => setLoadingRates(false));
  }, [suiteFetch, isOnline]);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setErrorMsg('Please select valid image files (JPG, PNG, or WebP).');
      return;
    }

    setUploadingPhotos(true);
    setErrorMsg(null);
    let uploadedCount = 0;
    try {
      for (const file of imageFiles) {
        const imageUrl = await compressImageFileToDataUrl(file);
        if (!imageUrl.startsWith('data:image/')) {
          throw new Error(`"${file.name}" is not a supported image format.`);
        }
        const cleanFileTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        const title = photoTitlePrefix.trim()
          ? imageFiles.length > 1
            ? `${photoTitlePrefix.trim()} (${uploadedCount + 1})`
            : photoTitlePrefix.trim()
          : cleanFileTitle || `${photoDest} Scenic Highlight`;

        const res = await suiteFetch('/api/suite/gallery', {
          method: 'POST',
          body: JSON.stringify({
            destination: photoDest.trim() || 'Sri Lanka',
            title,
            caption: photoCaption.trim(),
            imageUrl,
            tags: `${photoDest}, admin-upload`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || 'Photo upload failed.');
        if (data.photo) {
          onPhotoUploaded(data.photo);
          uploadedCount++;
        }
      }
      setPhotoTitlePrefix('');
      setPhotoCaption('');
      showNotice(`Uploaded ${uploadedCount} picture${uploadedCount === 1 ? '' : 's'} to Destination Gallery.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to upload selected pictures.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    const res = await suiteFetch(`/api/suite/gallery/${photoId}`, { method: 'DELETE' });
    if (res.ok) {
      onPhotoDeleted(photoId);
      showNotice('Picture removed from Destination Gallery.');
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMsg(data?.error || 'Failed to remove picture.');
    }
  };

  const handleSaveItineraryDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItinerary) return;
    setSavingItin(true);
    setErrorMsg(null);
    try {
      await onUpdateItinerary(activeItinerary, {
        title: itinTitle.trim() || activeItinerary.title,
        clientName: itinClient.trim() || activeItinerary.clientName,
        pax: Math.max(1, Number(itinPax) || 1),
        status: itinStatus,
        currency: itinCurrency,
        overview: itinOverview.trim(),
      });
      showNotice(`Updated "${itinTitle}" and saved to database.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save itinerary updates.');
    } finally {
      setSavingItin(false);
    }
  };

  const handleAddHotelRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRate(true);
    setErrorMsg(null);
    try {
      const res = await suiteFetch('/api/suite/admin/hotel-rates', {
        method: 'POST',
        body: JSON.stringify({
          ...rateForm,
          contractRate: Number(rateForm.contractRate) || 0,
          rackRate: Number(rateForm.rackRate) || 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Failed to save hotel rate.');
      if (data.rate) {
        setHotelRates((prev) => [data.rate, ...prev]);
      }
      setRateForm({
        ...rateForm,
        hotelName: '',
        reservationsEmail: '',
        phone: '',
        websiteUrl: '',
        bookingComUrl: '',
        notes: '',
      });
      showNotice(`Saved contract rate for ${data.rate?.hotelName || rateForm.hotelName}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save hotel contract rate.');
    } finally {
      setSavingRate(false);
    }
  };

  const handleBulkImportHotelRates = async (rawContent: string) => {
    const trimmed = rawContent.trim();
    if (!trimmed) return;
    setSavingRate(true);
    setErrorMsg(null);
    try {
      let rows: Array<Record<string, any>> = [];
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.rates) ? parsed.rates : [parsed];
      } else {
        rows = parseHotelRatesCsv(trimmed);
      }
      if (rows.length === 0) {
        throw new Error('No valid hotel rows detected. Use CSV headers or JSON array.');
      }
      const res = await suiteFetch('/api/suite/admin/hotel-rates', {
        method: 'POST',
        body: JSON.stringify({ rates: rows }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Bulk import failed.');
      if (Array.isArray(data.rates)) {
        setHotelRates((prev) => [...data.rates, ...prev]);
      }
      setBulkRateText('');
      showNotice(`Imported ${data.importedCount || rows.length} hotel contract rates.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to import hotel tariff file.');
    } finally {
      setSavingRate(false);
    }
  };

  const handleDeleteHotelRate = async (id: string) => {
    const res = await suiteFetch(`/api/suite/admin/hotel-rates/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setHotelRates((prev) => prev.filter((r) => r.id !== id));
      showNotice('Hotel rate deleted.');
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMsg(data?.error || 'Failed to delete hotel rate.');
    }
  };

  const handleDownloadCsvTemplate = () => {
    const csv =
      'hotelName,destination,roomCategory,boardBasis,contractRate,rackRate,currency,reservationsEmail,phone,websiteUrl,bookingComUrl,validUntil,notes\n' +
      '"Heritance Kandalama","Dambulla","Superior Room","HB",195,270,"USD","kandalama@heritancehotels.com","+94 66 555 5000","https://www.heritancehotels.com/kandalama","","2027-04-30","B2B Tour Operator Contract"\n' +
      '"Water Garden Sigiriya","Sigiriya","Deluxe Villa","HB",340,460,"USD","reservations@watergardensigiriya.com","+94 66 493 2000","https://www.watergardensigiriya.com","","2027-04-30","Private plunge pool tier"';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hansana-hotel-rates-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMasterBundle = async () => {
    try {
      const res = await suiteFetch('/api/suite/admin/export-bundle');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Export failed.');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hansana-itinerary-suite-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice('Downloaded complete Itinerary Suite JSON backup.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to export backup bundle.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Studio Header & Navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Itinerary Suite Administrator Studio</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Upload destination pictures, publish itineraries, manage B2B hotel rates, and keep your published app synced
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncOfflinePack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Sync Offline Cache</span>
            </button>
            <button
              type="button"
              onClick={handleExportMasterBundle}
              disabled={!isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export Suite Backup</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          {[
            { id: 'pictures' as AdminSection, label: `Upload Pictures (${customPhotos.length})`, icon: ImageIcon },
            { id: 'itineraries' as AdminSection, label: `Manage Itineraries (${itineraries.length})`, icon: FileText },
            { id: 'hotel_rates' as AdminSection, label: `Hotel Contract Rates (${hotelRates.length})`, icon: Building2 },
            { id: 'republish' as AdminSection, label: 'Republish & App Updates', icon: Rocket },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* 1. UPLOAD PICTURES */}
      {section === 'pictures' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold">Upload Destination & Hotel Pictures</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select one or multiple photos to upload directly into the Suite gallery for dossiers, PDFs, and itinerary videos
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold mb-1">Destination Tag</label>
              <input
                type="text"
                value={photoDest}
                onChange={(e) => setPhotoDest(e.target.value)}
                placeholder="e.g. Sigiriya, Ella, Galle"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title (Optional)</label>
              <input
                type="text"
                value={photoTitlePrefix}
                onChange={(e) => setPhotoTitlePrefix(e.target.value)}
                placeholder="Uses filename if blank"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Caption (Optional)</label>
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Editorial description"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultiPhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhotos || !isOnline}
                onClick={() => photoInputRef.current?.click()}
                className="w-full py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {uploadingPhotos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingPhotos ? 'Uploading...' : 'Select & Upload Pictures'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
              Uploaded Custom Pictures ({customPhotos.length}) + {PRESET_GALLERY_PHOTOS.length} Built-In Presets
            </div>
            {customPhotos.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No custom pictures uploaded yet. Click &ldquo;Select &amp; Upload Pictures&rdquo; above to add photos.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {customPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                  >
                    <img src={photo.imageUrl} alt={photo.title} className="w-full h-36 object-cover" />
                    <div className="p-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                          {photo.destination}
                        </div>
                        <div className="text-xs font-bold truncate">{photo.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(photo.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                        title="Delete photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MANAGE & PUBLISH ITINERARIES */}
      {section === 'itineraries' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Saved Circuits ({itineraries.length})</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onCreateBlankItinerary}
                  disabled={!isOnline}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Circuit</span>
                </button>
                <button
                  type="button"
                  onClick={() => itinImportRef.current?.click()}
                  disabled={!isOnline}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Upload JSON</span>
                </button>
                <input
                  ref={itinImportRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={onImportJsonFile}
                  className="hidden"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {itineraries.map((itin) => {
                const selected = activeItinerary?.id === itin.id;
                return (
                  <div
                    key={itin.id}
                    onClick={() => onSelectItinerary(itin.id)}
                    className={`p-3 rounded-xl border cursor-pointer flex items-start justify-between gap-2 ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/50'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase">
                        <span className="text-emerald-600 dark:text-emerald-400">{itin.referenceCode}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          {itin.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold truncate mt-0.5">{itin.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {itin.clientName} · {itin.days.length} Days · {itin.currency}
                      </div>
                    </div>
                    {itineraries.length > 1 && (
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onDeleteItinerary(itin.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete itinerary"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            {activeItinerary ? (
              <form onSubmit={handleSaveItineraryDetails} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold">Edit & Publish Selected Itinerary</h3>
                    <div className="text-[11px] text-slate-500">{activeItinerary.referenceCode}</div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenVideoStudio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Create Video for This Circuit</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Circuit Title</label>
                    <input
                      type="text"
                      required
                      value={itinTitle}
                      onChange={(e) => setItinTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Client / Package Label</label>
                    <input
                      type="text"
                      required
                      value={itinClient}
                      onChange={(e) => setItinClient(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Pax</label>
                      <input
                        type="number"
                        min={1}
                        value={itinPax}
                        onChange={(e) => setItinPax(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Currency</label>
                      <select
                        value={itinCurrency}
                        onChange={(e) => setItinCurrency(e.target.value)}
                        className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="LKR">LKR</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Status</label>
                      <select
                        value={itinStatus}
                        onChange={(e) => setItinStatus(e.target.value)}
                        className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      >
                        <option value="draft">Draft</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="published">Published</option>
                      </select>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Executive Overview</label>
                    <textarea
                      rows={3}
                      value={itinOverview}
                      onChange={(e) => setItinOverview(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingItin}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingItin ? 'Saving...' : 'Save & Publish Updates'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">Select an itinerary on the left to edit.</p>
            )}
          </div>
        </div>
      )}

      {/* 3. HOTEL CONTRACT RATES UPLOAD & DIRECTORY */}
      {section === 'hotel_rates' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add Single Hotel Rate */}
            <form
              onSubmit={handleAddHotelRate}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3.5"
            >
              <h3 className="text-sm font-bold">Add Hotel Contract Rate</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Hotel Name</label>
                  <input
                    type="text"
                    required
                    value={rateForm.hotelName}
                    onChange={(e) => setRateForm({ ...rateForm, hotelName: e.target.value })}
                    placeholder="e.g. Heritance Kandalama"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Destination</label>
                  <input
                    type="text"
                    required
                    value={rateForm.destination}
                    onChange={(e) => setRateForm({ ...rateForm, destination: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Room Category</label>
                  <input
                    type="text"
                    value={rateForm.roomCategory}
                    onChange={(e) => setRateForm({ ...rateForm, roomCategory: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Board</label>
                    <select
                      value={rateForm.boardBasis}
                      onChange={(e) => setRateForm({ ...rateForm, boardBasis: e.target.value })}
                      className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    >
                      <option value="BB">BB</option>
                      <option value="HB">HB</option>
                      <option value="FB">FB</option>
                      <option value="AI">AI</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Currency</label>
                    <select
                      value={rateForm.currency}
                      onChange={(e) => setRateForm({ ...rateForm, currency: e.target.value })}
                      className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="LKR">LKR</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Net Contract Rate / Night</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={rateForm.contractRate}
                    onChange={(e) => setRateForm({ ...rateForm, contractRate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Public / Rack Rate</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={rateForm.rackRate}
                    onChange={(e) => setRateForm({ ...rateForm, rackRate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Reservations Email</label>
                  <input
                    type="email"
                    value={rateForm.reservationsEmail}
                    onChange={(e) => setRateForm({ ...rateForm, reservationsEmail: e.target.value })}
                    placeholder="reservations@hotel.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Valid Until (Optional)</label>
                  <input
                    type="date"
                    value={rateForm.validUntil}
                    onChange={(e) => setRateForm({ ...rateForm, validUntil: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingRate || !isOnline}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{savingRate ? 'Saving...' : 'Save Hotel Rate'}</span>
              </button>
            </form>

            {/* Bulk CSV / JSON Import */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">Bulk Upload Hotel Rates (CSV / JSON)</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Upload a tariff CSV or paste rows below—synced immediately into Hotel Rates & Gmail
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Template CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => csvImportRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Upload CSV/JSON</span>
                  </button>
                  <input
                    ref={csvImportRef}
                    type="file"
                    accept=".csv,.json,text/csv,application/json"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) await handleBulkImportHotelRates(await f.text());
                    }}
                  />
                </div>
              </div>

              <textarea
                rows={6}
                value={bulkRateText}
                onChange={(e) => setBulkRateText(e.target.value)}
                placeholder="Paste CSV with header (hotelName,destination,roomCategory,boardBasis,contractRate,rackRate,currency,reservationsEmail) or JSON array..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
              />
              <button
                type="button"
                disabled={!bulkRateText.trim() || savingRate || !isOnline}
                onClick={() => handleBulkImportHotelRates(bulkRateText)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Pasted Tariff Rows</span>
              </button>
            </div>
          </div>

          {/* Saved Curated Hotel Rates List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold mb-3">
              Curated B2B Hotel Contract Rates ({hotelRates.length})
            </h3>
            {loadingRates ? (
              <p className="text-xs text-slate-500 py-4">Loading hotel tariff directory...</p>
            ) : hotelRates.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No hotel contract rates added yet. Add properties above or import a CSV tariff sheet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[10px]">
                    <tr>
                      <th className="py-2 pr-3">Hotel & Destination</th>
                      <th className="py-2 pr-3">Room / Board</th>
                      <th className="py-2 pr-3">Net Rate</th>
                      <th className="py-2 pr-3">Rack</th>
                      <th className="py-2 pr-3">Reservations Email</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {hotelRates.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-slate-900 dark:text-white">{r.hotelName}</div>
                          <div className="text-[11px] text-slate-500">{r.destination}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          {r.roomCategory} ({r.boardBasis})
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {r.currency} {r.contractRate.toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-400 tabular-nums">
                          {r.rackRate > 0 ? `${r.currency} ${r.rackRate.toLocaleString()}` : '—'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px]">
                          {r.reservationsEmail || '—'}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteHotelRate(r.id)}
                            className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. REPUBLISH & LIVE UPDATES CENTER */}
      {section === 'republish' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Rocket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>How to Republish App Updates to Your Live Domain</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Everything you upload inside this Administrator Studio (pictures, itineraries, and hotel rates) saves directly to your live server database immediately. Whenever code changes are made in AI Studio, follow these steps to push them to your published link:
            </p>
          </div>

          <ol className="list-decimal list-inside space-y-2.5 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <li>
              In the top-right bar of Google AI Studio, click the <span className="font-bold">Deploy / Publish</span> (rocket/share) button.
            </li>
            <li>
              Choose your existing Cloud Run / AI Studio published app (<span className="font-mono font-semibold">{PUBLISHED_DOMAIN_URL}</span>) and click <span className="font-bold">Redeploy / Update</span> to enable republishing the latest build.
            </li>
            <li>
              If you use Gmail OAuth on that custom domain, confirm <span className="font-mono">ledgerproproductofashvinsenithu.ai.studio</span> is listed under <span className="font-semibold">Authorized JavaScript origins</span> in Google Cloud Console and <span className="font-semibold">Authorized domains</span> in Firebase Authentication.
            </li>
          </ol>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
              <div className="text-xs font-bold">Published App URL</div>
              <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                {PUBLISHED_DOMAIN_URL}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(PUBLISHED_DOMAIN_URL, 'pub-url')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold cursor-pointer"
                >
                  {copiedId === 'pub-url' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === 'pub-url' ? 'Copied!' : 'Copy URL'}</span>
                </button>
                <a
                  href={PUBLISHED_DOMAIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Published App</span>
                </a>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
              <div className="text-xs font-bold">Direct Itinerary Suite URL (Published)</div>
              <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate">
                {getItinerarySuiteUrl('https://ledgerproproductofashvinsenithu.ai.studio')}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      getItinerarySuiteUrl('https://ledgerproproductofashvinsenithu.ai.studio'),
                      'pub-suite-url'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold cursor-pointer"
                >
                  {copiedId === 'pub-suite-url' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedId === 'pub-suite-url' ? 'Copied!' : 'Copy Suite Link'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
