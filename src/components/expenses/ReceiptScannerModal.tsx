import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  Sparkles, 
  Receipt, 
  CheckCircle2, 
  Loader2, 
  AlertCircle, 
  DollarSign, 
  Calendar, 
  Building2, 
  Tag, 
  FileText,
  Globe,
  RefreshCw 
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { ExpenseCategory, TaxCode } from '../../types/accounting';

interface ReceiptScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpenseCreated?: (expenseId: string) => void;
}

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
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

  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [receiptText, setReceiptText] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Editable parsed values before confirming
  const [vendor, setVendor] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<ExpenseCategory>('Software & Subscriptions');
  const [accountCode, setAccountCode] = useState('6-1300');
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [taxCode, setTaxCode] = useState<TaxCode>('GST');
  const [paymentMethod, setPaymentMethod] = useState('Corporate Credit Card');
  const [notes, setNotes] = useState('');
  const [isTaxDeductible, setIsTaxDeductible] = useState(true);

  // Multi-Currency & FX
  const [currency, setCurrency] = useState<string>(company.currency);
  const [exchangeRate, setExchangeRate] = useState<number>(1.0);
  const [isFetchingFx, setIsFetchingFx] = useState(false);

  if (!isOpen) return null;

  // Preset sample receipts for instant testing
  const samplePresets = [
    {
      name: 'Lufthansa Frankfurt Airport Lounge (EUR €)',
      text: `LUFTHANSA BUSINESS LOUNGE - FRANKFURT AIRPORT (FRA)\nDATE: 2026-10-08\n1x Premium Day Lounge & Private Meeting Room - €140.00\nEU VAT 19%: €26.60\nTOTAL CHARGED: €166.60 EUR\nPaid via Corporate Visa ending 4402`,
      presetCurrency: 'EUR',
    },
    {
      name: 'London Heathrow Express (GBP £)',
      text: `HEATHROW AIRPORT EXPRESS LTD\nDATE: 2026-10-07\nFirst Class Paddington Station Return Express - £45.00\nVAT: £0.00 (Zero-Rated Passenger Transport)\nTOTAL PAID: £45.00 GBP\nCharged to Corporate Amex ending 1004`,
      presetCurrency: 'GBP',
    },
    {
      name: 'Officeworks Hardware & Supplies (AUD $)',
      text: `OFFICEWORKS STORE #124 SYDNEY\nDATE: 2026-10-09\n1x Logitech MX Master 3S Mouse - $129.00\n2x Premium A4 Copy Paper Carton - $34.00\nSubtotal: $163.00\nGST 10%: $16.30\nTOTAL: $179.30 AUD\nPaid via VISA CARD ending 4402`,
      presetCurrency: 'AUD',
    },
    {
      name: 'Figma Enterprise Design Seats (USD $)',
      text: `FIGMA INC - INVOICE #FIG-99201\nDate: 2026-10-05\n3x Figma Professional Editor Seats @ $45.00/mo - $135.00\nSales Tax / VAT (10%): $13.50\nTotal Paid: $148.50 USD\nCard: Corporate Amex 1004`,
      presetCurrency: 'USD',
    },
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target?.result as string;
      setReceiptImage(base64);
      triggerScan(base64, file.type, '');
    };
    reader.readAsDataURL(file);
  };

  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    const newRate = getExchangeRate(newCurrency, company.currency);
    setExchangeRate(newRate);
  };

  const handleFetchAiFx = async () => {
    setIsFetchingFx(true);
    try {
      const result = await fetchAiExchangeRate(currency, company.currency);
      if (result && result.rate) {
        setExchangeRate(result.rate);
      }
    } finally {
      setIsFetchingFx(false);
    }
  };

  const triggerScan = async (base64Img?: string, mimeType?: string, text?: string, hintCurrency?: string) => {
    setIsScanning(true);
    setScanError(null);
    setScanResult(null);

    try {
      const res = await fetch('/api/ai/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Img,
          mimeType: mimeType || 'image/jpeg',
          receiptText: text || receiptText,
        }),
      });

      if (!res.ok) throw new Error('AI receipt extraction failed');
      const data = await res.json();
      setScanResult(data);

      // Pre-fill fields
      setVendor(data.vendor || 'Merchant');
      if (data.date) setDate(data.date);
      if (data.totalAmount) setTotalAmount(data.totalAmount);
      if (data.taxAmount) setTaxAmount(data.taxAmount);
      if (data.paymentMethod) setPaymentMethod(data.paymentMethod);
      if (data.aiNotes) setNotes(data.aiNotes);

      // Currency detection
      let detectedCurr = hintCurrency || data.currency || company.currency;
      if (text) {
        if (text.includes('EUR') || text.includes('€')) detectedCurr = 'EUR';
        else if (text.includes('GBP') || text.includes('£')) detectedCurr = 'GBP';
        else if (text.includes('AUD')) detectedCurr = 'AUD';
        else if (text.includes('CAD')) detectedCurr = 'CAD';
      }
      setCurrency(detectedCurr);
      setExchangeRate(getExchangeRate(detectedCurr, company.currency));

      // Match category
      const matchedCat = (data.category as ExpenseCategory) || 'Software & Subscriptions';
      setCategory(matchedCat);

      // Find matching account code
      const foundAccount = accounts.find(a => a.type === 'Expense' && a.name.toLowerCase().includes(matchedCat.toLowerCase().split(' ')[0]));
      if (foundAccount) {
        setAccountCode(foundAccount.code);
      } else {
        setAccountCode('6-1300');
      }

    } catch (err: any) {
      setScanError(err.message || 'Error parsing receipt');
    } finally {
      setIsScanning(false);
    }
  };

  const effectiveRate = currency === company.currency ? 1.0 : (exchangeRate || 1.0);
  const baseTotalAmount = +(totalAmount * effectiveRate).toFixed(2);
  const baseTaxAmount = +(taxAmount * effectiveRate).toFixed(2);
  const subtotal = +(totalAmount - taxAmount).toFixed(2);
  const baseSubtotal = +(subtotal * effectiveRate).toFixed(2);

  const handleSaveToExpenses = () => {
    const created = addExpense({
      vendor: vendor || 'Vendor',
      date,
      referenceNumber: scanResult?.invoiceNumber || `REC-${Date.now().toString().slice(-5)}`,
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
      paidFromAccount: '1-1100',
      notes,
      isTaxDeductible,
      aiExtracted: true,
      aiConfidence: scanResult?.confidenceScore || 0.95,
      status: 'paid',
    });

    if (onExpenseCreated) onExpenseCreated(created.id);
    onClose();
  };

  const expenseAccounts = accounts.filter(a => a.type === 'Expense' || a.type === 'Cost of Sales' || a.type === 'Asset');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">AI Receipt Scanner & Auto-Bookkeeping</h2>
              <p className="text-xs text-slate-500">Gemini 3.8 Flash extracts vendor, line items, taxes & foreign currencies</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Step 1: Input method (Preset, Upload, or Raw Text) */}
          {!scanResult && (
            <div className="space-y-4">
              
              {/* Quick Preset Buttons */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Try with Instant Sample Receipts (Domestic & International):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {samplePresets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isScanning}
                      onClick={() => {
                        setReceiptText(preset.text);
                        triggerScan(undefined, undefined, preset.text, preset.presetCurrency);
                      }}
                      className="p-2.5 rounded-xl border border-slate-200 text-left hover:border-emerald-500 hover:bg-emerald-50/40 transition-all text-xs group"
                    >
                      <div className="font-semibold text-slate-900 group-hover:text-emerald-800 flex items-center justify-between">
                        <span>{preset.name}</span>
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500 opacity-60 group-hover:opacity-100" />
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {preset.text.split('\n')[0]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-emerald-500 transition-colors bg-slate-50/50">
                <input
                  type="file"
                  id="receipt-file-input"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="receipt-file-input" className="cursor-pointer block">
                  <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="text-xs font-semibold text-slate-800">
                    Upload receipt photo or PDF scan
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Supports PNG, JPG, WebP. Gemini parses text, currencies & math automatically.
                  </div>
                </label>
              </div>

              {/* Or paste text */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or Paste Receipt Text / Email Invoice:
                </label>
                <textarea
                  rows={3}
                  value={receiptText}
                  onChange={(e) => setReceiptText(e.target.value)}
                  placeholder="Paste receipt lines, items, or international merchant receipt..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => triggerScan(undefined, undefined, receiptText)}
                    disabled={isScanning || !receiptText.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run AI Extraction</span>
                  </button>
                </div>
              </div>

              {/* Scanning loading state */}
              {isScanning && (
                <div className="p-8 text-center bg-emerald-50/60 rounded-xl border border-emerald-200 animate-pulse">
                  <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-2" />
                  <div className="text-xs font-bold text-emerald-950">
                    Analyzing receipt with Gemini AI Bookkeeper...
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-1">
                    Extracting subtotal, tax codes, vendor details, and currency exchange rates.
                  </div>
                </div>
              )}

              {scanError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}

            </div>
          )}

          {/* Step 2: Review & Confirm Extracted Data */}
          {scanResult && (
            <div className="space-y-5 animate-in fade-in duration-150">
              
              {/* Confidence Badge */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">Receipt Analyzed Successfully</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-emerald-700 font-bold">
                    {((scanResult.confidenceScore || 0.95) * 100).toFixed(0)}% AI Confidence
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setScanResult(null)}
                  className="text-slate-500 hover:text-slate-800 text-[11px] underline"
                >
                  Scan Another
                </button>
              </div>

              {/* Extracted Fields Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor / Merchant</label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Receipt Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => handleCurrencyChange(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium"
                  >
                    {supportedCurrencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total Amount ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tax / GST Amount ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Software & Subscriptions">Software & Subscriptions</option>
                    <option value="Office Supplies">Office Supplies</option>
                    <option value="Travel & Meals">Travel & Meals</option>
                    <option value="Hardware & Equipment">Hardware & Equipment</option>
                    <option value="Advertising & Marketing">Advertising & Marketing</option>
                    <option value="Utilities & Phone">Utilities & Phone</option>
                    <option value="Professional Services">Professional Services</option>
                    <option value="Bank Fees">Bank Fees</option>
                    <option value="Rent & Lease">Rent & Lease</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Chart of Account Code</label>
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

              </div>

              {/* Foreign Currency FX Conversion Strip */}
              {currency !== company.currency && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                      Foreign Exchange Conversion (1 {currency} to {company.currency})
                    </span>
                    <button
                      type="button"
                      onClick={handleFetchAiFx}
                      disabled={isFetchingFx}
                      className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 bg-white px-2 py-0.5 rounded border border-emerald-300"
                    >
                      <RefreshCw className={`w-3 h-3 ${isFetchingFx ? 'animate-spin text-emerald-600' : ''}`} />
                      <span>Live Rate</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-600">Rate: 1 {currency} =</span>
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
                      Ledger Equivalent: {formatMoney(baseTotalAmount)}
                    </span>
                  </div>
                </div>
              )}

              {/* AI Bookkeeping Reasoning */}
              {notes && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="font-semibold text-slate-800 flex items-center gap-1.5 mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>AI Deductibility & Categorization Note:</span>
                  </div>
                  <div className="text-slate-600 text-[11px] leading-relaxed">
                    {notes}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isTaxDeductible}
                    onChange={(e) => setIsTaxDeductible(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>100% Tax Deductible Business Expense</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setScanResult(null)}
                    className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToExpenses}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                  >
                    Post to General Ledger
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
