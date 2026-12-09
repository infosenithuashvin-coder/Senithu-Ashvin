import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  DollarSign, 
  ArrowRight, 
  Send,
  Loader2,
  ShieldCheck,
  Calendar,
  Layers
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

interface AIBookkeeperDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTab?: (tab: any) => void;
}

export const AIBookkeeperDrawer: React.FC<AIBookkeeperDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateToTab,
}) => {
  const { 
    insights, 
    isLoadingInsights, 
    refreshAiInsights, 
    summary, 
    formatMoney, 
    invoices, 
    expenses 
  } = useAccounting();

  const [userQuery, setUserQuery] = useState('');
  const [chatLog, setChatLog] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    {
      sender: 'ai',
      text: `Hello! I'm your AI Bookkeeper controller. I continuously audit your general ledger, monitor cash runway, auto-reconcile bank feeds, and calculate GST liabilities. How can I assist you with your books today?`,
    },
  ]);
  const [isAsking, setIsAsking] = useState(false);

  if (!isOpen) return null;

  const quickPrompts = [
    'How much do customers currently owe us?',
    'What is our net GST / tax clearing position?',
    'Which expense category had the highest spend?',
    'What should I prioritize for cashflow this week?',
  ];

  const handleSendPrompt = (promptText: string) => {
    const q = promptText.trim();
    if (!q) return;

    setChatLog(prev => [...prev, { sender: 'user', text: q }]);
    setUserQuery('');
    setIsAsking(true);

    setTimeout(() => {
      let reply = '';
      const lower = q.toLowerCase();

      if (lower.includes('owe') || lower.includes('receivable') || lower.includes('debtor')) {
        reply = `Outstanding customer receivables stand at ${formatMoney(summary.totalReceivables)}. There is ${formatMoney(summary.agedReceivables.days1to30 + summary.agedReceivables.days31to60)} in overdue accounts (e.g. Horizon Financial INV-1002). I recommend sending a 1-click friendly payment reminder.`;
      } else if (lower.includes('gst') || lower.includes('tax')) {
        reply = `Your accrued net tax liability is ${formatMoney(summary.netTaxPayable)} (${formatMoney(summary.taxCollected)} collected on sales minus ${formatMoney(summary.taxPaid)} input credits claimed). This is fully backed by your ${formatMoney(summary.totalCash)} liquid capital reserve.`;
      } else if (lower.includes('highest') || lower.includes('expense') || lower.includes('spend')) {
        reply = `Your top expense outflows this period are Rent & Facilities (${formatMoney(3200)}), Software & Infrastructure (${formatMoney(1770)}), and Hardware Equipment (${formatMoney(2398)}). Total operating outflows are ${formatMoney(summary.totalOperatingExpenses)}.`;
      } else {
        reply = `Based on your live ledger, your operating profit is ${formatMoney(summary.netOperatingIncome)} with a healthy ${summary.grossProfitMargin.toFixed(1)}% gross margin. Your top priorities: 1) Reconcile the remaining ${summary.unreconciledCount} bank feeds, 2) Follow up on overdue invoice INV-1002, 3) Maintain quarterly tax reserves.`;
      }

      setChatLog(prev => [...prev, { sender: 'ai', text: reply }]);
      setIsAsking(false);
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 flex justify-end">
      <div className="bg-slate-900 text-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-800 animate-in slide-in-from-right duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">AI Bookkeeper & CFO Advisory</h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                  Gemini 3.8
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Automated financial control & intelligent advisory</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => refreshAiInsights()}
              disabled={isLoadingInsights}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Refresh Real-Time Insights"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingInsights ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          
          {/* Executive Health Score Banner */}
          <div className="bg-slate-800/90 rounded-2xl p-4 border border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Business Health Index
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-400/20 text-emerald-300 font-bold font-mono">
                  {insights?.healthRating || 'Strong'}
                </span>
              </div>
              <div className="text-2xl font-black font-mono text-emerald-400">
                {insights?.healthScore || 88}<span className="text-xs text-slate-400 font-normal">/100</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {insights?.summary || 'Financial operations are sound with high cash velocity and consistent positive operating cash flow.'}
            </p>

            <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-[11px] text-slate-400">
              <span>Operating Cash: <strong className="text-white font-mono">{formatMoney(summary.totalCash)}</strong></span>
              <span>Aged Debtors: <strong className="text-emerald-400 font-mono">{formatMoney(summary.totalReceivables)}</strong></span>
            </div>
          </div>

          {/* Key Advisory Highlights */}
          {insights?.highlights && (
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ledger Signals & Audit Highlights
              </div>
              <div className="space-y-2">
                {insights.highlights.map((h, i) => (
                  <div key={i} className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/50 space-y-1">
                    <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                      {h.type === 'positive' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      {h.type === 'warning' && <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      {h.type === 'info' && <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                      <span>{h.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">
                      {h.message}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actionable Steps */}
          {insights?.actionableSteps && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Recommended Actions
              </div>
              <div className="space-y-1.5">
                {insights.actionableSteps.map((step, idx) => (
                  <div key={idx} className="p-2.5 bg-slate-800/40 rounded-lg border border-slate-700/40 flex items-start gap-2 text-[11px] text-slate-300">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold font-mono shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive AI Bookkeeper Query Assistant */}
          <div className="space-y-3 pt-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Ask AI Bookkeeper
            </div>

            {/* Quick suggested chips */}
            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendPrompt(p)}
                  className="text-[11px] text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white px-2.5 py-1 rounded-md border border-slate-700 transition-colors text-left"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Chat Transcript */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {chatLog.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl text-[11px] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-emerald-950 text-emerald-200 border border-emerald-800 ml-6'
                      : 'bg-slate-800 text-slate-300 border border-slate-700 mr-6'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
              {isAsking && (
                <div className="p-2 bg-slate-800 text-slate-400 text-[11px] rounded-xl flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>Analyzing ledger data...</span>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt(userQuery);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask anything about your finances or ledger..."
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 text-xs rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!userQuery.trim() || isAsking}
              className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
