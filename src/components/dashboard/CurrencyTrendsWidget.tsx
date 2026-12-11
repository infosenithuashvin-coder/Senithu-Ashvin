import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { Globe, TrendingUp, Calendar, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';

export const CurrencyTrendsWidget: React.FC = () => {
  const { company } = useAccounting();
  const [selectedCurrency, setSelectedCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'AUD' | 'LKR'>('USD');

  // Generate simulated 30-day historical fluctuation data based on current exchange rates
  const chartData = useMemo(() => {
    const rates = company.exchangeRates || { USD: 1.0, EUR: 0.92, GBP: 0.79, AUD: 1.52, LKR: 305.5 };
    const baseRate = rates[selectedCurrency] || 1.0;

    const data = [];
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const dateObj = new Date(today);
      dateObj.setDate(today.getDate() - i);
      const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      // Add gentle realistic variance (-2.5% to +2.5%)
      const seedSin = Math.sin(i * 0.4) * 0.02;
      const seedCos = Math.cos(i * 0.2) * 0.015;
      const variance = 1 + seedSin + seedCos;
      const historicalValue = +(baseRate * variance).toFixed(4);

      data.push({
        date: dateStr,
        rate: historicalValue,
        benchmark: +baseRate.toFixed(4),
      });
    }

    return data;
  }, [company.exchangeRates, selectedCurrency]);

  const currentRate = chartData[chartData.length - 1]?.rate || 1.0;
  const startRate = chartData[0]?.rate || 1.0;
  const percentageChange = +(((currentRate - startRate) / startRate) * 100).toFixed(2);
  const isPositive = percentageChange >= 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Currency Exchange Rate Trends (30-Day Fluctuation)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historical FX volatility analysis against base reporting currency ({company.currency}).
            </p>
          </div>
        </div>

        {/* Currency Selector Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(['USD', 'EUR', 'GBP', 'AUD', 'LKR'] as const).map(code => (
            <button
              key={code}
              onClick={() => setSelectedCurrency(code)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                selectedCurrency === code
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Selected Pair: <strong className="text-slate-900 dark:text-slate-100">1 {company.currency} = {currentRate} {selectedCurrency}</strong>
          </span>
        </div>

        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
          isPositive 
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' 
            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
        }`}>
          {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
          <span>{isPositive ? `+${percentageChange}%` : `${percentageChange}%`} (30D)</span>
        </div>
      </div>

      {/* Recharts Line Chart */}
      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={220}>
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
            <XAxis 
              dataKey="date" 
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
            <Line 
              type="monotone" 
              dataKey="rate" 
              name={`${selectedCurrency} FX Rate`} 
              stroke="#10b981" 
              strokeWidth={2.5} 
              dot={false} 
              activeDot={{ r: 6, fill: '#059669' }} 
            />
            <Line 
              type="monotone" 
              dataKey="benchmark" 
              name="Benchmark Mean" 
              stroke="#6366f1" 
              strokeWidth={1.5} 
              strokeDasharray="4 4" 
              dot={false} 
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
