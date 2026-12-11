import React, { useState, useMemo } from 'react';
import { 
  AlertCircle, 
  Mail, 
  Clock, 
  Check, 
  Copy, 
  Send, 
  X, 
  ExternalLink, 
  FileText,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { Invoice } from '../../types/accounting';

interface EmailTemplateModalProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
}

const EmailTemplateModal: React.FC<EmailTemplateModalProps> = ({
  invoice,
  isOpen,
  onClose,
}) => {
  const { company, formatMoney } = useAccounting();
  const [copied, setCopied] = useState(false);
  const [templateType, setTemplateType] = useState<'polite' | 'firm' | 'final'>('polite');

  if (!isOpen || !invoice) return null;

  const remainingBalance = invoice.total - (invoice.amountPaid || 0);
  const dueDate = invoice.dueDate;
  const invoiceNum = invoice.invoiceNumber;
  const clientName = invoice.clientName;
  const companyName = company.name;

  // Templates
  const templates = {
    polite: {
      subject: `Friendly Reminder: Outstanding Invoice ${invoiceNum} from ${companyName}`,
      body: `Dear ${clientName},\n\nI hope this email finds you well.\n\nThis is a friendly reminder that invoice ${invoiceNum} for ${formatMoney(remainingBalance)}, originally due on ${dueDate}, is currently pending settlement.\n\nWe would greatly appreciate it if you could process this payment at your earliest convenience. If you have already sent your payment, please kindly disregard this notice.\n\nThank you for your partnership!\n\nBest regards,\n${companyName} Accounts Team`,
    },
    firm: {
      subject: `Payment Overdue Notice: Invoice ${invoiceNum} (${companyName})`,
      body: `Dear ${clientName},\n\nWe are writing to follow up regarding invoice ${invoiceNum} for ${formatMoney(remainingBalance)}, which was due on ${dueDate}.\n\nAs this invoice is now past its due date, please arrange for payment transfer as soon as possible to avoid any disruption in account standing.\n\nPlease reply with your payment remittance advice once completed.\n\nSincerely,\n${companyName} Billing Department`,
    },
    final: {
      subject: `URGENT: Past Due Invoice ${invoiceNum} Immediate Settlement Required`,
      body: `Dear ${clientName},\n\nOur records indicate that invoice ${invoiceNum} for ${formatMoney(remainingBalance)} remains outstanding past its due date of ${dueDate}.\n\nImmediate attention is required to settle this balance. Please process the transfer today or contact us immediately if there are any discrepancies.\n\nUrgent attention appreciated,\n${companyName} Credit Control`,
    },
  };

  const currentTemplate = templates[templateType];

  const handleCopy = async () => {
    const fullText = `To: ${invoice.clientEmail}\nSubject: ${currentTemplate.subject}\n\n${currentTemplate.body}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullText);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleOpenMailto = () => {
    const mailtoLink = `mailto:${encodeURIComponent(invoice.clientEmail)}?subject=${encodeURIComponent(currentTemplate.subject)}&body=${encodeURIComponent(currentTemplate.body)}`;
    window.location.href = mailtoLink;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="ios-modal bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm">One-Click Client Email Reminder</h3>
              <p className="text-[11px] text-slate-400">Invoice {invoiceNum} · {clientName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-slate-900 dark:text-slate-100">
          
          {/* Tone Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
              Select Reminder Tone
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['polite', 'firm', 'final'] as const).map(tone => (
                <button
                  key={tone}
                  onClick={() => setTemplateType(tone)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-all ${
                    templateType === tone
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tone === 'polite' ? 'Friendly Reminder' : tone === 'firm' ? 'Firm Follow-up' : 'Final Notice'}
                </button>
              ))}
            </div>
          </div>

          {/* Email Preview Box */}
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-900 dark:text-slate-100">To:</span>
              <span className="font-mono">{invoice.clientEmail}</span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="font-semibold text-slate-900 dark:text-slate-100">Subject:</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{currentTemplate.subject}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Message Body</span>
              <textarea
                readOnly
                value={currentTemplate.body}
                rows={9}
                className="w-full text-xs font-mono bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-hidden resize-none"
              />
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-600 transition-colors shadow-2xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Full Email'}</span>
          </button>

          <button
            onClick={handleOpenMailto}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Open in Email App</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export const PendingFollowUpWidget: React.FC = () => {
  const { invoices, formatMoney } = useAccounting();
  const [selectedInvoiceForEmail, setSelectedInvoiceForEmail] = useState<Invoice | null>(null);

  const today = new Date().toISOString().split('T')[0];

  // Overdue Invoices
  const overdueInvoices = useMemo(() => {
    return invoices.filter(inv => {
      if (inv.status === 'paid' || inv.status === 'void') return false;
      return inv.dueDate < today || inv.status === 'overdue';
    });
  }, [invoices, today]);

  const totalOverdueAmount = overdueInvoices.reduce((sum, inv) => {
    const remaining = inv.total - (inv.amountPaid || 0);
    const rate = inv.exchangeRate || 1.0;
    return sum + (remaining * rate);
  }, 0);

  if (overdueInvoices.length === 0) {
    return null; // Don't show banner if no past due invoices
  }

  return (
    <>
      <div className="ios-card bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200/60 dark:border-rose-900/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold shadow-xs">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                <span>Pending Follow-up & Overdue Invoices</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-200 text-xs font-extrabold">
                  {overdueInvoices.length}
                </span>
              </h3>
              <p className="text-xs text-rose-700 dark:text-rose-400">
                Total past-due balance: <strong className="font-mono font-bold">{formatMoney(totalOverdueAmount)}</strong>. Send automated reminders with one click.
              </p>
            </div>
          </div>
        </div>

        {/* List of Overdue Invoices */}
        <div className="space-y-2.5">
          {overdueInvoices.map(inv => {
            const remaining = inv.total - (inv.amountPaid || 0);
            return (
              <div 
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span>{inv.invoiceNumber}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-700 dark:text-slate-300">{inv.clientName}</span>
                    </div>
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium mt-0.5 flex items-center gap-2">
                      <Clock className="w-3 h-3" />
                      <span>Due Date: {inv.dueDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-left sm:text-right">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono-numbers">
                      {formatMoney(remaining)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {inv.clientEmail}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedInvoiceForEmail(inv)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send Reminder</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <EmailTemplateModal
        invoice={selectedInvoiceForEmail}
        isOpen={Boolean(selectedInvoiceForEmail)}
        onClose={() => setSelectedInvoiceForEmail(null)}
      />
    </>
  );
};
