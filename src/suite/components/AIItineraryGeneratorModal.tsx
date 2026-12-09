import React, { useState } from 'react';
import { Sparkles, X, Loader2 } from 'lucide-react';
import { SuiteItinerary } from '../types';
import { useSuiteAuth } from '../context/SuiteAuthContext';

interface AIItineraryGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerated: (itinerary: SuiteItinerary) => void;
}

export const AIItineraryGeneratorModal: React.FC<AIItineraryGeneratorModalProps> = ({
  isOpen,
  onClose,
  onGenerated,
}) => {
  const { suiteFetch } = useSuiteAuth();
  const [brief, setBrief] = useState(
    '6-day private luxury Sri Lanka honeymoon covering Sigiriya Lion Rock, Kandy temple ceremony, scenic highland tea train to Ella, Yala leopard safari, and Galle Fort coastal boutique stay.'
  );
  const [clientName, setClientName] = useState('Aarav & Maya Senanayake');
  const [daysCount, setDaysCount] = useState(6);
  const [pax, setPax] = useState(2);
  const [budgetTier, setBudgetTier] = useState('Luxury Boutique');
  const [travelStyle, setTravelStyle] = useState('Cultural, Wildlife & Scenic Coast');
  const [currency, setCurrency] = useState('USD');
  const [startDate, setStartDate] = useState(() =>
    new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await suiteFetch('/api/suite/ai/generate-itinerary', {
        method: 'POST',
        body: JSON.stringify({
          brief,
          clientName,
          daysCount,
          pax,
          budgetTier,
          travelStyle,
          currency,
          startDate,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to generate AI itinerary.');
      }
      onGenerated(data.itinerary);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Unable to generate itinerary.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">AI Circuit Itinerary Architect</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generates multi-day dossier, map waypoints, tax invoice & auto-assigns destination imagery
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Plain-Text Trip Brief & Client Preferences
            </label>
            <textarea
              required
              rows={4}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe destinations, pace, special interests (tea estates, leopards, beaches, heritage), dietary/accessibility notes..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Client / Group Name</label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Departure Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Days (1–14)</label>
              <input
                type="number"
                min={1}
                max={14}
                value={daysCount}
                onChange={(e) => setDaysCount(Math.min(14, Math.max(1, Number(e.target.value) || 1)))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Travelers (Pax)</label>
              <input
                type="number"
                min={1}
                max={40}
                value={pax}
                onChange={(e) => setPax(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Budget Tier</label>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="Luxury Boutique">Luxury Boutique</option>
                <option value="5-Star Heritage">5-Star Heritage</option>
                <option value="4-Star Premium">4-Star Premium</option>
                <option value="Mid-Range Comfort">Mid-Range Comfort</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="LKR">LKR</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Travel Pace & Focus</label>
            <input
              type="text"
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{loading ? 'Generating Circuit...' : 'Generate & Assign Imagery'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
