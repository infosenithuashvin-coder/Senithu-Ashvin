import React, { useState, useMemo } from 'react';
import { 
  Clock, 
  ShieldCheck, 
  FileText, 
  Receipt, 
  Landmark, 
  Compass, 
  BookOpen, 
  Search, 
  Filter, 
  Download, 
  Printer,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Database,
  UserCheck
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { IOSSearchBar } from '../common/IOSSearchBar';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: 'invoice' | 'expense' | 'bank' | 'tour' | 'journal' | 'gateway';
  title: string;
  description: string;
  amount?: number;
  reference?: string;
  actor?: string;
  status?: string;
}

export const ActivityLogView: React.FC = () => {
  const { 
    invoices, 
    expenses, 
    bankTransactions, 
    tourBookings, 
    journalEntries, 
    gatewayTransactions,
    formatMoney,
    company
  } = useAccounting();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');

  // Aggregate all financial entries and edits into a chronological activity audit log
  const activities = useMemo<ActivityEvent[]>(() => {
    const list: ActivityEvent[] = [];

    // Invoices
    invoices.forEach(inv => {
      list.push({
        id: `inv-${inv.id}`,
        timestamp: inv.createdAt || new Date().toISOString(),
        type: 'invoice',
        title: `Invoice ${inv.invoiceNumber} Generated`,
        description: `Billed to ${inv.clientName} (${inv.clientEmail}) for ${inv.lineItems?.length || 1} items.`,
        amount: inv.total,
        reference: inv.invoiceNumber,
        actor: 'Sales & Billing ERP',
        status: inv.status,
      });

      // Invoice payments
      inv.payments?.forEach(pay => {
        list.push({
          id: `pay-${pay.id}`,
          timestamp: pay.date ? `${pay.date}T12:00:00Z` : (inv.createdAt || new Date().toISOString()),
          type: 'invoice',
          title: `Payment Received for ${inv.invoiceNumber}`,
          description: `Received ${formatMoney(pay.amount)} via ${pay.paymentMethod}. Ref: ${pay.reference || 'N/A'}.`,
          amount: pay.amount,
          reference: inv.invoiceNumber,
          actor: 'Client Remittance',
          status: 'paid',
        });
      });
    });

    // Expenses
    expenses.forEach(exp => {
      list.push({
        id: `exp-${exp.id}`,
        timestamp: exp.createdAt || `${exp.date}T12:00:00Z`,
        type: 'expense',
        title: `Expense Logged: ${exp.vendor}`,
        description: `Category: ${exp.category}. Paid from ${exp.paidFromAccount}. Tax: ${formatMoney(exp.taxAmount)}.`,
        amount: exp.totalAmount,
        reference: exp.referenceNumber || exp.id,
        actor: exp.aiExtracted ? 'AI Receipt Scanner' : 'Expense Manager',
        status: exp.status,
      });
    });

    // Bank Transactions
    bankTransactions.forEach(bt => {
      list.push({
        id: `bt-${bt.id}`,
        timestamp: `${bt.date}T12:00:00Z`,
        type: 'bank',
        title: `Bank Feed Event: ${bt.bankAccount}`,
        description: `${bt.description} (${formatMoney(bt.amount)}). Status: ${bt.status.toUpperCase()}.`,
        amount: bt.amount,
        reference: bt.id,
        actor: 'Banking Feed Sync',
        status: bt.status,
      });
    });

    // Tour Bookings
    tourBookings.forEach(tb => {
      list.push({
        id: `tb-${tb.id}`,
        timestamp: tb.createdAt || new Date().toISOString(),
        type: 'tour',
        title: `Tour Booking: ${tb.bookingNumber}`,
        description: `Guest: ${tb.customerName} (${tb.totalPax} passengers). Package: ${tb.tourPackageName}.`,
        amount: tb.totalAmount,
        reference: tb.bookingNumber,
        actor: 'Hansana Tours Portal',
        status: tb.status,
      });
    });

    // Journal Entries
    journalEntries.forEach(je => {
      list.push({
        id: `je-${je.id}`,
        timestamp: je.createdAt || `${je.date}T12:00:00Z`,
        type: 'journal',
        title: `Journal Entry Posted: ${je.entryNumber}`,
        description: `Memo: ${je.memo}. Total Debit: ${formatMoney(je.totalDebit)}.`,
        amount: je.totalDebit,
        reference: je.entryNumber,
        actor: 'General Ledger Auditor',
        status: 'posted',
      });
    });

    // Gateway Transactions
    gatewayTransactions.forEach(gt => {
      list.push({
        id: `gt-${gt.id}`,
        timestamp: gt.timestamp || new Date().toISOString(),
        type: 'gateway',
        title: `Online Gateway Event: ${gt.referenceCode}`,
        description: `Invoice ${gt.invoiceNumber} processed ${formatMoney(gt.grossAmount)}. Fee: ${formatMoney(gt.feeAmount)}.`,
        amount: gt.grossAmount,
        reference: gt.referenceCode,
        actor: 'Stripe / Payment Gateway',
        status: gt.status,
      });
    });

    // Sort descending by timestamp
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [invoices, expenses, bankTransactions, tourBookings, journalEntries, gatewayTransactions, formatMoney]);

  // Filter activities
  const filteredActivities = activities.filter(act => {
    const matchesSearch = 
      act.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      act.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (act.reference && act.reference.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (act.actor && act.actor.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedType !== 'all' && act.type !== selectedType) return false;
    return true;
  });

  const handlePrintAuditLog = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Activity Log & Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Chronological ledger of all financial entries, edits, and system actions for audit compliance</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrintAuditLog}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Print or save activity audit report"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Print Audit Report</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Total Audit Events</div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-1">
            {activities.length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Immutable ledger entries</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Invoices & Payments</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1">
            {activities.filter(a => a.type === 'invoice').length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Sales billing history</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Expenses & Bills</div>
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono-numbers mt-1">
            {activities.filter(a => a.type === 'expense').length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Outflow audit trail</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Tour Operations</div>
          <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-mono-numbers mt-1">
            {activities.filter(a => a.type === 'tour').length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Hansana Travels bookings</div>
        </div>
      </div>

      {/* Activity Log Container */}
      <div className="ios-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Type Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start overflow-x-auto max-w-full">
            {[
              { id: 'all', label: 'All Events' },
              { id: 'invoice', label: 'Invoices' },
              { id: 'expense', label: 'Expenses' },
              { id: 'bank', label: 'Bank Feeds' },
              { id: 'tour', label: 'Tours' },
              { id: 'journal', label: 'Journals' },
              { id: 'gateway', label: 'Gateways' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedType(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  selectedType === tab.id 
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs font-bold' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="w-full sm:w-72">
            <IOSSearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search audit trail..."
            />
          </div>
        </div>

        {/* Activity Timeline List */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredActivities.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <ShieldCheck className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
              <div className="text-sm font-semibold">No audit events found matching your criteria</div>
            </div>
          ) : (
            filteredActivities.map((act) => {
              const iconBg = 
                act.type === 'invoice' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' :
                act.type === 'expense' ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' :
                act.type === 'bank' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400' :
                act.type === 'tour' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400' :
                'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400';

              return (
                <div key={act.id} className="p-4 sm:p-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors flex items-start gap-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold ${iconBg}`}>
                    {act.type === 'invoice' && <FileText className="w-4 h-4" />}
                    {act.type === 'expense' && <Receipt className="w-4 h-4" />}
                    {act.type === 'bank' && <Landmark className="w-4 h-4" />}
                    {act.type === 'tour' && <Compass className="w-4 h-4" />}
                    {act.type === 'journal' && <BookOpen className="w-4 h-4" />}
                    {act.type === 'gateway' && <CheckCircle2 className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <span>{act.title}</span>
                        {act.reference && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[10px]">
                            {act.reference}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                        {new Date(act.timestamp).toLocaleString()}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {act.description}
                    </p>

                    <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1 font-medium">
                        <UserCheck className="w-3 h-3 text-slate-400" />
                        <span>Actor: {act.actor || 'System ERP'}</span>
                      </span>

                      {act.amount !== undefined && (
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {formatMoney(act.amount)}
                        </span>
                      )}

                      {act.status && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[10px] uppercase">
                          {act.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
};
