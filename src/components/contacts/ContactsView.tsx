import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Mail, 
  Phone, 
  Building2, 
  DollarSign, 
  ArrowUpRight,
  FileText,
  Receipt,
  X
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { Contact } from '../../types/accounting';
import { CreateContactModal } from './CreateContactModal';
import { IOSSearchBar } from '../common/IOSSearchBar';

interface ContactsViewProps {
  onOpenCreateInvoiceWithClient?: (clientId: string) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  onOpenCreateInvoiceWithClient,
}) => {
  const { contacts, formatMoney } = useAccounting();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'All' | 'Customer' | 'Supplier'>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const filteredContacts = contacts.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.company && c.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.nationality && c.nationality.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;
    if (filterType !== 'All' && c.type !== filterType && c.type !== 'Both') return false;

    return true;
  });

  const totalOutstandingReceivables = contacts
    .filter(c => c.type === 'Customer' || c.type === 'Both')
    .reduce((sum, c) => sum + (c.outstandingBalance || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Contacts & Business Directory</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage customer ledgers, credit terms, supplier accounts, and tax identifiers</p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-emerald-400 dark:text-white" />
          <span>New Contact</span>
        </button>
      </div>

      {/* Aggregate KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Total Customers</div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-1">
            {contacts.filter(c => c.type === 'Customer' || c.type === 'Both').length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Active client relationships</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Total Suppliers</div>
          <div className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-1">
            {contacts.filter(c => c.type === 'Supplier' || c.type === 'Both').length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Vendors and utility billers</div>
        </div>

        <div className="ios-card bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Customer Balance Due</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono-numbers mt-1">
            {formatMoney(totalOutstandingReceivables)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Total unpaid trade accounts</div>
        </div>
      </div>

      {/* Contacts List Container */}
      <div className="ios-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-1">
            {(['All', 'Customer', 'Supplier'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors ${
                  filterType === t 
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold shadow-xs' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t === 'All' ? 'All Contacts' : `${t}s`}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72">
            <IOSSearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search contact or company..."
            />
          </div>

        </div>

        {/* Contacts Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
                <th className="py-3 px-4">Contact & Entity</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Email & Phone</th>
                <th className="py-3 px-4">Payment Terms</th>
                <th className="py-3 px-4">Tax ID / ABN</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredContacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900 dark:text-slate-100">{contact.name}</div>
                    {contact.company && contact.company !== contact.name && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{contact.company}</div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      contact.type === 'Customer' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400' :
                      contact.type === 'Supplier' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400' :
                      'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-400'
                    }`}>
                      {contact.type}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    <div>{contact.email}</div>
                    {contact.phone && <div className="text-[11px] text-slate-400">{contact.phone}</div>}
                  </td>

                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                    Net {contact.paymentTermsDays || 14} days
                  </td>

                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {contact.taxNumber || '—'}
                  </td>

                  <td className="py-3 px-4 text-right font-bold font-mono-numbers">
                    <span className={(contact.outstandingBalance || 0) > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}>
                      {formatMoney(contact.outstandingBalance || 0)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add Contact Modal */}
      <CreateContactModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

    </div>
  );
};
