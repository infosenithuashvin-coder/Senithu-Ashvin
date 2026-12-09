import React, { useState } from 'react';
import { 
  Receipt, 
  Plus, 
  Search, 
  Filter, 
  Sparkles, 
  CheckCircle2, 
  Trash2, 
  Tag, 
  CreditCard,
  Building2,
  Calendar,
  ShieldCheck,
  Printer
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { ReceiptScannerModal } from './ReceiptScannerModal';
import { CreateExpenseModal } from './CreateExpenseModal';
import { ExpenseReportPrintModal } from './ExpenseReportPrintModal';
import { ExpenseCategory } from '../../types/accounting';
import { IOSSwipeRow } from '../common/IOSSwipeRow';
import { IOSSearchBar } from '../common/IOSSearchBar';

export const ExpensesView: React.FC = () => {
  const { expenses, formatMoney, formatMoneyWithCurrency, company, deleteExpense } = useAccounting();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);

  const categories: string[] = [
    'all',
    'Software & Subscriptions',
    'Rent & Lease',
    'Hardware & Equipment',
    'Travel & Meals',
    'Bank Fees',
    'Office Supplies',
  ];

  const filteredExpenses = expenses.filter(exp => {
    const matchesSearch = 
      exp.vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exp.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedCategory !== 'all' && exp.category !== selectedCategory) {
      return false;
    }

    return true;
  });

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + e.totalAmount, 0);
  const totalTaxClaimable = expenses.reduce((sum, e) => sum + e.taxAmount, 0);
  const aiExtractedCount = expenses.filter(e => e.aiExtracted).length;

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            <span>Purchases & Expense Management</span>
          </h1>
          <p className="text-xs text-slate-500">Track company outflows, scan tax receipts, and claim input tax credits</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPrintReportOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Print professional expense reimbursement report for clients"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            <span>Print Report</span>
          </button>

          <button
            onClick={() => setIsScanModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Scan Receipt</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Aggregate KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Total Outflows</div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-1">
            {formatMoney(totalExpenseAmount)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{expenses.length} operating transactions</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Claimable Tax Credits (GST)</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1">
            {formatMoney(totalTaxClaimable)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Offset against tax collected on sales</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">AI Bookkeeper Verified</div>
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400 font-mono-numbers mt-1">
            {aiExtractedCount} / {expenses.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-500" />
            <span>Auto-categorized & mapped to accounts</span>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="ios-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap transition-colors ${
                  selectedCategory === cat 
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold shadow-xs' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat === 'all' ? 'All Expenses' : cat}
              </button>
            ))}
          </div>

          {/* Native iOS Collapsable Search */}
          <div className="w-full sm:w-72">
            <IOSSearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search vendor or notes..."
            />
          </div>

        </div>

        {/* Expenses List with iOS Swipe-to-Delete */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {filteredExpenses.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              No expense records found.
            </div>
          ) : (
            filteredExpenses.map((exp) => (
              <IOSSwipeRow key={exp.id} onDelete={() => deleteExpense(exp.id)} deleteLabel="Delete">
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs shrink-0">
                      {exp.vendor.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>{exp.vendor}</span>
                        {exp.aiExtracted && (
                          <span className="text-[10px] bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 px-1.5 py-0.2 rounded border border-purple-200 dark:border-purple-800 font-normal flex items-center gap-0.5" title="AI Extracted & Categorized">
                            <Sparkles className="w-2.5 h-2.5 text-purple-500" /> AI OCR
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{exp.category} · {exp.date}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <div>Code: {exp.accountCode}</div>
                      <div className="text-[10px]">{exp.paymentMethod}</div>
                    </div>

                    <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {exp.notes || 'No reference notes'}
                    </div>

                    <div className="text-right">
                      <div className="font-bold font-mono-numbers text-slate-900 dark:text-slate-100">
                        {formatMoney(exp.totalAmount)}
                      </div>
                      <div className="text-[11px] text-emerald-600 font-mono-numbers">
                        Tax: {formatMoney(exp.taxAmount)}
                      </div>
                    </div>
                  </div>
                </div>
              </IOSSwipeRow>
            ))
          )}
        </div>

      </div>

      {/* Modals */}
      <ReceiptScannerModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
      />

      <CreateExpenseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <ExpenseReportPrintModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
      />

    </div>
  );
};
