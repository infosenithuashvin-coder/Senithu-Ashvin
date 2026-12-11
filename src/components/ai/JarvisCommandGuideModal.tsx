import React, { useState } from 'react';
import { 
  X, 
  Search, 
  Terminal, 
  DollarSign, 
  FileText, 
  BarChart3, 
  Calendar, 
  Shield, 
  Mic, 
  Play, 
  Sparkles,
  HelpCircle,
  Copy,
  Check
} from 'lucide-react';

interface CommandItem {
  command: string;
  description: string;
  category: 'expenses' | 'invoices' | 'reports' | 'schedule' | 'system';
  example: string;
}

interface JarvisCommandGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCommand: (command: string) => void;
}

const COMMAND_LIST: CommandItem[] = [
  // Expenses
  {
    category: 'expenses',
    command: 'Add expense [amount] for [description]',
    description: 'Instantly records an expense, deducts cash, and posts it to the general ledger.',
    example: 'Add expense 75 for vehicle fuel',
  },
  {
    category: 'expenses',
    command: 'Create expense / New expense',
    description: 'Opens the comprehensive Expense Voucher creation window with multi-currency FX calculator.',
    example: 'Create expense',
  },
  {
    category: 'expenses',
    command: 'Check expenses / Total expenses',
    description: 'Audits total operating expenses and reports pending vouchers awaiting approval.',
    example: 'What are our total expenses?',
  },
  {
    category: 'expenses',
    command: 'Open expenses',
    description: 'Navigates to the Expenses & Vendor bills ledger view.',
    example: 'Open expenses',
  },

  // Invoices
  {
    category: 'invoices',
    command: 'Create invoice / New invoice',
    description: 'Launches the tour invoice generator with line items, tax codes, and draft saving.',
    example: 'Create invoice',
  },
  {
    category: 'invoices',
    command: 'Check customer receivables / Who owes us money',
    description: 'Audits outstanding client balances, overdue aging brackets (1-30, 31-60+ days).',
    example: 'Check customer receivables',
  },
  {
    category: 'invoices',
    command: 'Show unpaid invoices',
    description: 'Summarizes all open customer invoices needing collection.',
    example: 'Show unpaid invoices',
  },
  {
    category: 'invoices',
    command: 'Open invoices',
    description: 'Navigates directly to the Tour Invoices & Billing center.',
    example: 'Open invoices',
  },

  // Reports & Financials
  {
    category: 'reports',
    command: 'Export Master PDF / Master PDF dossier',
    description: 'Opens the enterprise dossier generator to export certified P&L, balance sheets, and audit reports.',
    example: 'Export Master PDF',
  },
  {
    category: 'reports',
    command: 'Download bank statement',
    description: 'Generates and downloads an official Bank Statement PDF for Commercial Bank of Ceylon.',
    example: 'Download bank statement',
  },
  {
    category: 'reports',
    command: 'How much cash do we have? / Cash balance',
    description: 'Reports real-time liquid cash reserves across operating accounts and monthly velocity.',
    example: 'How much cash do we have?',
  },
  {
    category: 'reports',
    command: 'Check tax liability / VAT status',
    description: 'Summarizes accrued GST/VAT clearing liabilities, collections, and claimable input tax.',
    example: 'Check tax liability',
  },
  {
    category: 'reports',
    command: 'Reconciliation status / Bank feed',
    description: 'Checks unreconciled transactions and prompts automated AI matching protocols.',
    example: 'Reconciliation status',
  },
  {
    category: 'reports',
    command: 'Open reports',
    description: 'Navigates to certified financial statements and charts.',
    example: 'Open reports',
  },

  // Daily Schedule & Logistics
  {
    category: 'schedule',
    command: 'What is my schedule today?',
    description: 'Lists all scheduled daily executive engagements, briefings, and client airport pick-ups.',
    example: 'What is my schedule today?',
  },
  {
    category: 'schedule',
    command: 'Move [Meeting Name] to [Time]',
    description: 'Intelligently reschedules appointments and updates itinerary timelines dynamically.',
    example: 'Move Fleet Briefing to 3:00 PM',
  },
  {
    category: 'schedule',
    command: 'Reschedule [Meeting Name] to [Time]',
    description: 'Updates meeting times and syncs with the Daily Schedule Module.',
    example: 'Reschedule Financial Audit to 4:30 PM',
  },
  {
    category: 'schedule',
    command: 'Check upcoming travel itineraries',
    description: 'Inspects active tour bookings, passenger numbers, and guide allocations.',
    example: 'Check upcoming travel itineraries',
  },
  {
    category: 'schedule',
    command: 'Cancel [Meeting Name]',
    description: 'Marks an engagement as cancelled and archives it from active view.',
    example: 'Cancel Driver Training',
  },

  {
    category: 'reports',
    command: 'Morning brief / Good morning Jarvis / Daily summary',
    description: 'Aggregates current cash-on-hand, today\'s total expenses, and fetches the latest USD/LKR rate via reliable finance API for an auditory and visual daily summary.',
    example: 'Morning brief',
  },
  {
    category: 'system',
    command: 'Executive status briefing / Brief me',
    description: 'Delivers full verbal status describing Cash on Hand, Operating Expenses, Today\'s Dollar Rate, and Online Connectivity.',
    example: 'Executive status briefing',
  },
  {
    category: 'reports',
    command: 'What is today\'s dollar rate? / USD rate',
    description: 'Reports the live US Dollar exchange rate against Sri Lankan Rupees (LKR).',
    example: 'What is today\'s dollar rate?',
  },
  {
    category: 'system',
    command: 'Are we online? / Is it online?',
    description: 'Audits network connectivity, live cloud sync, and offline IndexedDB resilience.',
    example: 'Are we online?',
  },
  {
    category: 'system',
    command: 'Enable microphone access / Test mic',
    description: 'Triggers browser microphone permission request and activates audio input sensors.',
    example: 'Enable microphone access',
  },
  {
    category: 'system',
    command: 'Save to IndexedDB / Backup data',
    description: 'Flushes and encrypts all financial ledgers inside browser IndexedDB for offline resilience.',
    example: 'Save to IndexedDB',
  },
  {
    category: 'system',
    command: 'Lock system / Sign out',
    description: 'Re-engages security lockout requiring passcode 1987.',
    example: 'Lock system',
  },
  {
    category: 'system',
    command: 'Change background / Wallpaper settings',
    description: 'Opens custom background wallpaper controls with file upload, presets, opacity, and blur calibration.',
    example: 'Change background',
  },
  {
    category: 'system',
    command: 'Install app / Install web app',
    description: 'Launches the in-software Web App (PWA) installer for 1-click home screen installation and desktop launcher download.',
    example: 'Install app',
  },
  {
    category: 'system',
    command: 'Jarvis / Hey Jarvis',
    description: 'Wake word that prompts J.A.R.V.I.S. for audio command input.',
    example: 'Jarvis',
  },
];

export const JarvisCommandGuideModal: React.FC<JarvisCommandGuideModalProps> = ({
  isOpen,
  onClose,
  onSelectCommand,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const filteredCommands = COMMAND_LIST.filter(cmd => {
    const matchesCategory = selectedCategory === 'all' || cmd.category === selectedCategory;
    const matchesSearch = 
      cmd.command.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cmd.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cmd.example.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopy = async (text: string, idx: number) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const getCategoryBadge = (category: CommandItem['category']) => {
    switch (category) {
      case 'expenses':
        return <span className="px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-600/40 text-[10px] font-mono">Expenses</span>;
      case 'invoices':
        return <span className="px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-600/40 text-[10px] font-mono">Invoices</span>;
      case 'reports':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-600/40 text-[10px] font-mono">Reports & PDF</span>;
      case 'schedule':
        return <span className="px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-600/40 text-[10px] font-mono">Schedule & Tours</span>;
      case 'system':
        return <span className="px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-600/40 text-[10px] font-mono">System</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-60 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-cyan-500/50 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col max-h-[88vh] text-cyan-50 font-mono">
        
        {/* Holographic Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-emerald-400 to-cyan-500 shadow-[0_0_15px_#22d3ee]" />

        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-cyan-900/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-950/90 border border-cyan-400/60 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
              <HelpCircle className="w-5 h-5 text-cyan-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold tracking-wider text-cyan-300 uppercase">
                  J.A.R.V.I.S. Command Guide
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-400">
                  MARK 95 PROTOCOLS
                </span>
              </div>
              <p className="text-[11px] text-cyan-500/80">
                Official voice & text syntax directives for Hansana Tours ERP
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar & Search */}
        <div className="px-6 py-3 bg-slate-900/60 border-b border-cyan-950 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-cyan-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search voice commands (e.g., 'fuel', 'invoice', 'report', 'schedule')..."
              className="w-full text-xs bg-slate-950 text-cyan-200 pl-9 pr-3 py-2 rounded-xl border border-cyan-800/80 focus:outline-hidden focus:border-cyan-400"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
            {[
              { id: 'all', label: 'All Protocols' },
              { id: 'expenses', label: 'Expenses' },
              { id: 'invoices', label: 'Invoices' },
              { id: 'reports', label: 'Reports & PDF' },
              { id: 'schedule', label: 'Schedule' },
              { id: 'system', label: 'System' },
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-cyan-500 text-slate-950 shadow-xs'
                    : 'bg-slate-900 text-cyan-400 hover:bg-cyan-950 border border-cyan-900/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Commands List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {filteredCommands.length === 0 ? (
            <div className="text-center py-10 text-cyan-500/70 text-xs">
              No matching directives found for "{searchQuery}".
            </div>
          ) : (
            filteredCommands.map((item, idx) => (
              <div 
                key={idx}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-cyan-900/70 hover:border-cyan-500/60 transition-all space-y-2 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-cyan-200 font-mono">
                      "{item.command}"
                    </span>
                    {getCategoryBadge(item.category)}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleCopy(item.example, idx)}
                      className="p-1.5 rounded-lg bg-slate-950 hover:bg-cyan-950 border border-cyan-900/70 text-cyan-400 text-xs transition-colors"
                      title="Copy example command"
                    >
                      {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => {
                        onSelectCommand(item.example);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 border border-cyan-400/50 hover:border-cyan-400 text-cyan-300 hover:text-slate-950 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                      title="Run command in J.A.R.V.I.S."
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Execute</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-cyan-400/80 leading-relaxed">
                  {item.description}
                </p>

                <div className="p-2 rounded-lg bg-slate-950/80 border border-cyan-950 flex items-center justify-between text-[11px] text-cyan-300">
                  <span className="text-cyan-500 text-[10px] uppercase tracking-wider">Example:</span>
                  <span className="italic font-bold font-mono">"{item.example}"</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-900/90 border-t border-cyan-950 flex items-center justify-between text-[11px] text-cyan-500">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Say "Jarvis" first or speak naturally into the microphone</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-xs font-bold transition-colors cursor-pointer"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
