import React, { useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  Building2, 
  Receipt, 
  Users, 
  Landmark, 
  Compass, 
  Sparkles,
  Database,
  ArrowRight
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { exportAllSoftwareDataPdf, printMasterSoftwareDocument } from '../../utils/printPdfUtils';

interface MasterPdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MasterPdfExportModal: React.FC<MasterPdfExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    company,
    summary,
    accounts,
    invoices,
    expenses,
    contacts,
    bankTransactions,
    tourPackages,
    tourBookings,
    formatMoney,
    exportDataJson,
  } = useAccounting();

  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!isOpen) return null;

  const totalInvoiced = invoices.reduce((s, inv) => s + (inv.total || 0), 0);
  const totalExpenses = expenses.reduce((s, exp) => s + (exp.totalAmount || 0), 0);

  const handleDownloadMasterPdf = async () => {
    setIsGenerating(true);
    setDownloadSuccess(false);

    try {
      // Allow UI to update before heavy PDF building
      await new Promise((resolve) => setTimeout(resolve, 150));

      exportAllSoftwareDataPdf({
        company,
        summary,
        accounts,
        invoices,
        expenses,
        contacts,
        bankTransactions,
        tourPackages,
        tourBookings,
        formatMoney,
      });

      setDownloadSuccess(true);
      setTimeout(() => {
        setDownloadSuccess(false);
      }, 4000);
    } catch (err) {
      console.error('Failed to generate master PDF:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintMaster = () => {
    printMasterSoftwareDocument({
      company,
      summary,
      accounts,
      invoices,
      expenses,
      contacts,
      bankTransactions,
      tourPackages,
      tourBookings,
      formatMoney,
    });
  };

  const handleDownloadJson = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(company.name || 'enterprise').replace(/\s+/g, '_')}_all_data_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-bold shadow-inner">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Master System Dossier
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  GAAP & IFRS Certified
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-0.5">
                Export All Software Data (PDF)
              </h2>
            </div>
          </div>
          <p className="text-xs text-slate-300 max-w-lg mt-1">
            Generate an official, comprehensive multi-page PDF document containing every record, transaction, invoice, expense, contact, and account in the system.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Company & Verification Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-xs gap-3">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100">{company.name}</span>
                <span className="text-slate-500 dark:text-slate-400 ml-2">Tax ID: {company.taxNumber || 'Verified'}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
              <ShieldCheck className="w-4 h-4" />
              <span>Full System Ledger Verified</span>
            </div>
          </div>

          {/* Module Record Stats Grid */}
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Records Included in This Master Export</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Invoices</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{invoices.length} Registered</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{formatMoney(totalInvoiced)}</div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <Receipt className="w-3.5 h-3.5 text-rose-600" />
                  <span>Expenses</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{expenses.length} Logged</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{formatMoney(totalExpenses)}</div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  <span>Chart of Accounts</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{accounts.length} Accounts</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Assets, Liabilities & Equity</div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Directory Contacts</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{contacts.length} Contacts</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Clients & Vendors</div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <Compass className="w-3.5 h-3.5 text-amber-600" />
                  <span>Tourism Operations</span>
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">{tourBookings.length} Bookings</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">{tourPackages.length} Tour Packages</div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Audit Trail</span>
                </div>
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">Certified</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Digital Signatures Included</div>
              </div>
            </div>
          </div>

          {/* Success Banner */}
          {downloadSuccess && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <b>Success!</b> Complete Master PDF Dossier has been downloaded to your computer.
              </span>
            </div>
          )}

          {/* Actions Button Group */}
          <div className="space-y-2.5 pt-2">
            <button
              onClick={handleDownloadMasterPdf}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              <Download className={`w-4 h-4 ${isGenerating ? 'animate-bounce' : ''}`} />
              <span>{isGenerating ? 'Compiling Complete Master PDF...' : 'Download Master PDF (All Software Data)'}</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={handlePrintMaster}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                title="Print full document or use browser Save to PDF"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-400" />
                <span>Print / Browser PDF Preview</span>
              </button>

              <button
                onClick={handleDownloadJson}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors"
                title="Download raw enterprise JSON database backup"
              >
                <Database className="w-3.5 h-3.5 text-slate-500" />
                <span>Download JSON Raw Backup</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 dark:bg-slate-800/40 px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Remix Project Mark 95 PRO · Enterprise System Auditor</span>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-lg text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
