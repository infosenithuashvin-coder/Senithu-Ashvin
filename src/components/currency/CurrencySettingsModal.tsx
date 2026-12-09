import React, { useState } from 'react';
import { 
  X, 
  Coins, 
  RefreshCw, 
  Sparkles, 
  Check, 
  RotateCcw, 
  Globe, 
  TrendingUp,
  Info,
  DollarSign
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

interface CurrencySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CurrencySettingsModal: React.FC<CurrencySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { 
    company, 
    supportedCurrencies, 
    exchangeRates, 
    setBaseCurrency, 
    updateExchangeRate, 
    resetExchangeRatesToDefault,
    fetchAiExchangeRate,
    formatMoney,
    formatMoneyWithCurrency
  } = useAccounting();

  const [fetchingCurrency, setFetchingCurrency] = useState<string | null>(null);
  const [fxNotes, setFxNotes] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRefreshSingleRate = async (currCode: string) => {
    setFetchingCurrency(currCode);
    try {
      const data = await fetchAiExchangeRate(currCode, company.currency);
      if (data && data.rate) {
        updateExchangeRate(currCode, data.rate);
        setFxNotes(prev => ({
          ...prev,
          [currCode]: data.marketContext || data.formattedRate
        }));
        setSuccessMessage(`Updated ${currCode} rate to ${data.rate}`);
        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } finally {
      setFetchingCurrency(null);
    }
  };

  const handleRefreshAll = async () => {
    setFetchingCurrency('ALL');
    try {
      for (const curr of supportedCurrencies) {
        if (curr.code !== company.currency) {
          const data = await fetchAiExchangeRate(curr.code, company.currency);
          if (data && data.rate) {
            updateExchangeRate(curr.code, data.rate);
          }
        }
      }
      setSuccessMessage(`Refreshed all market exchange rates against ${company.currency}`);
      setTimeout(() => setSuccessMessage(null), 3500);
    } finally {
      setFetchingCurrency(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Global Currency & Exchange Rates</h2>
              <p className="text-xs text-slate-500">Manage company reporting currency and foreign transaction conversion rates</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs">
          
          {/* Base Reporting Currency Card */}
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-5 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">
                  General Ledger Base Currency
                </span>
                <h3 className="text-sm font-bold text-white">Company Reporting Denomination</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-slate-800 text-emerald-300 px-2.5 py-1 rounded border border-slate-700">
                Base: {company.currency} ({company.currencySymbol})
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              All financial reports (P&L, Balance Sheet, Trial Balance) are denominated in this base currency. International invoices and bills are converted using the spot exchange rates below.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Switch Base Currency:</span>
              <div className="flex flex-wrap gap-1.5">
                {supportedCurrencies.map((curr) => {
                  const isBase = curr.code === company.currency;
                  return (
                    <button
                      key={curr.code}
                      onClick={() => setBaseCurrency(curr.code)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                        isBase
                          ? 'bg-emerald-500 text-slate-950 font-bold shadow-xs'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700'
                      }`}
                    >
                      <span>{curr.flag}</span>
                      <span>{curr.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Feedback message */}
          {successMessage && (
            <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {/* Foreign Exchange Rates Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Exchange Rates against 1 {company.currency}
                </h4>
                <p className="text-[11px] text-slate-500">
                  Rate is the conversion multiplier: <code>Base Amount = Foreign Amount × Rate</code>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetExchangeRatesToDefault}
                  className="px-2.5 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-100 text-[11px] font-medium flex items-center gap-1"
                  title="Reset to benchmark parity"
                >
                  <RotateCcw className="w-3 h-3 text-slate-400" />
                  <span>Reset Default</span>
                </button>

                <button
                  type="button"
                  onClick={handleRefreshAll}
                  disabled={fetchingCurrency !== null}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow-2xs disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{fetchingCurrency === 'ALL' ? 'Updating...' : 'AI Live Refresh'}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 px-3">Currency</th>
                    <th className="py-2.5 px-3">Exchange Rate (to {company.currency})</th>
                    <th className="py-2.5 px-3">Example Conversion</th>
                    <th className="py-2.5 px-3 text-right">Live Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supportedCurrencies.map((curr) => {
                    const isBase = curr.code === company.currency;
                    const rate = isBase ? 1.0 : (exchangeRates[curr.code] || 1.0);
                    const isBusy = fetchingCurrency === curr.code || fetchingCurrency === 'ALL';
                    const sample100 = +(100 * rate).toFixed(2);

                    return (
                      <tr key={curr.code} className={`hover:bg-slate-50/60 ${isBase ? 'bg-emerald-50/20' : ''}`}>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{curr.flag}</span>
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{curr.code}</span>
                                {isBase && (
                                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 rounded">
                                    Base
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">{curr.name} ({curr.symbol})</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          {isBase ? (
                            <span className="font-mono text-slate-400 font-bold">1.0000 (Peg)</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400 font-mono text-[11px]">1 {curr.code} =</span>
                              <input
                                type="number"
                                step="0.0001"
                                min="0.0001"
                                value={rate}
                                onChange={(e) => updateExchangeRate(curr.code, parseFloat(e.target.value) || 1.0)}
                                className="w-24 p-1.5 rounded border border-slate-200 font-mono text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                              <span className="text-slate-500 font-mono text-[11px]">{company.currency}</span>
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {formatMoneyWithCurrency(100, curr.code)} = <strong className="text-slate-900">{formatMoney(sample100)}</strong>
                        </td>

                        <td className="py-2.5 px-3 text-right">
                          {!isBase && (
                            <button
                              type="button"
                              onClick={() => handleRefreshSingleRate(curr.code)}
                              disabled={isBusy}
                              className="px-2 py-1 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded border border-slate-200 text-[11px] font-medium transition-colors"
                              title="Fetch real-time exchange rate with Gemini AI"
                            >
                              <RefreshCw className={`w-3 h-3 inline mr-1 ${isBusy ? 'animate-spin text-emerald-600' : ''}`} />
                              <span>Check</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Informational Guidance */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 space-y-1">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-600" />
              <span>International Accounting & FX Variance Guidance</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              When creating invoices or recording expenses, you can choose any foreign currency. The system records the transaction at the agreed exchange rate, automatically posting the converted base equivalent into your General Ledger and VAT/GST clearing accounts.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            >
              Done & Save Settings
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
