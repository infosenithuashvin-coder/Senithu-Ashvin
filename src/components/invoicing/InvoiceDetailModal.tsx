import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Building2, 
  Mail, 
  Trash2,
  Calendar,
  CreditCard,
  Globe,
  Download
} from 'lucide-react';
import { Invoice } from '../../types/accounting';
import { useAccounting } from '../../context/AccountingContext';
import { exportInvoicePdf, printHtmlDocument } from '../../utils/printPdfUtils';

interface InvoiceDetailModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  invoice,
  onClose,
}) => {
  const { 
    company, 
    formatMoney, 
    formatMoneyWithCurrency, 
    recordInvoicePayment, 
    updateInvoice,
    deleteInvoice, 
    accounts 
  } = useAccounting();

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(invoice ? invoice.total - invoice.amountPaid : 0);
  const [paymentMethod, setPaymentMethod] = useState('Direct Bank Deposit');
  const [paymentReference, setPaymentReference] = useState('');
  const [bankAccountCode, setBankAccountCode] = useState('1-1100');

  if (!invoice) return null;

  const invCurrency = invoice.currency || company.currency;
  const isForeign = invCurrency !== company.currency;
  const invRate = invoice.exchangeRate || 1.0;

  const remainingBalance = Math.max(0, invoice.total - invoice.amountPaid);
  const isPaid = invoice.status === 'paid' || remainingBalance <= 0.01;

  const baseRemaining = +(remainingBalance * invRate).toFixed(2);
  const baseTotal = invoice.baseCurrencyTotal || +(invoice.total * invRate).toFixed(2);

  const handlePrint = () => {
    const printHtml = `
      <table class="header-table">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address}</div>
            <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber} · Tel: ${company.phone}</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">INVOICE</div>
            <div class="doc-meta"><b>#${invoice.invoiceNumber}</b></div>
            <div class="doc-meta">Status: <span class="highlight-badge">${invoice.status.toUpperCase()}</span></div>
          </td>
        </tr>
      </table>

      <div class="meta-box">
        <table style="width: 100%;">
          <tr>
            <td style="width: 50%; vertical-align: top;">
              <div style="font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase;">Billed To:</div>
              <div style="font-size: 13px; font-weight: bold; color: #0f172a; margin-top: 2px;">${invoice.clientName}</div>
              <div style="font-size: 11px; color: #475569;">${invoice.clientEmail}</div>
              ${invoice.clientAddress ? `<div style="font-size: 11px; color: #475569;">${invoice.clientAddress}</div>` : ''}
            </td>
            <td style="width: 50%; vertical-align: top; text-align: right;">
              <div style="font-size: 11px; color: #475569;"><b>Issue Date:</b> ${invoice.issueDate}</div>
              <div style="font-size: 11px; color: #475569; margin-top: 2px;"><b>Due Date:</b> ${invoice.dueDate}</div>
              <div style="font-size: 11px; color: #475569; margin-top: 2px;"><b>Currency:</b> ${invoice.currency || company.currency}</div>
              ${invoice.tourPackageName ? `<div style="font-size: 11px; color: #059669; font-weight: bold; margin-top: 2px;">Package: ${invoice.tourPackageName}</div>` : ''}
            </td>
          </tr>
        </table>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Account Code</th>
            <th style="text-align: center;">Qty</th>
            <th style="text-align: right;">Unit Price</th>
            <th style="text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${invoice.lineItems.map(item => `
            <tr>
              <td><b>${item.description}</b></td>
              <td><code>${item.accountCode}</code></td>
              <td style="text-align: center;">${item.quantity}</td>
              <td style="text-align: right;">$${item.unitPrice.toFixed(2)}</td>
              <td style="text-align: right;"><b>$${item.amount.toFixed(2)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <table class="totals-area">
        <tr>
          <td>Subtotal:</td>
          <td style="text-align: right;">$${invoice.subtotal.toFixed(2)}</td>
        </tr>
        <tr>
          <td>Tax (${company.taxName}):</td>
          <td style="text-align: right;">$${invoice.taxAmount.toFixed(2)}</td>
        </tr>
        <tr class="grand-total-row">
          <td>Total:</td>
          <td style="text-align: right;">$${invoice.total.toFixed(2)} ${invoice.currency || company.currency}</td>
        </tr>
        <tr>
          <td>Amount Paid:</td>
          <td style="text-align: right;">$${invoice.amountPaid.toFixed(2)}</td>
        </tr>
        <tr style="font-weight: bold; color: ${remainingBalance > 0.01 ? '#b45309' : '#059669'};">
          <td>Balance Due:</td>
          <td style="text-align: right;">$${remainingBalance.toFixed(2)}</td>
        </tr>
      </table>

      <div class="footer-note">
        <b>Payment Instructions:</b> Commercial Bank of Ceylon / Standard Chartered | Account: 1000-8472-9201-SLR | Reference: ${invoice.invoiceNumber}<br/>
        Hansana Tours and Travels Pvt Ltd · Authorized Tourism & Inbound Tour Operator
      </div>
    `;

    printHtmlDocument(`Invoice #${invoice.invoiceNumber}`, printHtml);
  };

  const handleDownloadInvoice = () => {
    exportInvoicePdf(invoice, company);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) return;

    recordInvoicePayment(invoice.id, {
      date: new Date().toISOString().split('T')[0],
      amount: parseFloat(paymentAmount.toString()),
      currency: invCurrency,
      exchangeRate: invRate,
      baseCurrencyAmount: +(parseFloat(paymentAmount.toString()) * invRate).toFixed(2),
      paymentMethod,
      reference: paymentReference || `REF-${Date.now().toString().slice(-4)}`,
      bankAccountCode,
    });

    setShowPaymentForm(false);
  };

  const bankAccounts = accounts.filter(a => a.type === 'Asset' && (a.subType === 'Bank' || a.subType === 'Cash'));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Controls (hidden during print) */}
        <div className="no-print bg-slate-50 border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-md ${
              invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
              invoice.status === 'overdue' ? 'bg-rose-100 text-rose-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {invoice.status}
            </span>
            <span className="text-xs text-slate-500 font-mono">#{invoice.invoiceNumber}</span>
            {isForeign && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1 font-mono">
                <Globe className="w-3 h-3" />
                {invCurrency} (1 = {invRate} {company.currency})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {invoice.status === 'draft' && (
              <button
                onClick={() => {
                  updateInvoice(invoice.id, { status: 'sent' });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors"
                title="Convert draft into an official issued invoice"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Issue & Send</span>
              </button>
            )}

            {!isPaid && invoice.status !== 'draft' && (
              <button
                onClick={() => {
                  setPaymentAmount(remainingBalance);
                  setShowPaymentForm(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>Record Payment</span>
              </button>
            )}

            <button
              onClick={handleDownloadInvoice}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors"
              title="Download official PDF invoice document"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium transition-colors"
              title="Print invoice or save via browser print dialog"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Invoice</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Payment Recording Drawer */}
        {showPaymentForm && (
          <div className="no-print bg-emerald-50 border-b border-emerald-200 p-5 animate-in slide-in-from-top-2 duration-150">
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  <span>Receive Customer Payment ({invCurrency})</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Payment Amount ({invCurrency})</label>
                  <input
                    type="number"
                    step="0.01"
                    max={remainingBalance}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-200 font-mono bg-white"
                    required
                  />
                  {isForeign && (
                    <div className="text-[10px] text-slate-500 mt-1 font-mono">
                      ≈ {formatMoney(paymentAmount * invRate)} base equivalent
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Direct Bank Deposit">Direct Bank Deposit / EFT</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="International Wire">International Wire (SWIFT)</option>
                    <option value="Stripe Online">Stripe Online</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Deposit Into Account</label>
                  <select
                    value={bankAccountCode}
                    onChange={(e) => setBankAccountCode(e.target.value)}
                    className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {bankAccounts.map(b => (
                      <option key={b.code} value={b.code}>{b.code} {b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-xs"
                >
                  Confirm & Post Payment
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Printable Official Invoice Document */}
        <div className="p-8 sm:p-12 print-page space-y-8 bg-white text-slate-900">
          
          {/* Invoice Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center font-mono">
                  LP
                </div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{company.name}</h1>
              </div>
              <p className="text-xs text-slate-500 font-mono">{company.taxNumber}</p>
              <p className="text-xs text-slate-500 mt-1">{company.address}</p>
              <p className="text-xs text-slate-500">{company.email} · {company.phone}</p>
            </div>

            <div className="sm:text-right">
              <div className="text-3xl font-extrabold tracking-tight text-slate-950 uppercase">
                TAX INVOICE
              </div>
              <div className="text-sm font-bold text-slate-700 font-mono mt-1">
                #{invoice.invoiceNumber}
              </div>
              <div className="mt-3 space-y-0.5 text-xs text-slate-600">
                <div><span className="text-slate-400">Issue Date:</span> {invoice.issueDate}</div>
                <div><span className="text-slate-400">Due Date:</span> <span className="font-semibold">{invoice.dueDate}</span></div>
                <div><span className="text-slate-400">Currency:</span> <span className="font-bold">{invCurrency}</span></div>
                <div><span className="text-slate-400">Terms:</span> {invoice.paymentTerms || 'Net 14 days'}</div>
              </div>
            </div>
          </div>

          {/* Billed To Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Billed To:
              </div>
              <div className="font-bold text-slate-900 text-sm">{invoice.clientName}</div>
              {invoice.clientAddress && (
                <div className="text-slate-600 mt-0.5 whitespace-pre-line">{invoice.clientAddress}</div>
              )}
              <div className="text-slate-500 mt-1">{invoice.clientEmail}</div>
            </div>

            <div className="sm:text-right">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Amount Outstanding:
              </div>
              <div className={`text-2xl font-extrabold font-mono-numbers ${remainingBalance > 0 ? 'text-slate-900' : 'text-emerald-700'}`}>
                {formatMoneyWithCurrency(remainingBalance, invCurrency)}
              </div>
              {isForeign && (
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  ≈ {formatMoney(baseRemaining)} ({company.currency} Base)
                </div>
              )}
              {isPaid && (
                <div className="text-emerald-700 font-bold text-xs mt-1 flex items-center justify-end gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> PAID IN FULL
                </div>
              )}
            </div>
          </div>

          {/* Multi-Currency Notice Banner if foreign */}
          {isForeign && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-700">
                <Globe className="w-4 h-4 text-emerald-600" />
                <span>
                  Foreign Currency Transaction: Billed in <strong>{invCurrency}</strong> at fixed rate of <strong>1 {invCurrency} = {invRate} {company.currency}</strong>
                </span>
              </div>
              <div className="font-mono font-bold text-slate-900">
                Ledger Equivalent: {formatMoney(baseTotal)}
              </div>
            </div>
          )}

          {/* Line Items Table */}
          <div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-slate-900 text-[11px] font-bold text-slate-700 uppercase">
                  <th className="py-2.5 px-2">Description</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right">Unit Price ({invCurrency})</th>
                  <th className="py-2.5 px-2 text-center">Tax</th>
                  <th className="py-2.5 px-2 text-right">Amount ({invCurrency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.lineItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-2">
                      <div className="font-semibold text-slate-900">{item.description}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Account: {item.accountCode}</div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono">{item.quantity}</td>
                    <td className="py-3 px-2 text-right font-mono">{formatMoneyWithCurrency(item.unitPrice, invCurrency)}</td>
                    <td className="py-3 px-2 text-center font-mono text-[11px] text-slate-500">{item.taxCode}</td>
                    <td className="py-3 px-2 text-right font-bold font-mono text-slate-900">{formatMoneyWithCurrency(item.amount, invCurrency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Totals */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pt-4 border-t border-slate-200">
            <div className="text-xs text-slate-500 space-y-2 max-w-sm">
              <div className="font-bold text-slate-700">Remittance & Payment Advice:</div>
              <p className="leading-relaxed">{invoice.notes || 'Direct deposit preferred. Quote invoice number on payment description.'}</p>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] font-mono">
                <div>Bank: Acuity International Commercial Bank</div>
                <div>SWIFT / BIC: ACUIUS33XXX</div>
                <div>Account: 481-992-104 ({invCurrency})</div>
                <div>Reference: {invoice.invoiceNumber}</div>
              </div>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({invCurrency})</span>
                <span className="font-semibold font-mono">{formatMoneyWithCurrency(invoice.subtotal, invCurrency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax / GST (10%)</span>
                <span className="font-semibold font-mono">{formatMoneyWithCurrency(invoice.taxAmount, invCurrency)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t-2 border-slate-900 text-sm font-extrabold text-slate-900">
                <span>Total Due ({invCurrency})</span>
                <span className="font-mono">{formatMoneyWithCurrency(invoice.total, invCurrency)}</span>
              </div>

              {isForeign && (
                <div className="flex justify-between pt-1 border-t border-dashed border-emerald-300 text-xs font-semibold text-emerald-800">
                  <span>General Ledger ({company.currency})</span>
                  <span className="font-mono">{formatMoney(baseTotal)}</span>
                </div>
              )}

              {invoice.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-emerald-700 pt-1">
                    <span>Less Amount Paid</span>
                    <span className="font-mono font-semibold">-{formatMoneyWithCurrency(invoice.amountPaid, invCurrency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-bold pt-1 border-t border-slate-200">
                    <span>Balance Outstanding</span>
                    <span className="font-mono">{formatMoneyWithCurrency(remainingBalance, invCurrency)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Payment History if any */}
          {invoice.payments && invoice.payments.length > 0 && (
            <div className="no-print pt-4 border-t border-slate-100 text-xs">
              <h5 className="font-bold text-slate-800 mb-2">Payment Records:</h5>
              <div className="space-y-1.5">
                {invoice.payments.map((p) => (
                  <div key={p.id} className="flex justify-between p-2 rounded bg-slate-50 border border-slate-100 font-mono text-[11px]">
                    <span>{p.date} · {p.paymentMethod} {p.reference && `(${p.reference})`}</span>
                    <span className="font-bold text-emerald-700">+{formatMoneyWithCurrency(p.amount, p.currency || invCurrency)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
