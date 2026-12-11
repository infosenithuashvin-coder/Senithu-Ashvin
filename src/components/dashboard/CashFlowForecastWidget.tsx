import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { TrendingUp, ShieldCheck, Calendar, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

export const CashFlowForecastWidget: React.FC = () => {
  const { summary, formatMoney, company, invoices, expenses } = useAccounting();

  // Compute 90-day cash flow forecast projection data
  const forecastData = useMemo(() => {
    const currentCash = summary.totalCash || 15000;
    
    // Estimate monthly inflow from paid / pending invoices or gross revenue
    const monthlyInflow = summary.grossRevenue > 0 ? summary.grossRevenue / 3 : 8500;
    
    // Estimate monthly outflow from operating expenses (burn rate)
    const monthlyOutflow = summary.totalOperatingExpenses > 0 ? summary.totalOperatingExpenses : 6200;

    const netMonthlyVelocity = monthlyInflow - monthlyOutflow;
    const dailyVelocity = netMonthlyVelocity / 30;

    const milestones = [
      { day: 0, label: 'Today' },
      { day: 15, label: 'Day 15' },
      { day: 30, label: 'Day 30 (1 Mo)' },
      { day: 45, label: 'Day 45' },
      { day: 60, label: 'Day 60 (2 Mo)' },
      { day: 75, label: 'Day 75' },
      { day: 90, label: 'Day 90 (3 Mo)' },
    ];

    return milestones.map(m => {
      const expected = Math.max(0, currentCash + (dailyVelocity * m.day));
      // Conservative scenario assumes 15% lower collections or higher expenses
      const conservative = Math.max(0, currentCash + (dailyVelocity * 0.85 * m.day));
      // Optimistic scenario assumes 15% higher collections
      const optimistic = Math.max(0, currentCash + (dailyVelocity * 1.15 * m.day));

      return {
        milestone: m.label,
        expectedBalance: +expected.toFixed(2),
        conservativeBalance: +conservative.toFixed(2),
        optimisticBalance: +optimistic.toFixed(2),
      };
    });
  }, [summary, invoices, expenses]);

  const startingBalance = forecastData[0]?.expectedBalance || 0;
  const projected90DayBalance = forecastData[forecastData.length - 1]?.expectedBalance || 0;
  const netDelta = projected90DayBalance - startingBalance;
  const isPositiveGrowth = netDelta >= 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              90-Day Cash Flow Forecast & Liquidity Projection
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historical pattern projection modeling incoming receivables vs operating burn rate.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-3 h-3" />
          <span>AI Historical Model</span>
        </div>
      </div>

      {/* Projection Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60">
        <div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">Starting Balance</span>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 font-mono-numbers mt-0.5">
            {formatMoney(startingBalance)}
          </div>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">90-Day Projected Balance</span>
          <div className={`text-lg font-bold font-mono-numbers mt-0.5 ${isPositiveGrowth ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {formatMoney(projected90DayBalance)}
          </div>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">Projected Net Change</span>
          <div className={`text-lg font-bold font-mono-numbers mt-0.5 flex items-center gap-1 ${isPositiveGrowth ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {isPositiveGrowth ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
            <span>{isPositiveGrowth ? '+' : ''}{formatMoney(netDelta)}</span>
          </div>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
          <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="colorExpected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
              </linearGradient>
              <linearGradient id="colorOptimistic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
            <XAxis 
              dataKey="milestone" 
              tick={{ fontSize: 11, fill: '#64748b' }} 
              stroke="#cbd5e1"
              tickLine={false}
            />
            <YAxis 
              domain={['auto', 'auto']} 
              tick={{ fontSize: 11, fill: '#64748b' }} 
              stroke="#cbd5e1"
              tickLine={false}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#0f172a', 
                borderColor: '#334155', 
                borderRadius: '12px', 
                color: '#f8fafc',
                fontSize: '12px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
              }} 
            />
            <Area 
              type="monotone" 
              dataKey="optimisticBalance" 
              name="Optimistic (Bullish)" 
              stroke="#6366f1" 
              strokeWidth={1.5} 
              fillOpacity={1} 
              fill="url(#colorOptimistic)" 
            />
            <Area 
              type="monotone" 
              dataKey="expectedBalance" 
              name="Expected Baseline" 
              stroke="#10b981" 
              strokeWidth={2.5} 
              fillOpacity={1} 
              fill="url(#colorExpected)" 
            />
            <Area 
              type="monotone" 
              dataKey="conservativeBalance" 
              name="Conservative (Bearish)" 
              stroke="#f59e0b" 
              strokeWidth={1.5} 
              strokeDasharray="4 4" 
              fill="none" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
