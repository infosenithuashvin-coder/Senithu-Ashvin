import React, { useState } from 'react';
import { Upload, Trash2, CheckCircle2, ImagePlus } from 'lucide-react';
import { GalleryPhoto, SuiteItinerary } from '../types';
import { PRESET_GALLERY_PHOTOS } from '../data/presetGallery';
import { useSuiteAuth } from '../context/SuiteAuthContext';

interface DestinationGalleryPanelProps {
  activeItinerary: SuiteItinerary | null;
  customPhotos: GalleryPhoto[];
  onPhotoUploaded: (photo: GalleryPhoto) => void;
  onPhotoDeleted: (id: string) => void;
  onAssignToDay: (dayNumber: number, photo: GalleryPhoto) => Promise<void>;
}

export const DestinationGalleryPanel: React.FC<DestinationGalleryPanelProps> = ({
  activeItinerary,
  customPhotos,
  onPhotoUploaded,
  onPhotoDeleted,
  onAssignToDay,
}) => {
  const { suiteFetch, isOnline } = useSuiteAuth();
  const [destination, setDestination] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignedFeedback, setAssignedFeedback] = useState<string | null>(null);
  const [selectedDayMap, setSelectedDayMap] = useState<Record<string, number>>({});

  const allPhotos = [...customPhotos, ...PRESET_GALLERY_PHOTOS];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageData(String(reader.result || ''));
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageData) {
      setError('Please select an image file to upload.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await suiteFetch('/api/suite/gallery', {
        method: 'POST',
        body: JSON.stringify({ destination, title, caption, imageUrl: imageData }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Upload failed.');
      onPhotoUploaded(data.photo);
      setDestination('');
      setTitle('');
      setCaption('');
      setImageData('');
    } catch (err: any) {
      setError(err?.message || 'Failed to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleAssign = async (photo: GalleryPhoto) => {
    if (!activeItinerary || activeItinerary.days.length === 0) return;
    const targetDay = selectedDayMap[photo.id] || activeItinerary.days[0].dayNumber;
    await onAssignToDay(targetDay, photo);
    setAssignedFeedback(`Assigned "${photo.title}" to Day ${targetDay}`);
    setTimeout(() => setAssignedFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Upload Custom Destination Photo Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold">Destination Photo Gallery</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assign curated Sri Lanka circuit imagery or upload custom property photos directly to any itinerary day
            </p>
          </div>
          {assignedFeedback && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{assignedFeedback}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Destination</label>
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Nuwara Eliya"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Photo Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tea Estate Bungalow"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold mb-1">Choose Image File</label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
              <ImagePlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{imageData ? 'Image ready' : 'Select JPG / PNG...'}</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={uploading || !isOnline}
              className="w-full py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Add to Gallery'}</span>
            </button>
          </div>
        </form>
        {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {/* Gallery Grid (Single Elevation Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {allPhotos.map((photo) => {
          const daysUsingPhoto =
            activeItinerary?.days.filter((d) => d.photoId === photo.id).map((d) => `Day ${d.dayNumber}`) || [];

          return (
            <div
              key={photo.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-950 overflow-hidden relative">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover"
                  />
                  {!photo.isPreset && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await suiteFetch(`/api/suite/gallery/${photo.id}`, {
                          method: 'DELETE',
                        });
                        if (res.ok) {
                          onPhotoDeleted(photo.id);
                        } else {
                          const data = await res.json().catch(() => ({}));
                          setError(data?.error || 'Failed to delete photo.');
                        }
                      }}
                      aria-label="Delete custom photo"
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-950/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    <span>{photo.destination}</span>
                    {daysUsingPhoto.length > 0 && (
                      <span className="text-slate-600 dark:text-slate-300 normal-case">
                        Assigned: {daysUsingPhoto.join(', ')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                    {photo.title}
                  </h3>
                  {photo.caption && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {photo.caption}
                    </p>
                  )}
                </div>
              </div>

              {activeItinerary && activeItinerary.days.length > 0 && (
                <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <select
                    aria-label={`Select day for ${photo.title}`}
                    value={selectedDayMap[photo.id] || activeItinerary.days[0].dayNumber}
                    onChange={(e) =>
                      setSelectedDayMap((prev) => ({
                        ...prev,
                        [photo.id]: Number(e.target.value),
                      }))
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    {activeItinerary.days.map((d) => (
                      <option key={d.dayNumber} value={d.dayNumber}>
                        Day {d.dayNumber}: {d.destination}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssign(photo)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Assign
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
