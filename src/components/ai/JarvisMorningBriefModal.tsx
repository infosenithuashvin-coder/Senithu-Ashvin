import React, { useState } from 'react';
import { 
  X, 
  Sunrise, 
  DollarSign, 
  Coins, 
  Receipt, 
  Wifi, 
  WifiOff, 
  Volume2, 
  Copy, 
  Check, 
  Plus, 
  FileText, 
  Calendar, 
  TrendingUp, 
  Sparkles, 
  Clock,
  ShieldCheck,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export interface MorningBriefSummary {
  date: string;
  time: string;
  cashOnHand: string;
  totalCashRaw: number;
  todayExpenses: string;
  todayExpensesRaw: number;
  todayExpensesCount: number;
  todayExpenseCategories: { category: string; amount: number; formatted: string }[];
  largestTodayExpense?: { vendor: string; amount: number; formatted: string };
  usdToLkrRate: number;
  dollarRateText: string;
  rateSource: string;
  lastRateUpdated: string;
  isOnline: boolean;
  speechText: string;
}

interface JarvisMorningBriefModalProps {
  isOpen: boolean;
  brief: MorningBriefSummary;
  onClose: () => void;
  onReplaySpeech: () => void;
  onOpenCreateExpense?: () => void;
  onNavigateToInvoices?: () => void;
  onOpenSchedule?: () => void;
}

export const JarvisMorningBriefModal: React.FC<JarvisMorningBriefModalProps> = ({
  isOpen,
  brief,
  onClose,
  onReplaySpeech,
  onOpenCreateExpense,
  onNavigateToInvoices,
  onOpenSchedule,
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleCopySummary = async () => {
    const textToCopy = `*J.A.R.V.I.S. MORNING BRIEF // DAILY EXECUTIVE SUMMARY*
Date: ${brief.date} (${brief.time})
----------------------------------------
• Cash on Hand: ${brief.cashOnHand} (Liquid Operating Reserves)
• Today's Expenses: ${brief.todayExpenses} across ${brief.todayExpensesCount} transaction(s)
${brief.largestTodayExpense ? `  - Largest Today: ${brief.largestTodayExpense.formatted} (${brief.largestTodayExpense.vendor})\n` : ''}• Live USD/LKR Rate: ${brief.dollarRateText}
  - Finance Source: ${brief.rateSource}
• System Connectivity: ${brief.isOnline ? 'ONLINE (Cloud Telemetry)' : 'OFFLINE (Encrypted Local Storage)'}
----------------------------------------
Hansana Tours And Travels PVT LTD · Mark 95 Financial Core`;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-60 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      
      {/* Holographic Arc Reactor Container */}
      <div className="relative w-full max-w-2xl bg-slate-950 border border-amber-500/50 rounded-3xl shadow-[0_0_60px_rgba(245,158,11,0.25)] overflow-hidden flex flex-col max-h-[92vh] text-cyan-50 font-mono">
        
        {/* Holographic Amber/Cyan Scanline Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-cyan-400 to-emerald-400 shadow-[0_0_15px_#f59e0b]" />

        {/* Header HUD */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 via-slate-900 to-cyan-950 border border-amber-400/60 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)]">
              <Sunrise className="w-5 h-5 text-amber-400 animate-pulse" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold tracking-widest text-amber-300 uppercase">
                  MORNING BRIEF // DAILY SUMMARY
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-500/50 text-amber-300 font-bold">
                  AUTONOMOUS HUD
                </span>
              </div>
              <p className="text-[11px] text-cyan-400/80 font-mono flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-cyan-400" />
                <span>{brief.date} · {brief.time}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onReplaySpeech}
              className="p-2 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 transition-colors shadow-xs cursor-pointer"
              title="Replay J.A.R.V.I.S. Speech Aloud"
            >
              <Volume2 className="w-4 h-4 text-cyan-400" />
            </button>

            <button
              onClick={handleCopySummary}
              className={`p-2 rounded-lg border transition-colors shadow-xs cursor-pointer ${
                copied 
                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300' 
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
              title="Copy Summary to Clipboard"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          
          {/* Executive Subtitle Banner */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-cyan-950/40 border border-amber-500/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-amber-200">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Mark 95 Autonomous Daily Aggregation · Hansana Tours & Travels</span>
            </div>
            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
              Centralized Feed
            </span>
          </div>

          {/* 3 Core Required Metrics Grid: Cash on Hand, Today's Total Expenses, Live USD/LKR Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            
            {/* Card 1: Liquid Cash on Hand */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900 to-emerald-950/30 border border-emerald-500/40 hover:border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-emerald-400 font-bold">
                <span className="uppercase tracking-wider">Cash on Hand</span>
                <Coins className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-300 font-mono tracking-tight">
                {brief.cashOnHand}
              </div>
              <div className="text-[10px] text-emerald-500/90 leading-tight">
                Liquid Operating Capital across verified accounts
              </div>
            </div>

            {/* Card 2: Today's Total Expenses */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900 to-amber-950/30 border border-amber-500/40 hover:border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-amber-400 font-bold">
                <span className="uppercase tracking-wider">Today's Expenses</span>
                <Receipt className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-amber-300 font-mono tracking-tight">
                {brief.todayExpenses}
              </div>
              <div className="text-[10px] text-amber-500/90 leading-tight flex items-center justify-between">
                <span>{brief.todayExpensesCount} Voucher{brief.todayExpensesCount === 1 ? '' : 's'} recorded today</span>
              </div>
            </div>

            {/* Card 3: Latest USD/LKR Rate via Reliable Finance API */}
            <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900 to-cyan-950/30 border border-cyan-500/40 hover:border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-cyan-400 font-bold">
                <span className="uppercase tracking-wider">Today's Dollar Rate</span>
                <DollarSign className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-xl sm:text-2xl font-black text-cyan-200 font-mono tracking-tight">
                Rs. {brief.usdToLkrRate.toFixed(2)}
              </div>
              <div className="text-[10px] text-cyan-400/80 leading-tight">
                1 USD = {brief.usdToLkrRate.toFixed(2)} LKR
              </div>
            </div>

          </div>

          {/* Secondary Details: Rate Source & Online Status Bar */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-cyan-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span className="text-cyan-400/90 font-bold">Finance API Source:</span>
              <span className="text-cyan-200">{brief.rateSource}</span>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {brief.isOnline ? (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-500/50 text-emerald-300">
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="font-bold">SYSTEM ONLINE</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-950 border border-amber-500/50 text-amber-300">
                  <WifiOff className="w-3 h-3 text-amber-400" />
                  <span className="font-bold">OFFLINE SAFE (INDEXEDDB)</span>
                </div>
              )}
            </div>
          </div>

          {/* Today's Expense Breakdown & Highest Outflow Section */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-900/80 space-y-3">
            <div className="flex items-center justify-between border-b border-cyan-900/70 pb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-cyan-200 uppercase tracking-wider">
                  Today's Outflow & Category Allocations
                </h4>
              </div>
              <span className="text-[10px] text-cyan-500">
                {brief.todayExpensesCount} active line items
              </span>
            </div>

            {brief.todayExpenseCategories.length > 0 ? (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {brief.todayExpenseCategories.map((cat, idx) => (
                    <div 
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950 border border-cyan-900/50 flex items-center justify-between text-xs"
                    >
                      <span className="text-cyan-300 font-bold truncate mr-2">{cat.category}</span>
                      <span className="text-amber-300 font-extrabold shrink-0">{cat.formatted}</span>
                    </div>
                  ))}
                </div>

                {brief.largestTodayExpense && (
                  <div className="mt-2 p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/40 flex items-center justify-between text-xs text-amber-200">
                    <span className="text-[11px] font-bold">Largest Single Expenditure Today:</span>
                    <span className="font-extrabold text-amber-300">
                      {brief.largestTodayExpense.formatted} ({brief.largestTodayExpense.vendor})
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-4 text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                <div className="text-xs text-emerald-300 font-bold">
                  Zero Outflows Recorded Today
                </div>
                <div className="text-[11px] text-cyan-500">
                  Cash reserves remain fully preserved. All systems nominal.
                </div>
              </div>
            )}
          </div>

          {/* J.A.R.V.I.S. Audio Speech Delivery Transcript */}
          <div className="p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/40 space-y-2">
            <div className="flex items-center justify-between text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
              <div className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Auditory Briefing Transcript</span>
              </div>
              <button
                onClick={onReplaySpeech}
                className="text-cyan-300 hover:text-white underline cursor-pointer"
              >
                Replay Audio
              </button>
            </div>
            <p className="text-xs text-cyan-200 leading-relaxed italic">
              "{brief.speechText}"
            </p>
          </div>

          {/* Quick Financial Directives Action Bar */}
          <div className="space-y-2 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-500">
              Immediate Executive Actions
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={onOpenCreateExpense}
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-amber-950/80 border border-amber-500/50 text-amber-300 hover:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Expense</span>
              </button>

              <button
                onClick={onNavigateToInvoices}
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 hover:text-cyan-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Tour Invoices</span>
              </button>

              <button
                onClick={onOpenSchedule}
                className="p-2.5 rounded-xl bg-slate-900 hover:bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 hover:text-cyan-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Daily Schedule</span>
              </button>

              <button
                onClick={handleCopySummary}
                className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
              </button>
            </div>
          </div>

        </div>

        {/* Footer HUD */}
        <div className="px-6 py-3 bg-slate-900/90 border-t border-amber-500/30 flex items-center justify-between text-[10px] text-cyan-500/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>EXECUTIVE BRIEF COMPLETE · ALL MARK 95 REPORTERS NOMINAL</span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-700 text-slate-300 text-xs transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>

      </div>

    </div>
  );
};
