import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { InvoiceLineItem, SuiteItinerary } from '../types';

interface TaxInvoiceViewProps {
  itinerary: SuiteItinerary;
  onSaveInvoiceChanges: (updates: Partial<SuiteItinerary>) => Promise<void>;
}

function buildInvoiceLines(itinerary: SuiteItinerary): InvoiceLineItem[] {
  if (itinerary.invoiceLineItems && itinerary.invoiceLineItems.length > 0) {
    return itinerary.invoiceLineItems;
  }
  return itinerary.days.map((d) => ({
    description: `Day ${d.dayNumber}: ${d.destination} — ${d.accommodation || d.title}`,
    quantity: 1,
    unitPrice: Number(d.estimatedCost || 0),
  }));
}

export const TaxInvoiceView: React.FC<TaxInvoiceViewProps> = ({
  itinerary,
  onSaveInvoiceChanges,
}) => {
  const [lines, setLines] = useState<InvoiceLineItem[]>(() => buildInvoiceLines(itinerary));
  const [taxRate, setTaxRate] = useState<number>(Number(itinerary.taxRate ?? 15));
  const [notes, setNotes] = useState<string>(itinerary.invoiceNotes || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setLines(buildInvoiceLines(itinerary));
    setTaxRate(Number(itinerary.taxRate ?? 15));
    setNotes(itinerary.invoiceNotes || '');
    setSavedNotice(false);
  }, [itinerary.id]);

  const subtotal = lines.reduce(
    (sum, li) => sum + Number(li.quantity || 0) * Number(li.unitPrice || 0),
    0
  );
  const taxAmount = subtotal * (Number(taxRate || 0) / 100);
  const grandTotal = subtotal + taxAmount;

  const updateLine = (index: number, patch: Partial<InvoiceLineItem>) => {
    setLines((prev) => prev.map((li, idx) => (idx === index ? { ...li, ...patch } : li)));
    setSavedNotice(false);
  };

  const addLine = () => {
    setLines((prev) => [...prev, { description: 'Additional Tour Service', quantity: 1, unitPrice: 100 }]);
    setSavedNotice(false);
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
    setSavedNotice(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveInvoiceChanges({
        invoiceLineItems: lines,
        taxRate,
        invoiceNotes: notes,
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
      {/* Commercial Tax Invoice Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Commercial Tax Invoice
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            Hansana Tours And Travels PVT LTD
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            SLTDA Registered Inbound Tour Operator · Colombo, Sri Lanka
          </p>
        </div>

        <div className="sm:text-right text-xs space-y-1 tabular-nums">
          <div className="font-bold text-slate-900 dark:text-white">
            Invoice Ref: INV-{itinerary.referenceCode}
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            Billed To: <span className="font-semibold text-slate-800 dark:text-slate-200">{itinerary.clientName}</span> ({itinerary.pax} Pax)
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            Travel Period: {itinerary.startDate} to {itinerary.endDate}
          </div>
        </div>
      </div>

      {/* Editable Line Items Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-3">Service Description</th>
              <th className="py-2.5 px-3 w-24 text-right">Qty</th>
              <th className="py-2.5 px-3 w-36 text-right">Unit Price ({itinerary.currency})</th>
              <th className="py-2.5 px-3 w-36 text-right">Line Total ({itinerary.currency})</th>
              <th className="py-2.5 pl-2 w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {lines.map((li, idx) => (
              <tr key={idx}>
                <td className="py-2.5 pr-3">
                  <input
                    type="text"
                    value={li.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </td>
                <td className="py-2.5 px-3">
                  <input
                    type="number"
                    min={1}
                    value={li.quantity}
                    onChange={(e) => updateLine(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-right tabular-nums"
                  />
                </td>
                <td className="py-2.5 px-3">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={li.unitPrice}
                    onChange={(e) => updateLine(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-right tabular-nums"
                  />
                </td>
                <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                  {(Number(li.quantity || 0) * Number(li.unitPrice || 0)).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="py-2.5 pl-2 text-right">
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    aria-label="Remove line item"
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col md:flex-row justify-between gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex-1 space-y-3">
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Add Invoice Line Item</span>
          </button>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Commercial Tax / Payment Terms Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setSavedNotice(false);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        <div className="w-full md:w-80 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>Subtotal</span>
            <span className="font-semibold tabular-nums">
              {itinerary.currency} {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <span>VAT / Tourism Levy (%)</span>
              <input
                type="number"
                min={0}
                max={50}
                step="0.5"
                value={taxRate}
                onChange={(e) => {
                  setTaxRate(Math.max(0, Number(e.target.value) || 0));
                  setSavedNotice(false);
                }}
                className="w-16 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-right tabular-nums"
              />
            </label>
            <span className="font-semibold tabular-nums">
              {itinerary.currency} {taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-900 dark:text-white">
            <span>Commercial Total</span>
            <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
              {itinerary.currency} {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            {savedNotice && <span className="text-emerald-600 dark:text-emerald-400 text-[11px]">Saved to SQLite</span>}
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Tax Invoice'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
