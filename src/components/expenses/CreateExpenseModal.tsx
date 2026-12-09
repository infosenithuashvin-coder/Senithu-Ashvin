import React, { useState } from 'react';
import { 
  X, 
  Receipt, 
  Calendar, 
  Building2, 
  DollarSign, 
  Tag, 
  CreditCard,
  Globe,
  RefreshCw,
  Info,
  Mic,
  MicOff
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { ExpenseCategory, TaxCode } from '../../types/accounting';

interface CreateExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpenseCreated?: (expenseId: string) => void;
}

export const CreateExpenseModal: React.FC<CreateExpenseModalProps> = ({
  isOpen,
  onClose,
  onExpenseCreated,
}) => {
  const { 
    addExpense, 
    accounts, 
    formatMoney, 
    formatMoneyWithCurrency,
    company, 
    supportedCurrencies, 
    getExchangeRate, 
    fetchAiExchangeRate 
  } = useAccounting();

  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [referenceNumber, setReferenceNumber] = useState(`EXP-${Math.floor(1000 + Math.random() * 9000)}`);
  const [category, setCategory] = useState<ExpenseCategory>('Hotel & Accommodation');
  const [accountCode, setAccountCode] = useState('5-1000');
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [taxCode, setTaxCode] = useState<TaxCode>('GST');
  const [paymentMethod, setPaymentMethod] = useState('Corporate Credit Card');
  const [paidFromAccount, setPaidFromAccount] = useState('1-1100');
  const [notes, setNotes] = useState('');
  const [isTaxDeductible, setIsTaxDeductible] = useState(true);

  // Live Voice Note Dictation / Recording State
  const [isRecordingNote, setIsRecordingNote] = useState(false);
  const recognitionRef = React.useRef<any>(null);

  const toggleVoiceRecordingNote = () => {
    if (isRecordingNote) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setIsRecordingNote(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsRecordingNote(true);
      };

      rec.onresult = (ev: any) => {
        let fullTranscript = '';
        for (let i = 0; i < ev.results.length; i++) {
          fullTranscript += ev.results[i][0].transcript + ' ';
        }
        if (fullTranscript.trim()) {
          setNotes(fullTranscript.trim());
        }
      };

      rec.onerror = () => {
        setIsRecordingNote(false);
      };

      rec.onend = () => {
        setIsRecordingNote(false);
      };

      rec.start();
      recognitionRef.current = rec;
    } catch {
      setIsRecordingNote(false);
    }
  };

  // Multi-Currency & FX
  const [currency, setCurrency] = useState<string>(company.currency);
  const [exchangeRate, setExchangeRate] = useState<number>(1.0);
  const [isFetchingFx, setIsFetchingFx] = useState(false);
  const [fxNote, setFxNote] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    const newRate = getExchangeRate(newCurrency, company.currency);
    setExchangeRate(newRate);
    setFxNote(null);
  };

  const handleFetchAiFx = async () => {
    setIsFetchingFx(true);
    setFxNote(null);
    try {
      const result = await fetchAiExchangeRate(currency, company.currency);
      if (result && result.rate) {
        setExchangeRate(result.rate);
        setFxNote(result.marketContext || result.formattedRate);
      }
    } finally {
      setIsFetchingFx(false);
    }
  };

  const taxRate = taxCode === 'GST' || taxCode === 'VAT' ? company.standardTaxRate : 0;
  const taxAmount = +(totalAmount * (taxRate / (1 + taxRate))).toFixed(2);
  const subtotal = +(totalAmount - taxAmount).toFixed(2);

  const effectiveRate = currency === company.currency ? 1.0 : (exchangeRate || 1.0);
  const baseTotalAmount = +(totalAmount * effectiveRate).toFixed(2);
  const baseSubtotal = +(subtotal * effectiveRate).toFixed(2);
  const baseTaxAmount = +(taxAmount * effectiveRate).toFixed(2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor || totalAmount <= 0) return;

    const created = addExpense({
      vendor,
      date,
      referenceNumber,
      category,
      accountCode,
      subtotal,
      taxCode,
      taxAmount,
      totalAmount,
      currency,
      exchangeRate: effectiveRate,
      baseCurrencyTotal: baseTotalAmount,
      baseCurrencySubtotal: baseSubtotal,
      baseCurrencyTaxAmount: baseTaxAmount,
      paymentMethod,
      paidFromAccount,
      notes,
      isTaxDeductible,
      status: 'paid',
    });

    if (onExpenseCreated) onExpenseCreated(created.id);
    onClose();
  };

  const expenseAccounts = accounts.filter(a => a.type === 'Expense' || a.type === 'Cost of Sales' || a.type === 'Asset');
  const bankAccounts = accounts.filter(a => a.type === 'Asset' || a.type === 'Liability');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Record Business Expense / Bill</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Vendor / Payee *</label>
              <input
                type="text"
                placeholder="e.g. AWS, Lufthansa, Stripe"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Transaction Currency *</label>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium"
              >
                {supportedCurrencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} - {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Total Amount ({currency}) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={totalAmount || ''}
                onChange={(e) => setTotalAmount(parseFloat(e.target.value) || 0)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                required
              />
            </div>

            {/* Exchange Rate Calculator if foreign */}
            {currency !== company.currency && (
              <div className="sm:col-span-2 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    Exchange Rate ({currency} to {company.currency})
                  </span>
                  <button
                    type="button"
                    onClick={handleFetchAiFx}
                    disabled={isFetchingFx}
                    className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-white px-2 py-0.5 rounded border border-emerald-300"
                  >
                    <RefreshCw className={`w-3 h-3 ${isFetchingFx ? 'animate-spin text-emerald-600' : ''}`} />
                    <span>AI Rate Check</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-600">1 {currency} =</span>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1.0)}
                    className="w-24 p-1.5 rounded border border-emerald-300 font-mono font-bold bg-white text-xs"
                    required
                  />
                  <span className="font-mono text-slate-600">{company.currency}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono font-semibold text-emerald-900">
                    Base Ledger: {formatMoney(baseTotalAmount)}
                  </span>
                </div>

                {fxNote && (
                  <div className="text-[10px] text-emerald-800 flex items-center gap-1">
                    <Info className="w-3 h-3 shrink-0" />
                    <span>{fxNote}</span>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tax Code</label>
              <select
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value as TaxCode)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="GST">GST / VAT (10% included)</option>
                <option value="FRE">Exempt / Free (0%)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expense Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Hotel & Accommodation">Hotel & Accommodation</option>
                <option value="Driver & Guide Fees">Driver & Guide Fees</option>
                <option value="Vehicle Fuel & Fleet Maintenance">Vehicle Fuel & Fleet Maintenance</option>
                <option value="Attractions & Entrance Tickets">Attractions & Entrance Tickets</option>
                <option value="Flight & Train Tickets">Flight & Train Tickets</option>
                <option value="Tour Meals & Catering">Tour Meals & Catering</option>
                <option value="Tourism Marketing & Travel Expos">Tourism Marketing & Travel Expos</option>
                <option value="Travel & Meals">Travel & Meals</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Software & Subscriptions">Software & Subscriptions</option>
                <option value="Utilities & Phone">Utilities & Phone</option>
                <option value="Insurance">Insurance</option>
                <option value="Bank Fees">Bank Fees</option>
                <option value="Other Expenses">Other Expenses</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chart of Account</label>
              <select
                value={accountCode}
                onChange={(e) => setAccountCode(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
              >
                {expenseAccounts.map(a => (
                  <option key={a.code} value={a.code}>{a.code} {a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Corporate Credit Card">Corporate Credit Card</option>
                <option value="Direct Debit">Direct Debit</option>
                <option value="International Wire">International Wire (SWIFT)</option>
                <option value="Petty Cash">Petty Cash</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Paid From Account</label>
              <select
                value={paidFromAccount}
                onChange={(e) => setPaidFromAccount(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
              >
                {bankAccounts.map(a => (
                  <option key={a.code} value={a.code}>{a.code} {a.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">Notes / Business Purpose</label>
              <button
                type="button"
                onClick={toggleVoiceRecordingNote}
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  isRecordingNote 
                    ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse'
                    : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200'
                }`}
                title="Dictate / record voice memo into notes"
              >
                {isRecordingNote ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping" />
                    <MicOff className="w-3 h-3 text-rose-600" />
                    <span>Listening... (Click to Stop)</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3 h-3 text-cyan-600" />
                    <span>Live Voice Recording Note</span>
                  </>
                )}
              </button>
            </div>
            <input
              type="text"
              placeholder="e.g. Overseas client meeting hotel and flight in Frankfurt"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-200 bg-white"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center text-[11px]">
            <div>Subtotal: <span className="font-mono font-bold">{formatMoneyWithCurrency(subtotal, currency)}</span></div>
            <div>Tax ({taxCode}): <span className="font-mono font-bold">{formatMoneyWithCurrency(taxAmount, currency)}</span></div>
            <div>
              Total: <span className="font-mono font-bold text-slate-900">{formatMoneyWithCurrency(totalAmount, currency)}</span>
              {currency !== company.currency && (
                <span className="text-emerald-700 ml-1">({formatMoney(baseTotalAmount)})</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isTaxDeductible}
                onChange={(e) => setIsTaxDeductible(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Tax Deductible Business Expense</span>
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold shadow-xs"
              >
                Save Expense
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
