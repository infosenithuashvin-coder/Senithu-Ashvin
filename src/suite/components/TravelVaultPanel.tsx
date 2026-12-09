import React, { useState, useEffect } from 'react';
import {
  Search,
  Pin,
  PinOff,
  Plus,
  Trash2,
  FileText,
  WifiOff,
  X,
} from 'lucide-react';
import { SuiteItinerary, VaultDocument } from '../types';
import { useSuiteAuth } from '../context/SuiteAuthContext';
import { cacheVaultDocsOffline, loadOfflineVaultDocs } from '../utils/suiteOfflineDB';

interface TravelVaultPanelProps {
  activeItinerary: SuiteItinerary | null;
}

export const TravelVaultPanel: React.FC<TravelVaultPanelProps> = ({ activeItinerary }) => {
  const { user, suiteFetch, isOnline } = useSuiteAuth();
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add Document Form State
  const [docType, setDocType] = useState('Flight Ticket');
  const [title, setTitle] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [holderName, setHolderName] = useState(activeItinerary?.clientName || '');
  const [tags, setTags] = useState('');
  const [contentText, setContentText] = useState('');
  const [pinnedOffline, setPinnedOffline] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVault = async (searchQuery = '') => {
    if (!user) return;
    setSearching(true);
    try {
      if (!isOnline) {
        const offlineDocs = await loadOfflineVaultDocs(user.id);
        const qLower = searchQuery.trim().toLowerCase();
        const filtered = qLower
          ? offlineDocs.filter(
              (d) =>
                d.title.toLowerCase().includes(qLower) ||
                d.docType.toLowerCase().includes(qLower) ||
                d.referenceNo.toLowerCase().includes(qLower) ||
                d.tags.toLowerCase().includes(qLower) ||
                d.contentText.toLowerCase().includes(qLower)
            )
          : offlineDocs;
        setDocs(filtered);
        return;
      }

      const url = searchQuery.trim()
        ? `/api/suite/vault/search?q=${encodeURIComponent(searchQuery.trim())}`
        : '/api/suite/vault';
      const res = await suiteFetch(url);
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.docs)) {
        setDocs(data.docs);
        if (!searchQuery.trim()) {
          await cacheVaultDocsOffline(user.id, data.docs);
        }
      }
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    loadVault('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isOnline]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadVault(query);
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await suiteFetch('/api/suite/vault', {
        method: 'POST',
        body: JSON.stringify({
          itineraryId: activeItinerary?.id || '',
          docType,
          title,
          referenceNo,
          holderName,
          tags,
          contentText,
          pinnedOffline,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Failed to store travel document.');
      const next = [data.doc, ...docs];
      setDocs(next);
      if (user) await cacheVaultDocsOffline(user.id, next);
      setIsAddOpen(false);
      setTitle('');
      setReferenceNo('');
      setTags('');
      setContentText('');
    } catch (err: any) {
      setError(err?.message || 'Error storing document.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (doc: VaultDocument) => {
    const nextPinned = !doc.pinnedOffline;
    const res = await suiteFetch(`/api/suite/vault/${doc.id}/pin`, {
      method: 'PATCH',
      body: JSON.stringify({ pinnedOffline: nextPinned }),
    });
    if (res.ok) {
      const next = docs.map((d) => (d.id === doc.id ? { ...d, pinnedOffline: nextPinned } : d));
      setDocs(next);
      if (user) await cacheVaultDocsOffline(user.id, next);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    const res = await suiteFetch(`/api/suite/vault/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const next = docs.filter((d) => d.id !== id);
      setDocs(next);
      if (user) await cacheVaultDocsOffline(user.id, next);
    }
  };

  return (
    <div className="space-y-5">
      {/* FTS5 Search & Add Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SQLite FTS5 vault (e.g. Emirates, Yala, voucher, passport, Sigiriya)..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                loadVault('');
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
            >
              Reset
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          disabled={!isOnline}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Travel Document</span>
        </button>
      </div>

      {!isOnline && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline remote mode active — displaying tickets & documents cached in IndexedDB.</span>
        </div>
      )}

      {/* Documents List */}
      {docs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <div className="text-sm font-semibold">No matching travel documents</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add flight e-tickets, hotel vouchers, ETA visas, or safari permits and pin them for remote offline access.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {doc.docType} {doc.referenceNo ? `· ${doc.referenceNo}` : ''}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {doc.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!isOnline}
                      onClick={() => handleTogglePin(doc)}
                      title={doc.pinnedOffline ? 'Pinned for offline access' : 'Pin for remote offline access'}
                      className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                        doc.pinnedOffline
                          ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {doc.pinnedOffline ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                    </button>
                    {isOnline && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        title="Delete document"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {doc.holderName && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Holder: {doc.holderName}
                  </div>
                )}

                <p className="text-xs text-slate-700 dark:text-slate-300 mt-3 leading-relaxed">
                  {doc.contentText}
                </p>

                {doc.matchSnippet && (
                  <div className="mt-2.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-lg">
                    FTS Match: {doc.matchSnippet}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate">{doc.tags || 'No tags'}</span>
                <span>{doc.pinnedOffline ? 'Pinned Offline (IndexedDB)' : 'Cloud Indexed'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Document Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h3 className="text-base font-bold">Store Indexed Travel Document</h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDoc} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="Flight Ticket">Flight Ticket</option>
                    <option value="Hotel Voucher">Hotel Voucher</option>
                    <option value="Permit & Visa">Permit & Visa</option>
                    <option value="Passport Record">Passport Record</option>
                    <option value="Travel Insurance">Travel Insurance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Reference / PNR</label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="e.g. EK-883920"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Kandy-Ella First Class Rail Pass"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Holder Name</label>
                  <input
                    type="text"
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Search Tags</label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="rail, ella, ticket"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Full-Text Indexed Details</label>
                <textarea
                  required
                  rows={4}
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder="Paste ticket terms, seat numbers, gate/terminal details, confirmation codes, emergency numbers..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinnedOffline}
                  onChange={(e) => setPinnedOffline(e.target.checked)}
                />
                <span>Pin for offline IndexedDB remote access</span>
              </label>

              {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {saving ? 'Indexing...' : 'Save & Index Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
