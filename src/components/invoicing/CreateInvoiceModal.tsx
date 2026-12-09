import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Sparkles, 
  FileText, 
  Calendar, 
  DollarSign, 
  HelpCircle,
  Building,
  Loader2,
  Globe,
  RefreshCw,
  Info
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { InvoiceLineItem, TaxCode, InvoiceStatus } from '../../types/accounting';

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceCreated: (invoiceId: string) => void;
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  isOpen,
  onClose,
  onInvoiceCreated,
}) => {
  const { 
    contacts, 
    accounts, 
    company, 
    addInvoice, 
    formatMoney, 
    formatMoneyWithCurrency,
    supportedCurrencies,
    getExchangeRate,
    fetchAiExchangeRate 
  } = useAccounting();

  // Form states
  const [selectedContactId, setSelectedContactId] = useState(contacts[0]?.id || '');
  const [customClientName, setCustomClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState(`HTT-INV-${Math.floor(1005 + Math.random() * 900)}`);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [paymentTerms, setPaymentTerms] = useState('Net 14 days');
  const [notes, setNotes] = useState('Thank you for choosing Hansana Tours and Travels Pvt Ltd. Have a safe and wonderful tour in Sri Lanka!');
  const [status, setStatus] = useState<InvoiceStatus>('sent');

  // Currency & Exchange Rate State
  const [currency, setCurrency] = useState<string>(contacts[0]?.preferredCurrency || company.currency);
  const [exchangeRate, setExchangeRate] = useState<number>(() => {
    const initCurr = contacts[0]?.preferredCurrency || company.currency;
    return getExchangeRate(initCurr, company.currency);
  });
  const [isFetchingFx, setIsFetchingFx] = useState(false);
  const [fxMarketNote, setFxMarketNote] = useState<string | null>(null);

  // AI Prompt Drafter state
  const [showAiDrafter, setShowAiDrafter] = useState(false);
  const [aiScopePrompt, setAiScopePrompt] = useState('');
  const [isGeneratingAiLines, setIsGeneratingAiLines] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Line items state
  const revenueAccounts = accounts.filter(a => a.type === 'Income');

  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([
    {
      id: 'li-1',
      description: '7-Day Cultural Heritage & Hill Country Tour Package (Private Chauffeur, 4-Star Hotels HB)',
      accountCode: '4-1000',
      quantity: 1,
      unitPrice: 1450.00,
      taxCode: 'GST',
      amount: 1450.00,
    },
  ]);

  if (!isOpen) return null;

  // Handle client selection
  const handleContactChange = (contactId: string) => {
    setSelectedContactId(contactId);
    if (contactId === 'new') {
      setCustomClientName('');
      setClientEmail('');
      setClientAddress('');
    } else {
      const contact = contacts.find(c => c.id === contactId);
      if (contact) {
        setCustomClientName(contact.name);
        setClientEmail(contact.email);
        setClientAddress(contact.address || '');
        if (contact.preferredCurrency && contact.preferredCurrency !== currency) {
          handleCurrencyChange(contact.preferredCurrency);
        }
      }
    }
  };

  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    const newRate = getExchangeRate(newCurrency, company.currency);
    setExchangeRate(newRate);
    setFxMarketNote(null);
  };

  const handleFetchAiFx = async () => {
    setIsFetchingFx(true);
    setFxMarketNote(null);
    try {
      const result = await fetchAiExchangeRate(currency, company.currency);
      if (result && result.rate) {
        setExchangeRate(result.rate);
        setFxMarketNote(result.marketContext || result.formattedRate);
      }
    } finally {
      setIsFetchingFx(false);
    }
  };

  // Line item manipulation
  const updateLineItem = (id: string, updates: Partial<InvoiceLineItem>) => {
    setLineItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, ...updates };
      const qty = updated.quantity || 0;
      const price = updated.unitPrice || 0;
      const discount = updated.discountPercent || 0;
      const amount = +(qty * price * (1 - discount / 100)).toFixed(2);
      return { ...updated, amount };
    }));
  };

  const addEmptyLine = () => {
    const newLine: InvoiceLineItem = {
      id: `li-${Date.now().toString().slice(-5)}`,
      description: '',
      accountCode: '4-2000',
      quantity: 1,
      unitPrice: 0,
      taxCode: 'GST',
      amount: 0,
    };
    setLineItems(prev => [...prev, newLine]);
  };

  const removeLine = (id: string) => {
    if (lineItems.length === 1) return;
    setLineItems(prev => prev.filter(i => i.id !== id));
  };

  // Calculations in transaction currency
  const subtotal = +lineItems.reduce((sum, item) => sum + (item.amount || 0), 0).toFixed(2);
  const taxAmount = +lineItems.reduce((sum, item) => {
    const rate = item.taxCode === 'GST' || item.taxCode === 'VAT' ? company.standardTaxRate : 0;
    return sum + (item.amount * rate);
  }, 0).toFixed(2);
  const total = +(subtotal + taxAmount).toFixed(2);

  // Converted base reporting currency totals
  const effectiveRate = currency === company.currency ? 1.0 : (exchangeRate || 1.0);
  const baseSubtotal = +(subtotal * effectiveRate).toFixed(2);
  const baseTaxAmount = +(taxAmount * effectiveRate).toFixed(2);
  const baseTotal = +(total * effectiveRate).toFixed(2);

  // AI Line Generator
  const handleGenerateAiLines = async () => {
    if (!aiScopePrompt.trim()) return;
    setIsGeneratingAiLines(true);
    setAiError(null);

    try {
      const selectedContact = contacts.find(c => c.id === selectedContactId);
      const res = await fetch('/api/ai/draft-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiScopePrompt,
          clientName: selectedContact?.name || customClientName,
          currency,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate lines with AI');

      const data = await res.json();
      if (data.lineItems && data.lineItems.length > 0) {
        const formattedLines: InvoiceLineItem[] = data.lineItems.map((item: any, idx: number) => ({
          id: `li-ai-${idx}-${Date.now().toString().slice(-4)}`,
          description: item.description,
          accountCode: '4-2000',
          quantity: item.quantity || 1,
          unitPrice: item.unitPrice || 100,
          taxCode: item.taxRate > 0 ? 'GST' : 'FRE',
          amount: +(item.quantity * item.unitPrice).toFixed(2),
        }));

        setLineItems(formattedLines);
        if (data.notes) setNotes(data.notes);
        setShowAiDrafter(false);
      }
    } catch (err: any) {
      setAiError(err.message || 'Error generating AI invoice lines');
    } finally {
      setIsGeneratingAiLines(false);
    }
  };

  // Submit invoice
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedContact = contacts.find(c => c.id === selectedContactId);
    const finalClientName = selectedContact ? selectedContact.name : (customClientName || 'New Client');

    const created = addInvoice({
      invoiceNumber,
      clientId: selectedContactId === 'new' ? `cnt-${Date.now()}` : selectedContactId,
      clientName: finalClientName,
      clientEmail: clientEmail || `${finalClientName.toLowerCase().replace(/\s+/g, '')}@example.com`,
      clientAddress,
      issueDate,
      dueDate,
      status,
      lineItems,
      subtotal,
      taxAmount,
      total,
      notes,
      paymentTerms,
      currency,
      exchangeRate: effectiveRate,
      baseCurrencyTotal: baseTotal,
      baseCurrencySubtotal: baseSubtotal,
      baseCurrencyTaxAmount: baseTaxAmount,
    });

    onInvoiceCreated(created.id);
    onClose();
  };

  const handleSaveDraft = () => {
    const selectedContact = contacts.find(c => c.id === selectedContactId);
    const finalClientName = selectedContact ? selectedContact.name : (customClientName || 'New Client');

    const created = addInvoice({
      invoiceNumber,
      clientId: selectedContactId === 'new' ? `cnt-${Date.now()}` : selectedContactId,
      clientName: finalClientName,
      clientEmail: clientEmail || `${finalClientName.toLowerCase().replace(/\s+/g, '')}@example.com`,
      clientAddress,
      issueDate,
      dueDate,
      status: 'draft',
      lineItems,
      subtotal,
      taxAmount,
      total,
      notes,
      paymentTerms,
      currency,
      exchangeRate: effectiveRate,
      baseCurrencyTotal: baseTotal,
      baseCurrencySubtotal: baseSubtotal,
      baseCurrencyTaxAmount: baseTaxAmount,
    });

    onInvoiceCreated(created.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              <span>Create Customer Invoice</span>
            </h2>
            <p className="text-xs text-slate-500">Record sales, assign accounting codes, and calculate multi-currency exchange rates</p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          {/* AI Invoice Scope Drafter Ribbon */}
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 rounded-xl p-4 border border-emerald-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-950">AI Smart Line Item Drafter</h4>
                  <p className="text-[11px] text-emerald-800">Describe the job or paste scope of work, and AI will populate itemized hours, rates and taxes</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAiDrafter(!showAiDrafter)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs"
              >
                {showAiDrafter ? 'Hide Drafter' : 'Open AI Drafter'}
              </button>
            </div>

            {showAiDrafter && (
              <div className="mt-3 pt-3 border-t border-emerald-200/60 space-y-2">
                <textarea
                  rows={2}
                  value={aiScopePrompt}
                  onChange={(e) => setAiScopePrompt(e.target.value)}
                  placeholder="e.g. 2 weeks full-stack development, 12 hours UX wireframing, and annual server setup for client."
                  className="w-full text-xs p-2.5 rounded-lg border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateAiLines}
                    disabled={isGeneratingAiLines || !aiScopePrompt.trim()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                  >
                    {isGeneratingAiLines ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Generating line items...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Generate Items</span>
                      </>
                    )}
                  </button>
                </div>
                {aiError && <div className="text-[11px] text-rose-600 font-medium">{aiError}</div>}
              </div>
            )}
          </div>

          {/* Top Metadata Fields */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            {/* Customer */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer / Client *
              </label>
              <select
                value={selectedContactId}
                onChange={(e) => handleContactChange(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                {contacts.filter(c => c.type === 'Customer' || c.type === 'Both').map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.preferredCurrency ? `(${c.preferredCurrency})` : ''}
                  </option>
                ))}
                <option value="new">+ Add One-Off Customer</option>
              </select>

              {selectedContactId === 'new' && (
                <div className="mt-2 space-y-1.5">
                  <input
                    type="text"
                    placeholder="Company or Client Name"
                    value={customClientName}
                    onChange={(e) => setCustomClientName(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-200"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Billing Email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-200"
                  />
                </div>
              )}
            </div>

            {/* Invoice Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Invoice Number *
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 font-mono bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Transaction Currency Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                <span>Invoice Currency *</span>
                {currency !== company.currency && (
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    FX Active
                  </span>
                )}
              </label>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                {supportedCurrencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} - {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>

            {/* Issue Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white font-mono"
                required
              />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white font-mono"
                required
              />
            </div>

            {/* Payment Terms */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Terms
              </label>
              <select
                value={paymentTerms}
                onChange={(e) => {
                  setPaymentTerms(e.target.value);
                  const days = e.target.value === 'Net 7 days' ? 7 : e.target.value === 'Net 30 days' ? 30 : 14;
                  const d = new Date(issueDate);
                  d.setDate(d.getDate() + days);
                  setDueDate(d.toISOString().split('T')[0]);
                }}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Net 7 days">Net 7 days</option>
                <option value="Net 14 days">Net 14 days</option>
                <option value="Net 30 days">Net 30 days</option>
                <option value="Due on Receipt">Due on Receipt</option>
              </select>
            </div>

            {/* Initial Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="sent">Sent (Awaiting Payment)</option>
                <option value="draft">Draft</option>
                <option value="paid">Mark as Paid Immediately</option>
              </select>
            </div>

          </div>

          {/* Foreign Exchange Rate Calculator Strip (Displayed if currency differs from company base currency) */}
          {currency !== company.currency && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-xs space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-700" />
                  <span className="font-bold text-emerald-950">
                    International Transaction · Foreign Exchange Rate
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleFetchAiFx}
                  disabled={isFetchingFx}
                  className="self-start sm:self-auto flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-800 rounded-lg border border-emerald-300 font-semibold text-[11px] transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isFetchingFx ? 'animate-spin text-emerald-600' : ''}`} />
                  <span>Fetch AI Live Rate</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 font-medium">1 {currency} =</span>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1.0)}
                    className="w-28 p-1.5 rounded-lg border border-emerald-300 font-mono font-bold text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    required
                  />
                  <span className="text-slate-600 font-medium">{company.currency} (Base)</span>
                </div>

                <div className="sm:col-span-2 text-[11px] text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200 font-mono">
                  General Ledger Conversion: {formatMoneyWithCurrency(total || 1, currency)} = <strong className="text-slate-900">{formatMoney(baseTotal)}</strong>
                </div>
              </div>

              {fxMarketNote && (
                <div className="text-[11px] text-emerald-800 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>{fxMarketNote}</span>
                </div>
              )}
            </div>
          )}

          {/* Line Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Itemized Line Items ({currency})
              </span>
              <button
                type="button"
                onClick={addEmptyLine}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Line Item</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase bg-slate-50/50">
                    <th className="py-2 px-3 w-5/12">Description</th>
                    <th className="py-2 px-3 w-3/12">Account</th>
                    <th className="py-2 px-3 w-1/12 text-right">Qty</th>
                    <th className="py-2 px-3 w-2/12 text-right">Unit Price ({currency})</th>
                    <th className="py-2 px-3 w-1/12">Tax</th>
                    <th className="py-2 px-3 w-2/12 text-right">Amount ({currency})</th>
                    <th className="py-2 px-2 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {lineItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                          placeholder="Service or product description"
                          className="w-full p-1.5 rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          required
                        />
                      </td>

                      <td className="py-2 px-3">
                        <select
                          value={item.accountCode}
                          onChange={(e) => updateLineItem(item.id, { accountCode: e.target.value })}
                          className="w-full p-1.5 rounded border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          {revenueAccounts.map(a => (
                            <option key={a.code} value={a.code}>{a.code} {a.name}</option>
                          ))}
                        </select>
                      </td>

                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(item.id, { quantity: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1.5 rounded border border-slate-200 text-right font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          required
                        />
                      </td>

                      <td className="py-2 px-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => updateLineItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                          className="w-full p-1.5 rounded border border-slate-200 text-right font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          required
                        />
                      </td>

                      <td className="py-2 px-3">
                        <select
                          value={item.taxCode}
                          onChange={(e) => updateLineItem(item.id, { taxCode: e.target.value as TaxCode })}
                          className="w-full p-1.5 rounded border border-slate-200 text-xs"
                        >
                          <option value="GST">GST / VAT (10%)</option>
                          <option value="FRE">Exempt (0%)</option>
                        </select>
                      </td>

                      <td className="py-2 px-3 text-right font-semibold font-mono text-slate-900">
                        {formatMoneyWithCurrency(item.amount, currency)}
                      </td>

                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeLine(item.id)}
                          disabled={lineItems.length <= 1}
                          className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Subtotal & Tax Summary Footer */}
            <div className="bg-slate-50/80 p-4 border-t border-slate-200 flex flex-col items-end space-y-1.5 text-xs">
              <div className="flex justify-between w-72 text-slate-600">
                <span>Subtotal ({currency})</span>
                <span className="font-semibold font-mono">{formatMoneyWithCurrency(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between w-72 text-slate-600">
                <span>Tax / GST ({currency})</span>
                <span className="font-semibold font-mono">{formatMoneyWithCurrency(taxAmount, currency)}</span>
              </div>
              <div className="flex justify-between w-72 pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                <span>Invoice Total ({currency})</span>
                <span className="font-mono text-emerald-700">{formatMoneyWithCurrency(total, currency)}</span>
              </div>

              {currency !== company.currency && (
                <div className="flex justify-between w-72 pt-1 border-t border-dashed border-emerald-300 text-xs font-semibold text-emerald-800">
                  <span>Ledger Base Equivalent</span>
                  <span className="font-mono">{formatMoney(baseTotal)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Customer Memo & Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer Remittance Advice & Payment Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-4 py-2.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors"
              >
                Save as Draft
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-sm transition-colors"
              >
                Issue & Save Invoice
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
