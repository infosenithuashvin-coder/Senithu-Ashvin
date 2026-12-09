import React from 'react';
import { 
  Printer, 
  X, 
  Receipt, 
  Building2, 
  ShieldCheck, 
  Calendar, 
  DollarSign,
  FileText,
  CheckCircle2
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { Expense } from '../../types/accounting';

interface ExpenseReportPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedExpenseIds?: string[]; // If specific expenses selected, or all if empty
  clientName?: string;
  projectName?: string;
}

export const ExpenseReportPrintModal: React.FC<ExpenseReportPrintModalProps> = ({
  isOpen,
  onClose,
  selectedExpenseIds = [],
  clientName = 'Valued Client / Corporate Partner',
  projectName = 'General Travel & Tourism Operations Reimbursables'
}) => {
  const { expenses, company, formatMoney, formatMoneyWithCurrency } = useAccounting();

  if (!isOpen) return null;

  // Filter expenses based on selection or show all
  const targetExpenses = selectedExpenseIds.length > 0
    ? expenses.filter(e => selectedExpenseIds.includes(e.id))
    : expenses;

  const totalAmount = targetExpenses.reduce((sum, e) => sum + e.totalAmount, 0);
  const totalTax = targetExpenses.reduce((sum, e) => sum + e.taxAmount, 0);
  const subtotal = totalAmount - totalTax;

  const voucherNumber = `HTT-EXP-REP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="ios-modal bg-white dark:bg-slate-900 w-full max-w-4xl shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print-page flex flex-col max-h-[95vh]">
        
        {/* Floating / Sticky Header Toolbar (Hidden on Print) */}
        <div className="no-print px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Client Expense Reimbursement Voucher</h2>
              <p className="text-[11px] text-slate-400">Ready for direct printing or saving as PDF</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Content */}
        <div className="p-6 sm:p-10 space-y-8 overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex-1">
          
          {/* Document Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-slate-900 dark:border-slate-100">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-extrabold text-base">
                  M95
                </div>
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight uppercase">{company.name}</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{company.address || 'Colombo, Sri Lanka · Enterprise ERP Division'}</p>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <div className="text-xs font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400">
                Expense Reimbursement Statement
              </div>
              <div className="text-sm font-mono font-bold text-slate-900 dark:text-slate-100">
                {voucherNumber}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>
          </div>

          {/* Client & Project Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Billed To / Client
              </span>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {clientName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Authorized Corporate Reimbursement Account
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Project / Tour Reference
              </span>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {projectName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Base Currency: {company.currency} ({company.currencySymbol})
              </div>
            </div>
          </div>

          {/* Itemized Expenses Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Itemized Outflow & Disbursement Schedule
            </h3>

            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-3">Date</th>
                    <th className="p-3">Vendor / Merchant</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Purpose / Notes</th>
                    <th className="p-3 text-right">Tax (GST)</th>
                    <th className="p-3 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {targetExpenses.map((exp, idx) => (
                    <tr key={exp.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="p-3 font-bold text-slate-900 dark:text-slate-100">
                        {exp.vendor}
                      </td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">
                        {exp.category}
                      </td>
                      <td className="p-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                        {exp.notes || exp.referenceNumber || 'Standard operational expense'}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-600 dark:text-slate-400">
                        {formatMoney(exp.taxAmount)}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100">
                        {formatMoney(exp.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Summary & Totals Box */}
          <div className="flex justify-end pt-2">
            <div className="w-full sm:w-80 space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Subtotal (Excl. Tax):</span>
                <span className="font-mono font-semibold">{formatMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Claimable Tax (GST / VAT):</span>
                <span className="font-mono font-semibold">{formatMoney(totalTax)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-bold text-slate-900 dark:text-slate-100">
                <span>Total Reimbursable:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{formatMoney(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Certification & Signatures */}
          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-6">
              <div className="border-b border-slate-400 pb-1">
                <span className="font-mono text-slate-400">___________________________</span>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">Prepared By</div>
                <div className="text-[11px] text-slate-500">Finance & Accounts Department</div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="border-b border-slate-400 pb-1">
                <span className="font-mono text-slate-400">___________________________</span>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">Controller Approval</div>
                <div className="text-[11px] text-slate-500">Mark 95 PRO Audit Verified</div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="border-b border-slate-400 pb-1">
                <span className="font-mono text-slate-400">___________________________</span>
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">Client Sign-Off</div>
                <div className="text-[11px] text-slate-500">Authorized Reimbursement Acceptance</div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
