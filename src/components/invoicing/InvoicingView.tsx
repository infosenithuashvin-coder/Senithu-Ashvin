import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Printer, 
  Sparkles,
  ArrowUpDown,
  MoreVertical,
  Trash2,
  Download
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { Invoice, InvoiceStatus } from '../../types/accounting';
import { exportInvoicePdf } from '../../utils/printPdfUtils';
import { CreateInvoiceModal } from './CreateInvoiceModal';
import { InvoiceDetailModal } from './InvoiceDetailModal';
import { PendingFollowUpWidget } from './PendingFollowUpWidget';
import { IOSSwipeRow } from '../common/IOSSwipeRow';
import { IOSSearchBar } from '../common/IOSSearchBar';

export const InvoicingView: React.FC = () => {
  const { invoices, formatMoney, formatMoneyWithCurrency, company, deleteInvoice } = useAccounting();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid' | 'overdue' | 'draft'>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Filtered invoices
  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = 
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientEmail.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'all') return true;
    if (statusFilter === 'paid') return inv.status === 'paid';
    if (statusFilter === 'overdue') return inv.status === 'overdue';
    if (statusFilter === 'draft') return inv.status === 'draft';
    if (statusFilter === 'unpaid') return inv.status !== 'paid' && inv.status !== 'void';

    return true;
  });

  // Aggregates
  const totalInvoiced = invoices.filter(i => i.status !== 'void').reduce((sum, i) => sum + i.total, 0);
  const totalPaid = invoices.reduce((sum, i) => sum + i.amountPaid, 0);
  const totalAwaiting = totalInvoiced - totalPaid;
  const overdueCount = invoices.filter(i => i.status === 'overdue').length;

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Invoicing & Sales Center</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage customer billing, payment tracking, and automated ledger postings</p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-emerald-400 dark:text-white" />
          <span>New Invoice</span>
        </button>
      </div>

      {/* Pending Follow-up Notification System for Overdue Invoices */}
      <PendingFollowUpWidget />

      {/* Aggregate KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Total Invoiced</div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-1">
            {formatMoney(totalInvoiced)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">{invoices.length} invoices generated</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Paid & Cleared</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1">
            {formatMoney(totalPaid)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            {((totalPaid / (totalInvoiced || 1)) * 100).toFixed(0)}% recovery rate
          </div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Awaiting Payment</div>
          <div className={`text-xl font-bold font-mono-numbers mt-1 ${totalAwaiting > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'}`}>
            {formatMoney(totalAwaiting)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {overdueCount > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-semibold">{overdueCount} overdue</span>
            ) : (
              'All outstanding within terms'
            )}
          </div>
        </div>
      </div>

      {/* Filters & Search Table Container */}
      <div className="ios-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        
        {/* Table Controls with iOS Collapsable Search */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All ({invoices.length})
            </button>
            <button
              onClick={() => setStatusFilter('unpaid')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === 'unpaid' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Awaiting Payment
            </button>
            <button
              onClick={() => setStatusFilter('overdue')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === 'overdue' ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Overdue
            </button>
            <button
              onClick={() => setStatusFilter('paid')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                statusFilter === 'paid' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Paid
            </button>
          </div>

          {/* Native iOS Collapsable Search Bar */}
          <div className="w-full sm:w-72">
            <IOSSearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search invoice or client..."
            />
          </div>

        </div>

        {/* Invoices List with iOS Swipe-to-Delete */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {filteredInvoices.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              No invoices found matching criteria.
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const remaining = Math.max(0, inv.total - inv.amountPaid);
              return (
                <IOSSwipeRow key={inv.id} onDelete={() => deleteInvoice(inv.id)} deleteLabel="Delete">
                  <div 
                    onClick={() => setSelectedInvoice(inv)}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                        {inv.invoiceNumber.slice(-3)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100 font-mono">{inv.invoiceNumber}</div>
                        <div className="text-slate-700 dark:text-slate-300 font-semibold">{inv.clientName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">{inv.clientEmail}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <div>Due: {inv.dueDate}</div>
                        <div className="text-[10px]">Issued: {inv.issueDate}</div>
                      </div>

                      <div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800' :
                          inv.status === 'overdue' ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800' :
                          'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800'
                        }`}>
                          {inv.status}
                        </span>
                      </div>

                      <div className="text-right">
                        <div className="font-bold font-mono-numbers text-slate-900 dark:text-slate-100">
                          {formatMoney(inv.total)}
                        </div>
                        <div className={`text-[11px] font-mono-numbers ${remaining > 0 ? 'text-slate-500 dark:text-slate-400' : 'text-emerald-600'}`}>
                          Due: {formatMoney(remaining)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="View / Details & Print"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => exportInvoicePdf(inv, company)}
                          className="p-1.5 text-emerald-600 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </IOSSwipeRow>
              );
            })
          )}
        </div>

      </div>

      {/* Modals */}
      <CreateInvoiceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onInvoiceCreated={(id) => {
          const created = invoices.find(i => i.id === id);
          if (created) setSelectedInvoice(created);
        }}
      />

      <InvoiceDetailModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

    </div>
  );
};
