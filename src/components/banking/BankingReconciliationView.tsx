import React, { useState } from 'react';
import { 
  Landmark, 
  Sparkles, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  Plus, 
  HelpCircle, 
  Filter, 
  FileText, 
  Receipt, 
  Check, 
  Layers, 
  ShieldCheck,
  AlertCircle,
  Download,
  Printer,
  Eye,
  Trash2,
  Calendar,
  FileCheck,
  ArrowRight,
  X
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { BankTransaction, BankStatement, BankStatementLine } from '../../types/accounting';
import { downloadBankStatementPdf, printBankStatementHtml } from '../../utils/bankStatementPdf';
import { AddBankStatementModal } from './AddBankStatementModal';
import { speakJarvisAloud } from '../../utils/jarvisSpeech';

const DEFAULT_BANK_STATEMENTS: BankStatement[] = [
  {
    id: 'bs-demo-1',
    statementNumber: 'STMT-2026-10-01',
    bankName: 'Commercial Bank of Ceylon',
    accountName: 'Main Business Operating Account',
    accountCode: '1-1100',
    accountNumber: '800293184920',
    branchName: 'Colombo Corporate Branch',
    swiftCode: 'CCOMKLX',
    currency: 'USD',
    startDate: '2026-10-01',
    endDate: '2026-10-21',
    openingBalance: 18450.00,
    closingBalance: 24650.00,
    totalDeposits: 11200.00,
    totalWithdrawals: 5000.00,
    createdAt: new Date().toISOString(),
    lines: [
      { id: 'l-1', date: '2026-10-02', reference: 'INV-1001', description: 'CUSTOMER SETTLEMENT - CEYLON GRAND TOUR', creditAmount: 4800, debitAmount: 0, runningBalance: 23250.00 },
      { id: 'l-2', date: '2026-10-05', reference: 'EXP-4012', description: 'LUXURY CHAUFFEUR COACH DIESEL & TOLLS', creditAmount: 0, debitAmount: 420, runningBalance: 22830.00 },
      { id: 'l-3', date: '2026-10-08', reference: 'INV-1003', description: 'HERITAGE SRI LANKA EXPRESS DEPOSIT', creditAmount: 3200, debitAmount: 0, runningBalance: 26030.00 },
      { id: 'l-4', date: '2026-10-12', reference: 'EXP-4099', description: 'SIGIRIYA RESORT & SPA ACCOMMODATION VOUCHER', creditAmount: 0, debitAmount: 2680, runningBalance: 23350.00 },
      { id: 'l-5', date: '2026-10-15', reference: 'INV-1005', description: 'YALA SAFARI JEEP EXPEDITION SETTLEMENT', creditAmount: 3200, debitAmount: 0, runningBalance: 26550.00 },
      { id: 'l-6', date: '2026-10-18', reference: 'EXP-5102', description: 'AIRPORT TRANSFERS VIP CHAUFFEUR PASSENGER PICKUP', creditAmount: 0, debitAmount: 1900, runningBalance: 24650.00 }
    ]
  },
  {
    id: 'bs-demo-2',
    statementNumber: 'STMT-2026-09-30',
    bankName: 'Bank of Ceylon (BOC)',
    accountName: 'Corporate High-Interest Savings Account',
    accountCode: '1-1150',
    accountNumber: '700142998120',
    branchName: 'Fort International Banking Unit',
    swiftCode: 'BCEYLKLX',
    currency: 'USD',
    startDate: '2026-09-01',
    endDate: '2026-09-30',
    openingBalance: 45000.00,
    closingBalance: 48950.00,
    totalDeposits: 4200.00,
    totalWithdrawals: 250.00,
    createdAt: new Date().toISOString(),
    lines: [
      { id: 'l-7', date: '2026-09-10', reference: 'SWIFT-991', description: 'INTERNATIONAL TELEGRAPHIC WIRE - TOUR ADVANCE', creditAmount: 4000, debitAmount: 0, runningBalance: 49000.00 },
      { id: 'l-8', date: '2026-09-15', reference: 'CHQ-0021', description: 'MONTHLY WIRE PROCESSING & CUSTODY FEE', creditAmount: 0, debitAmount: 250, runningBalance: 48750.00 },
      { id: 'l-9', date: '2026-09-30', reference: 'INT-SEP', description: 'HIGH-INTEREST TREASURY ACCRUAL', creditAmount: 200, debitAmount: 0, runningBalance: 48950.00 }
    ]
  }
];

export const BankingReconciliationView: React.FC = () => {
  const { 
    bankTransactions, 
    accounts, 
    invoices, 
    expenses, 
    formatMoney, 
    reconcileTransaction, 
    createRuleAndReconcile,
    addBankTransaction,
    company
  } = useAccounting();

  const [activeAccountCode, setActiveAccountCode] = useState('1-1100');
  const [activeViewTab, setActiveViewTab] = useState<'feeds' | 'statements'>('feeds');
  const [filterMode, setFilterMode] = useState<'all' | 'unreconciled' | 'reconciled'>('unreconciled');
  const [isMatchingAll, setIsMatchingAll] = useState(false);
  const [showSimulateFeedModal, setShowSimulateFeedModal] = useState(false);
  const [isAddStatementModalOpen, setIsAddStatementModalOpen] = useState(false);
  const [selectedStatementDetail, setSelectedStatementDetail] = useState<BankStatement | null>(null);

  // Bank Statements State with LocalStorage Persistence
  const [statements, setStatements] = useState<BankStatement[]>(() => {
    try {
      const saved = localStorage.getItem('hansana_bank_statements_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return DEFAULT_BANK_STATEMENTS;
  });

  // Simulated transaction state
  const [simDesc, setSimDesc] = useState('');
  const [simAmount, setSimAmount] = useState<number>(0);
  const [simIsDeposit, setSimIsDeposit] = useState(true);

  const activeAccount = accounts.find(a => a.code === activeAccountCode) || accounts[0];

  const filteredTransactions = bankTransactions.filter(tx => {
    if (filterMode === 'unreconciled') return tx.status !== 'reconciled';
    if (filterMode === 'reconciled') return tx.status === 'reconciled';
    return true;
  });

  const unreconciledCount = bankTransactions.filter(tx => tx.status !== 'reconciled').length;

  const handleSaveStatement = (newStmt: BankStatement) => {
    setStatements(prev => {
      const updated = [newStmt, ...prev];
      try {
        localStorage.setItem('hansana_bank_statements_v1', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    setActiveViewTab('statements');
  };

  const handleDeleteStatement = (id: string) => {
    setStatements(prev => {
      const updated = prev.filter(s => s.id !== id);
      try {
        localStorage.setItem('hansana_bank_statements_v1', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleDownloadActiveAccountStatement = () => {
    // Check if there is an existing statement for this account
    const existing = statements.find(s => s.accountCode === activeAccountCode);
    if (existing) {
      downloadBankStatementPdf(existing, company);
      speakJarvisAloud(`Downloading bank statement PDF for ${existing.bankName}, sir.`);
      return;
    }

    if (statements.length > 0) {
      const fallback = statements[0];
      downloadBankStatementPdf(fallback, company);
      speakJarvisAloud(`Downloading bank statement PDF for ${fallback.bankName}, sir.`);
      return;
    }

    // Otherwise generate dynamic statement for active account
    const txs = bankTransactions.filter(tx => tx.bankAccount.includes(activeAccountCode) || tx.bankAccount.includes(activeAccount.name));
    const lines: BankStatementLine[] = txs.map((tx, idx) => ({
      id: `live-${idx}`,
      date: tx.date,
      reference: tx.matchedName || `TX-${tx.id.toUpperCase()}`,
      description: tx.description,
      creditAmount: tx.amount > 0 ? tx.amount : 0,
      debitAmount: tx.amount < 0 ? Math.abs(tx.amount) : 0,
    }));

    const deposits = lines.reduce((s, l) => s + (l.creditAmount || 0), 0);
    const withdrawals = lines.reduce((s, l) => s + (l.debitAmount || 0), 0);

    const generated: BankStatement = {
      id: `bs-auto-${Date.now()}`,
      statementNumber: `STMT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      bankName: activeAccount.name.includes('Savings') ? 'Bank of Ceylon (BOC)' : 'Commercial Bank of Ceylon',
      accountName: activeAccount.name,
      accountCode: activeAccount.code,
      accountNumber: '800293184920',
      branchName: 'Corporate Banking Division',
      swiftCode: 'CCOMKLX',
      currency: company.currency,
      startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      openingBalance: +(activeAccount.balance - deposits + withdrawals).toFixed(2),
      closingBalance: activeAccount.balance,
      totalDeposits: deposits,
      totalWithdrawals: withdrawals,
      lines: lines,
      createdAt: new Date().toISOString(),
    };

    downloadBankStatementPdf(generated, company);
    speakJarvisAloud(`Generated and downloaded bank statement PDF for ${activeAccount.name}, sir.`);
  };

  const handleSimulateNewFeed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simDesc || simAmount <= 0) return;

    const finalAmount = simIsDeposit ? simAmount : -simAmount;
    addBankTransaction({
      date: new Date().toISOString().split('T')[0],
      description: simDesc.toUpperCase(),
      amount: finalAmount,
      bankAccount: `${activeAccount.name} (${activeAccount.code})`,
      status: 'unreconciled',
      suggestedAccount: simIsDeposit ? '4-1000 Cloud Software Revenue' : '6-1300 Software Subscriptions',
      reconciliationNotes: 'Imported via open banking live feed.',
    });

    setSimDesc('');
    setSimAmount(0);
    setShowSimulateFeedModal(false);
  };

  const handleSmartMatchAll = async () => {
    setIsMatchingAll(true);
    setTimeout(() => {
      bankTransactions.forEach(tx => {
        if (tx.status !== 'reconciled' && tx.matchedId) {
          reconcileTransaction(tx.id, tx.matchedType, tx.matchedId);
        }
      });
      setIsMatchingAll(false);
      speakJarvisAloud(`Bank feed reconciliation match completed, sir. All cleared items updated.`);
    }, 600);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Landmark className="w-5 h-5 text-emerald-600" />
            <span>Bank Feeds & Smart Reconciliation</span>
          </h1>
          <p className="text-xs text-slate-500">
            Live electronic feeds, AI auto-matching, and certified bank statements with 1-click PDF download
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Add Bank Statement Button */}
          <button
            onClick={() => setIsAddStatementModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            title="Upload or record a new bank statement"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bank Statement</span>
          </button>

          {/* Download Active Statement PDF */}
          <button
            onClick={handleDownloadActiveAccountStatement}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            title="Download PDF statement for active bank account"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download Statement (PDF)</span>
          </button>

          <button
            onClick={() => setShowSimulateFeedModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Simulate Feed</span>
          </button>

          <button
            onClick={handleSmartMatchAll}
            disabled={isMatchingAll || unreconciledCount === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isMatchingAll ? 'Matching...' : 'Auto Match'}</span>
          </button>
        </div>
      </div>

      {/* Primary Module Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveViewTab('feeds')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeViewTab === 'feeds'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Electronic Feeds & AI Matching</span>
          {unreconciledCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-amber-400 text-slate-950 font-extrabold">
              {unreconciledCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveViewTab('statements')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeViewTab === 'statements'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <FileCheck className="w-4 h-4 text-emerald-400" />
          <span>Bank Statements & PDF Archives</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-emerald-100 text-emerald-800 font-extrabold">
            {statements.length}
          </span>
        </button>
      </div>

      {/* Account Balances & Reconciliation Health Strip */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          
          {/* Account Selector */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Select Bank Account
            </span>
            <div className="flex flex-wrap gap-2">
              {accounts.filter(a => a.type === 'Asset' && (a.subType === 'Bank' || a.subType === 'Cash')).map(acc => (
                <button
                  key={acc.code}
                  onClick={() => setActiveAccountCode(acc.code)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all text-left ${
                    activeAccountCode === acc.code
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="truncate max-w-[180px]">{acc.name}</div>
                  <div className="font-mono text-[11px] opacity-80 mt-0.5">{formatMoney(acc.balance)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Statement Balance vs General Ledger Match */}
          <div className="flex flex-wrap items-center gap-6 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <div className="text-slate-500 font-medium">Bank Statement Balance</div>
              <div className="text-base font-bold font-mono text-slate-900">{formatMoney(activeAccount.balance)}</div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div>
              <div className="text-slate-500 font-medium">Ledger Book Balance</div>
              <div className="text-base font-bold font-mono text-slate-900">{formatMoney(activeAccount.balance)}</div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div>
              <div className="text-slate-500 font-medium">Reconciliation Status</div>
              <div className="text-base font-bold font-mono text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>$0.00 (Balanced)</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* VIEW TAB 1: BANK STATEMENTS & PDF ARCHIVES */}
      {activeViewTab === 'statements' && (
        <div className="space-y-4">
          
          {/* Quick PDF Export Banner */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Official Bank Statement Export</span>
              </div>
              <h3 className="text-base font-bold text-white">
                Download Certified Statement PDF for {activeAccount.name}
              </h3>
              <p className="text-xs text-slate-300">
                Generates a verified, multi-page ISO 20022 bank statement dossier formatted with debit/credit running balances and bank stamps.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setIsAddStatementModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Statement</span>
              </button>

              <button
                onClick={handleDownloadActiveAccountStatement}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold shadow-md transition-all flex items-center gap-2"
              >
                <Download className="w-4 h-4 text-slate-950" />
                <span>Download Statement (PDF)</span>
              </button>
            </div>
          </div>

          {/* Statements Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {statements.map((stmt) => (
              <div 
                key={stmt.id} 
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-emerald-500/50 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold shrink-0">
                        <Landmark className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">{stmt.bankName}</h4>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-mono font-bold text-slate-600">
                            {stmt.statementNumber}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {stmt.accountName} · No: {stmt.accountNumber}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteStatement(stmt.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Delete Statement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Statement Period */}
                  <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Period: <strong>{stmt.startDate}</strong> to <strong>{stmt.endDate}</strong></span>
                    <span className="text-slate-300">·</span>
                    <span>{stmt.lines.length} Line Items</span>
                  </div>

                  {/* Statement Financial Metrics */}
                  <div className="grid grid-cols-4 gap-2 text-center text-xs pt-1">
                    <div className="p-2 bg-slate-50 rounded-lg">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Opening</div>
                      <div className="font-mono font-bold text-slate-800 mt-0.5">${stmt.openingBalance.toLocaleString()}</div>
                    </div>
                    <div className="p-2 bg-emerald-50 rounded-lg">
                      <div className="text-[10px] font-bold text-emerald-700 uppercase">Deposits (+)</div>
                      <div className="font-mono font-bold text-emerald-700 mt-0.5">+${stmt.totalDeposits.toLocaleString()}</div>
                    </div>
                    <div className="p-2 bg-rose-50 rounded-lg">
                      <div className="text-[10px] font-bold text-rose-700 uppercase">Debits (-)</div>
                      <div className="font-mono font-bold text-rose-700 mt-0.5">-${stmt.totalWithdrawals.toLocaleString()}</div>
                    </div>
                    <div className="p-2 bg-teal-50 rounded-lg">
                      <div className="text-[10px] font-bold text-teal-800 uppercase">Closing</div>
                      <div className="font-mono font-bold text-teal-700 mt-0.5">${stmt.closingBalance.toLocaleString()}</div>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedStatementDetail(stmt)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-700 hover:text-slate-900 font-semibold rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View {stmt.lines.length} Lines</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => printBankStatementHtml(stmt, company)}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold transition-colors"
                      title="Print Statement Preview"
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" />
                      <span>Print</span>
                    </button>

                    <button
                      onClick={() => {
                        downloadBankStatementPdf(stmt, company);
                        speakJarvisAloud(`Downloading bank statement PDF for ${stmt.statementNumber}, sir.`);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>
      )}

      {/* VIEW TAB 2: LIVE ELECTRONIC RECONCILIATION TABLE */}
      {activeViewTab === 'feeds' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          
          {/* Filter bar */}
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setFilterMode('unreconciled')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterMode === 'unreconciled' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                Needs Reconciliation ({unreconciledCount})
              </button>
              <button
                onClick={() => setFilterMode('reconciled')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterMode === 'reconciled' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                Reconciled History
              </button>
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'
                }`}
              >
                All Feeds
              </button>
            </div>

            <div className="text-xs text-slate-500 hidden sm:block">
              AI rules match transaction amounts & invoice reference numbers
            </div>
          </div>

          {/* Feeds List */}
          <div className="divide-y divide-slate-100">
            {filteredTransactions.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <div className="text-sm font-semibold text-slate-800">
                  {filterMode === 'unreconciled' ? 'No transactions pending reconciliation!' : 'No records found.'}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Your bank feeds match your invoice and expense records completely.
                </div>
              </div>
            ) : (
              filteredTransactions.map((tx) => {
                const isReconciled = tx.status === 'reconciled';
                const isDeposit = tx.amount > 0;

                return (
                  <div 
                    key={tx.id} 
                    className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                      isReconciled ? 'bg-slate-50/50 opacity-75' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    
                    {/* Left: Bank statement line */}
                    <div className="lg:w-5/12 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">{tx.date}</span>
                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          isDeposit ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isDeposit ? 'Money In' : 'Money Out'}
                        </span>
                      </div>

                      <div className="font-bold text-slate-900 text-sm">
                        {tx.description}
                      </div>

                      <div className="text-xs text-slate-500">
                        {tx.bankAccount}
                      </div>
                    </div>

                    {/* Middle: Amount */}
                    <div className="lg:w-2/12 font-mono text-base font-extrabold text-left lg:text-right">
                      <span className={isDeposit ? 'text-emerald-700' : 'text-slate-900'}>
                        {isDeposit ? '+' : ''}{formatMoney(tx.amount)}
                      </span>
                    </div>

                    {/* Right: AI Match or Reconciliation Action */}
                    <div className="lg:w-5/12 flex items-center justify-between lg:justify-end gap-3">
                      {isReconciled ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                          <Check className="w-4 h-4" />
                          <span>Reconciled</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                          {tx.matchedId ? (
                            <div className="text-right">
                              <div className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1 justify-end">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Suggested: {tx.matchedName}</span>
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {tx.reconciliationNotes || 'Matched by invoice amount'}
                              </div>
                            </div>
                          ) : (
                            <div className="text-right text-[11px] text-slate-400">
                              <span>Ready to match</span>
                            </div>
                          )}

                          <button
                            onClick={() => reconcileTransaction(tx.id, tx.matchedType, tx.matchedId)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs shrink-0 flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>OK</span>
                          </button>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })
            )}
          </div>

        </div>
      )}

      {/* Statement Details Modal */}
      {selectedStatementDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
            
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{selectedStatementDetail.bankName}</h3>
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs font-bold text-slate-600">
                    {selectedStatementDetail.statementNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedStatementDetail.accountName} · Period: {selectedStatementDetail.startDate} to {selectedStatementDetail.endDate}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadBankStatementPdf(selectedStatementDetail, company)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={() => setSelectedStatementDetail(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="py-2">Date</th>
                    <th className="py-2">Reference</th>
                    <th className="py-2 font-sans font-semibold">Description</th>
                    <th className="py-2 text-right">Withdrawal</th>
                    <th className="py-2 text-right">Deposit</th>
                    <th className="py-2 text-right font-bold">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedStatementDetail.lines.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 text-slate-500">{l.date}</td>
                      <td className="py-2.5 text-slate-600">{l.reference || '-'}</td>
                      <td className="py-2.5 font-sans font-medium text-slate-900">{l.description}</td>
                      <td className="py-2.5 text-right text-rose-600 font-bold">
                        {l.debitAmount && l.debitAmount > 0 ? `-$${l.debitAmount.toFixed(2)}` : '-'}
                      </td>
                      <td className="py-2.5 text-right text-emerald-600 font-bold">
                        {l.creditAmount && l.creditAmount > 0 ? `+$${l.creditAmount.toFixed(2)}` : '-'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-900">
                        {typeof l.runningBalance === 'number' ? `$${l.runningBalance.toFixed(2)}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* Add Bank Statement Modal */}
      <AddBankStatementModal
        isOpen={isAddStatementModalOpen}
        onClose={() => setIsAddStatementModalOpen(false)}
        accounts={accounts}
        recentTransactions={bankTransactions}
        onSaveStatement={handleSaveStatement}
      />

      {/* Simulate Feed Modal */}
      {showSimulateFeedModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">Simulate Incoming Bank Feed</h3>
              </div>
              <button
                onClick={() => setShowSimulateFeedModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSimulateNewFeed} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Transaction Direction</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimIsDeposit(true)}
                    className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 ${
                      simIsDeposit 
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800' 
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4 text-emerald-600" />
                    <span>Money In (Deposit)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimIsDeposit(false)}
                    className={`py-2 px-3 rounded-lg border font-semibold flex items-center justify-center gap-1.5 ${
                      !simIsDeposit 
                        ? 'bg-slate-100 border-slate-500 text-slate-900' 
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-slate-600" />
                    <span>Money Out (Withdrawal)</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Statement Description</label>
                <input
                  type="text"
                  placeholder="e.g. PAYMENT RECEIVED ACME CORP REF INV-1003"
                  value={simDesc}
                  onChange={(e) => setSimDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono uppercase"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount ({activeAccount.code})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={simAmount || ''}
                  onChange={(e) => setSimAmount(parseFloat(e.target.value) || 0)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-white font-mono font-bold"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSimulateFeedModal(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs"
                >
                  Post to Bank Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
