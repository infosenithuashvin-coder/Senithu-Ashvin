import React, { useState, useMemo } from 'react';
import { 
  X, 
  Landmark, 
  Calendar, 
  FileText, 
  Plus, 
  Trash2, 
  Check, 
  DollarSign, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  RefreshCw,
  Upload
} from 'lucide-react';
import { BankStatement, BankStatementLine, Account, BankTransaction } from '../../types/accounting';
import { speakJarvisAloud } from '../../utils/jarvisSpeech';

interface AddBankStatementModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  recentTransactions?: BankTransaction[];
  onSaveStatement: (statement: BankStatement) => void;
}

export const AddBankStatementModal: React.FC<AddBankStatementModalProps> = ({
  isOpen,
  onClose,
  accounts,
  recentTransactions = [],
  onSaveStatement,
}) => {
  const bankAccounts = useMemo(() => {
    return accounts.filter(a => a.type === 'Asset' && (a.subType === 'Bank' || a.subType === 'Cash'));
  }, [accounts]);

  const [selectedAccountCode, setSelectedAccountCode] = useState<string>(() => {
    return bankAccounts[0]?.code || '1-1100';
  });

  const selectedAccount = useMemo(() => {
    return bankAccounts.find(a => a.code === selectedAccountCode) || bankAccounts[0];
  }, [bankAccounts, selectedAccountCode]);

  const [bankName, setBankName] = useState<string>('Commercial Bank of Ceylon');
  const [accountNumber, setAccountNumber] = useState<string>('800293184920');
  const [branchName, setBranchName] = useState<string>('Colombo Executive Branch');
  const [statementNumber, setStatementNumber] = useState<string>(() => {
    const d = new Date();
    return `BS-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;
  });
  const [currency, setCurrency] = useState<string>('USD');
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [openingBalance, setOpeningBalance] = useState<number>(() => {
    return selectedAccount ? Math.max(0, +(selectedAccount.balance * 0.85).toFixed(2)) : 10000;
  });

  // Statement lines
  const [lines, setLines] = useState<BankStatementLine[]>([
    {
      id: 'line-1',
      date: new Date().toISOString().split('T')[0],
      reference: 'TX-DEP-9941',
      description: 'ONLINE TRAVEL INVOICE SETTLEMENT - DAVID MILLER',
      creditAmount: 4250,
      debitAmount: 0,
    },
    {
      id: 'line-2',
      date: new Date().toISOString().split('T')[0],
      reference: 'TX-WDL-1002',
      description: 'CHAUFFEUR FLEET PETROLEUM & TOLL CHARGES',
      creditAmount: 0,
      debitAmount: 380,
    },
    {
      id: 'line-3',
      date: new Date().toISOString().split('T')[0],
      reference: 'TX-DEP-9942',
      description: 'SIGIRIYA TOUR PACKAGE DEPOSIT - EMMA WATSON',
      creditAmount: 2800,
      debitAmount: 0,
    }
  ]);

  // Form for adding a new line
  const [newLineDate, setNewLineDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLineDesc, setNewLineDesc] = useState('');
  const [newLineRef, setNewLineRef] = useState('');
  const [newLineAmount, setNewLineAmount] = useState<number>(0);
  const [newLineIsCredit, setNewLineIsCredit] = useState(true);

  if (!isOpen) return null;

  // Compute Totals
  const totalDeposits = lines.reduce((sum, l) => sum + (l.creditAmount || 0), 0);
  const totalWithdrawals = lines.reduce((sum, l) => sum + (l.debitAmount || 0), 0);
  const closingBalance = +(openingBalance + totalDeposits - totalWithdrawals).toFixed(2);

  const handleAddLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLineDesc || newLineAmount <= 0) return;

    const newLine: BankStatementLine = {
      id: `line-${Date.now()}`,
      date: newLineDate,
      reference: newLineRef || `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      description: newLineDesc.toUpperCase(),
      creditAmount: newLineIsCredit ? newLineAmount : 0,
      debitAmount: !newLineIsCredit ? newLineAmount : 0,
    };

    setLines(prev => [...prev, newLine]);
    setNewLineDesc('');
    setNewLineRef('');
    setNewLineAmount(0);
  };

  const handleRemoveLine = (id: string) => {
    setLines(prev => prev.filter(l => l.id !== id));
  };

  const handleImportRecentFeeds = () => {
    if (recentTransactions.length === 0) return;

    const importedLines: BankStatementLine[] = recentTransactions.slice(0, 8).map((tx, idx) => ({
      id: `imported-${tx.id}-${idx}`,
      date: tx.date,
      reference: tx.matchedName || `TX-${tx.id.toUpperCase()}`,
      description: tx.description,
      creditAmount: tx.amount > 0 ? tx.amount : 0,
      debitAmount: tx.amount < 0 ? Math.abs(tx.amount) : 0,
    }));

    setLines(importedLines);
  };

  const handleSubmitStatement = (e: React.FormEvent) => {
    e.preventDefault();

    // Calculate running balance for each line
    let running = openingBalance;
    const computedLines = lines.map(line => {
      const cr = line.creditAmount || 0;
      const dr = line.debitAmount || 0;
      running = running + cr - dr;
      return {
        ...line,
        runningBalance: +running.toFixed(2),
      };
    });

    const newStatement: BankStatement = {
      id: `bs-${Date.now()}`,
      statementNumber: statementNumber.trim() || `BS-${Date.now().toString().slice(-6)}`,
      bankName: bankName.trim() || 'Commercial Bank of Ceylon',
      accountName: selectedAccount?.name || 'Main Business Operating Account',
      accountCode: selectedAccountCode,
      accountNumber: accountNumber.trim() || '800293184920',
      branchName,
      swiftCode: 'CCOMKLX',
      currency,
      startDate,
      endDate,
      openingBalance: +openingBalance,
      closingBalance,
      totalDeposits: +totalDeposits.toFixed(2),
      totalWithdrawals: +totalWithdrawals.toFixed(2),
      lines: computedLines,
      createdAt: new Date().toISOString(),
    };

    onSaveStatement(newStatement);
    speakJarvisAloud(`Bank statement ${newStatement.statementNumber} added for ${newStatement.accountName}, sir. Ready for PDF download.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 rounded-t-2xl flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>Add Bank Statement</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  PDF & Dossier Ready
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Record bank statement reconciliations, verify closing balances, and generate certified PDF exports
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmitStatement} className="p-6 space-y-6 text-xs flex-1">
          
          {/* Section 1: Statement Core Particulars */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                <span>1. Bank & Account Particulars</span>
              </span>
              <button
                type="button"
                onClick={handleImportRecentFeeds}
                className="text-[11px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-200 transition-colors"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>Autofill from Live Bank Feeds</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Select Bank Account *</label>
                <select
                  value={selectedAccountCode}
                  onChange={(e) => {
                    setSelectedAccountCode(e.target.value);
                    const acc = bankAccounts.find(a => a.code === e.target.value);
                    if (acc) setOpeningBalance(+(acc.balance * 0.85).toFixed(2));
                  }}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium"
                >
                  {bankAccounts.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Commercial Bank of Ceylon / BOC"
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Account Number *</label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. 800293184920"
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Statement Number *</label>
                <input
                  type="text"
                  required
                  value={statementNumber}
                  onChange={(e) => setStatementNumber(e.target.value)}
                  placeholder="e.g. BS-202610-001"
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Statement Period Start *</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Statement Period End *</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Financial Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">
                Opening Balance
              </label>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-slate-400 font-bold">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(parseFloat(e.target.value) || 0)}
                  className="w-full font-bold font-mono text-slate-900 bg-transparent focus:outline-hidden text-sm"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <label className="block text-[10px] font-bold text-emerald-800 uppercase">
                Total Deposits (+)
              </label>
              <div className="font-extrabold font-mono text-emerald-700 text-sm mt-1">
                +${totalDeposits.toFixed(2)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
              <label className="block text-[10px] font-bold text-rose-800 uppercase">
                Total Withdrawals (-)
              </label>
              <div className="font-extrabold font-mono text-rose-700 text-sm mt-1">
                -${totalWithdrawals.toFixed(2)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-teal-50/80 border border-teal-200">
              <label className="block text-[10px] font-bold text-teal-800 uppercase">
                Closing Net Balance
              </label>
              <div className="font-extrabold font-mono text-teal-700 text-sm mt-1">
                ${closingBalance.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Section 3: Add Transaction Line Form */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center justify-between">
              <span>2. Add Statement Transaction Lines ({lines.length} lines)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">Date</label>
                <input
                  type="date"
                  value={newLineDate}
                  onChange={(e) => setNewLineDate(e.target.value)}
                  className="w-full p-1.5 rounded-md border border-slate-200 font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">Reference / Cheque</label>
                <input
                  type="text"
                  placeholder="e.g. TX-9920"
                  value={newLineRef}
                  onChange={(e) => setNewLineRef(e.target.value)}
                  className="w-full p-1.5 rounded-md border border-slate-200 font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[10px] text-slate-500 mb-1">Particulars / Description</label>
                <input
                  type="text"
                  placeholder="e.g. Tour Booking Settlement / Hotel Payment"
                  value={newLineDesc}
                  onChange={(e) => setNewLineDesc(e.target.value)}
                  className="w-full p-1.5 rounded-md border border-slate-200 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">Type</label>
                <select
                  value={newLineIsCredit ? 'deposit' : 'withdrawal'}
                  onChange={(e) => setNewLineIsCredit(e.target.value === 'deposit')}
                  className="w-full p-1.5 rounded-md border border-slate-200 text-xs font-semibold"
                >
                  <option value="deposit">Deposit (+)</option>
                  <option value="withdrawal">Withdrawal (-)</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center gap-1.5">
                <div className="flex-1">
                  <label className="block text-[10px] text-slate-500 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newLineAmount || ''}
                    onChange={(e) => setNewLineAmount(parseFloat(e.target.value) || 0)}
                    className="w-full p-1.5 rounded-md border border-slate-200 font-mono font-bold text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddLine}
                  disabled={!newLineDesc || newLineAmount <= 0}
                  className="p-2 bg-slate-900 hover:bg-slate-800 text-white rounded-md disabled:opacity-40 transition-colors shrink-0 mb-0.5"
                  title="Add Line"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Lines Table */}
            <div className="border border-slate-200 rounded-lg overflow-hidden max-h-48 overflow-y-auto mt-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="p-2">Date</th>
                    <th className="p-2">Reference</th>
                    <th className="p-2">Description</th>
                    <th className="p-2 text-right">Withdrawal (-)</th>
                    <th className="p-2 text-right">Deposit (+)</th>
                    <th className="p-2 text-center w-10">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {lines.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="p-2 text-slate-500">{l.date}</td>
                      <td className="p-2 text-slate-600">{l.reference || '-'}</td>
                      <td className="p-2 font-sans font-medium text-slate-900">{l.description}</td>
                      <td className="p-2 text-right text-rose-600 font-bold">
                        {l.debitAmount && l.debitAmount > 0 ? `-$${l.debitAmount.toFixed(2)}` : '-'}
                      </td>
                      <td className="p-2 text-right text-emerald-600 font-bold">
                        {l.creditAmount && l.creditAmount > 0 ? `+$${l.creditAmount.toFixed(2)}` : '-'}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(l.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Submit Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Certified Bank Statement Record · Stored Locally in IndexedDB</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={lines.length === 0}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>Save Statement & Enable PDF</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
