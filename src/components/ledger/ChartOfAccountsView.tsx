import React, { useState } from 'react';
import { 
  BookOpen, 
  Plus, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Scale, 
  Calendar,
  Building2
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { AccountType, JournalEntryLine, TaxCode } from '../../types/accounting';

export const ChartOfAccountsView: React.FC = () => {
  const { accounts, formatMoney, journalEntries, addJournalEntry } = useAccounting();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [isJournalModalOpen, setIsJournalModalOpen] = useState(false);

  // Journal entry form state
  const [journalMemo, setJournalMemo] = useState('');
  const [journalDate, setJournalDate] = useState(new Date().toISOString().split('T')[0]);
  const [journalLines, setJournalLines] = useState<JournalEntryLine[]>([
    { accountCode: '6-1800', accountName: 'Merchant & Bank Processing Fees', debit: 150, credit: 0, description: 'Bank charge adjustment' },
    { accountCode: '1-1100', accountName: 'Main Business Operating Account', debit: 0, credit: 150, description: 'Cheque account deduction' },
  ]);

  const accountTypes: Array<AccountType | 'all'> = [
    'all',
    'Asset',
    'Liability',
    'Equity',
    'Income',
    'Cost of Sales',
    'Expense',
  ];

  const filteredAccounts = accounts.filter(acc => {
    const matchesSearch = 
      acc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.name.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedType !== 'all' && acc.type !== selectedType) return false;

    return true;
  });

  // Journal Entry Line editing
  const updateJournalLine = (index: number, updates: Partial<JournalEntryLine>) => {
    setJournalLines(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...updates };
      return updated;
    });
  };

  const addJournalLine = () => {
    setJournalLines(prev => [
      ...prev,
      { accountCode: accounts[0]?.code || '1-1100', accountName: accounts[0]?.name || '', debit: 0, credit: 0, description: '' }
    ]);
  };

  const removeJournalLine = (index: number) => {
    if (journalLines.length <= 2) return;
    setJournalLines(prev => prev.filter((_, idx) => idx !== index));
  };

  const totalDebit = +journalLines.reduce((sum, l) => sum + (l.debit || 0), 0).toFixed(2);
  const totalCredit = +journalLines.reduce((sum, l) => sum + (l.credit || 0), 0).toFixed(2);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.001 && totalDebit > 0;

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) return;

    addJournalEntry({
      date: journalDate,
      entryNumber: `GJ-${Math.floor(1000 + Math.random() * 9000)}`,
      memo: journalMemo || 'General Journal Adjustment',
      totalDebit,
      totalCredit,
      lines: journalLines,
    });

    setIsJournalModalOpen(false);
    setJournalMemo('');
  };

  return (
    <div className="space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>Chart of Accounts & General Ledger</span>
          </h1>
          <p className="text-xs text-slate-500">Standardized MYOB hierarchical account codes with real-time double-entry balances</p>
        </div>

        <button
          onClick={() => setIsJournalModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Scale className="w-4 h-4 text-emerald-400" />
          <span>New Journal Entry</span>
        </button>
      </div>

      {/* Accounts List Container */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        {/* Controls */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {accountTypes.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  selectedType === t 
                    ? 'bg-slate-900 text-white font-bold' 
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'all' ? 'All Accounts' : t}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search code or account name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

        </div>

        {/* Accounts Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-semibold text-slate-500 uppercase">
                <th className="py-3 px-4 w-24">Code</th>
                <th className="py-3 px-4">Account Name</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Sub-Type</th>
                <th className="py-3 px-4">Default Tax</th>
                <th className="py-3 px-4 text-right">Current Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAccounts.map((acc) => (
                <tr key={acc.code} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {acc.code}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{acc.name}</div>
                    {acc.description && (
                      <div className="text-[11px] text-slate-400">{acc.description}</div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      acc.type === 'Asset' ? 'bg-blue-50 text-blue-700' :
                      acc.type === 'Liability' ? 'bg-amber-50 text-amber-700' :
                      acc.type === 'Equity' ? 'bg-purple-50 text-purple-700' :
                      acc.type === 'Income' ? 'bg-emerald-50 text-emerald-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {acc.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-[11px]">
                    {acc.subType || 'General'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                    {acc.taxDefault}
                  </td>
                  <td className="py-3 px-4 text-right font-bold font-mono-numbers text-slate-900">
                    {formatMoney(acc.balance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Manual General Journal Entry Modal */}
      {isJournalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              <span>Record General Journal Entry</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Direct double-entry ledger adjustment. Debits must exactly equal Credits.
            </p>

            <form onSubmit={handleSaveJournal} className="space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Entry Memo / Purpose *</label>
                  <input
                    type="text"
                    placeholder="e.g. End of Month Depreciation Adjustment"
                    value={journalMemo}
                    onChange={(e) => setJournalMemo(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Posting Date *</label>
                  <input
                    type="date"
                    value={journalDate}
                    onChange={(e) => setJournalDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                    required
                  />
                </div>
              </div>

              {/* Journal Lines */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-2 px-3 w-5/12">Account</th>
                      <th className="py-2 px-3 w-3/12 text-right">Debit</th>
                      <th className="py-2 px-3 w-3/12 text-right">Credit</th>
                      <th className="py-2 px-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {journalLines.map((line, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3">
                          <select
                            value={line.accountCode}
                            onChange={(e) => {
                              const found = accounts.find(a => a.code === e.target.value);
                              updateJournalLine(idx, { 
                                accountCode: e.target.value, 
                                accountName: found?.name || '' 
                              });
                            }}
                            className="w-full p-1.5 rounded border border-slate-200 text-xs bg-white"
                          >
                            {accounts.map(a => (
                              <option key={a.code} value={a.code}>{a.code} {a.name}</option>
                            ))}
                          </select>
                        </td>

                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.debit || ''}
                            onChange={(e) => updateJournalLine(idx, { debit: parseFloat(e.target.value) || 0 })}
                            placeholder="0.00"
                            className="w-full p-1.5 rounded border border-slate-200 text-right font-mono"
                          />
                        </td>

                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.credit || ''}
                            onChange={(e) => updateJournalLine(idx, { credit: parseFloat(e.target.value) || 0 })}
                            placeholder="0.00"
                            className="w-full p-1.5 rounded border border-slate-200 text-right font-mono"
                          />
                        </td>

                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeJournalLine(idx)}
                            disabled={journalLines.length <= 2}
                            className="text-slate-400 hover:text-rose-600 disabled:opacity-30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Balance validation bar */}
                <div className="bg-slate-50 p-3 border-t border-slate-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={addJournalLine}
                    className="flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>

                  <div className="flex items-center gap-6">
                    <div>Total Debits: <span className="font-mono font-bold">{formatMoney(totalDebit)}</span></div>
                    <div>Total Credits: <span className="font-mono font-bold">{formatMoney(totalCredit)}</span></div>
                    <div className="flex items-center gap-1">
                      {isBalanced ? (
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Balanced ($0.00)
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          Out of Balance ({formatMoney(Math.abs(totalDebit - totalCredit))})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsJournalModalOpen(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isBalanced}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold shadow-xs disabled:opacity-40"
                >
                  Post Journal Entry
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
