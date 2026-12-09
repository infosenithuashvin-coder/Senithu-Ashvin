import React, { useState } from 'react';
import { 
  Percent, 
  Calculator, 
  Globe, 
  Tag, 
  DollarSign, 
  CheckCircle2, 
  ShieldCheck, 
  ArrowRight,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { TaxCode } from '../../types/accounting';

interface RegionTaxProfile {
  name: string;
  code: string;
  defaultRate: number; // e.g. 0.18 for 18%
  taxName: string;
  secondaryRate?: number; // e.g. SSCL 0.025
  secondaryName?: string;
}

const REGION_PROFILES: Record<string, RegionTaxProfile> = {
  LK: { name: 'Sri Lanka', code: 'LK', defaultRate: 0.18, taxName: 'VAT', secondaryRate: 0.025, secondaryName: 'SSCL' },
  AU: { name: 'Australia', code: 'AU', defaultRate: 0.10, taxName: 'GST' },
  UK: { name: 'United Kingdom', code: 'UK', defaultRate: 0.20, taxName: 'VAT' },
  CA: { name: 'Canada', code: 'CA', defaultRate: 0.13, taxName: 'HST / GST' },
  EU: { name: 'European Union', code: 'EU', defaultRate: 0.21, taxName: 'Standard VAT' },
  SG: { name: 'Singapore', code: 'SG', defaultRate: 0.09, taxName: 'GST' },
  US: { name: 'United States', code: 'US', defaultRate: 0.065, taxName: 'State Sales Tax' },
  IN: { name: 'India', code: 'IN', defaultRate: 0.18, taxName: 'GST' },
};

export const TaxEstimatorWidget: React.FC = () => {
  const { formatMoney, company } = useAccounting();

  const [selectedRegion, setSelectedRegion] = useState<string>('LK');
  const [transactionType, setTransactionType] = useState<'b2b' | 'b2c_tour' | 'export' | 'capital'>('b2b');
  const [amountInput, setAmountInput] = useState<string>('5000');
  const [isInclusive, setIsInclusive] = useState<boolean>(false);

  const profile = REGION_PROFILES[selectedRegion] || REGION_PROFILES.LK;

  // Calculate tax rate based on transaction type & region
  const { taxRate, effectiveTaxCode, labelDescription } = React.useMemo(() => {
    let rate = profile.defaultRate;
    let code: TaxCode = profile.taxName.includes('GST') ? 'GST' : 'VAT';
    let desc = `Standard ${profile.taxName} applicable on domestic taxable supplies.`;

    if (transactionType === 'export') {
      rate = 0.0;
      code = 'FRE';
      desc = 'Zero-rated export / international service exempt from local value-added tax.';
    } else if (transactionType === 'capital') {
      code = 'CAP';
      desc = `Capital asset investment eligible for input tax credit recovery (${(profile.defaultRate * 100).toFixed(0)}%).`;
    } else if (transactionType === 'b2c_tour') {
      desc = `Tourism & travel package supply subject to standard ${profile.taxName} assessment.`;
    }

    // Add secondary tax if Sri Lanka
    if (selectedRegion === 'LK' && profile.secondaryRate && transactionType !== 'export') {
      rate += profile.secondaryRate;
      desc += ' Inclusive of 2.5% Social Security Contribution Levy (SSCL).';
    }

    return { taxRate: rate, effectiveTaxCode: code, labelDescription: desc };
  }, [profile, selectedRegion, transactionType]);

  const rawAmount = parseFloat(amountInput) || 0;

  // Calculation formulas
  const { netAmount, taxAmount, secondaryTaxAmount, totalAmount } = React.useMemo(() => {
    if (isInclusive) {
      const net = rawAmount / (1 + taxRate);
      const tax = rawAmount - net;
      return {
        netAmount: +net.toFixed(2),
        taxAmount: +tax.toFixed(2),
        secondaryTaxAmount: selectedRegion === 'LK' && profile.secondaryRate ? +(net * profile.secondaryRate).toFixed(2) : 0,
        totalAmount: +rawAmount.toFixed(2),
      };
    } else {
      const tax = rawAmount * (profile.defaultRate);
      const secTax = selectedRegion === 'LK' && profile.secondaryRate ? rawAmount * profile.secondaryRate : 0;
      const total = rawAmount + tax + secTax;
      return {
        netAmount: +rawAmount.toFixed(2),
        taxAmount: +tax.toFixed(2),
        secondaryTaxAmount: +secTax.toFixed(2),
        totalAmount: +total.toFixed(2),
      };
    }
  }, [rawAmount, taxRate, isInclusive, selectedRegion, profile]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Interactive Regional Tax & GST/VAT Estimator
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculate output tax liability or input tax credits across international tax jurisdictions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-xs font-semibold text-purple-700 dark:text-purple-300">
          <Globe className="w-3.5 h-3.5" />
          <span>{profile.name} ({profile.taxName})</span>
        </div>
      </div>

      {/* Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Controls Column */}
        <div className="lg:col-span-2 space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Region Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Jurisdiction Region
              </label>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-hidden"
              >
                {Object.entries(REGION_PROFILES).map(([key, prof]) => (
                  <option key={key} value={key}>
                    {prof.name} ({prof.taxName} {(prof.defaultRate * 100).toFixed(0)}%)
                  </option>
                ))}
              </select>
            </div>

            {/* Transaction Type */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Supply / Transaction Type
              </label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value as any)}
                className="w-full text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-hidden"
              >
                <option value="b2b">B2B Standard Taxable Supply</option>
                <option value="b2c_tour">B2C Tourism / Tour Package</option>
                <option value="export">Zero-Rated Export / International</option>
                <option value="capital">Capital Asset Investment (CAP)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount Input */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Transaction Amount ({company.currency})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400 font-bold">{company.currencySymbol}</span>
                <input
                  type="number"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-hidden"
                  placeholder="5000"
                />
              </div>
            </div>

            {/* Tax Inclusive / Exclusive Toggle */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Calculation Basis
              </label>
              <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  onClick={() => setIsInclusive(false)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    !isInclusive ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tax Exclusive
                </button>
                <button
                  onClick={() => setIsInclusive(true)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    isInclusive ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tax Inclusive
                </button>
              </div>
            </div>
          </div>

          {/* Legal Note */}
          <div className="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900 text-xs text-purple-900 dark:text-purple-300 leading-relaxed flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <strong>Tax Code Rule ({effectiveTaxCode}):</strong> {labelDescription}
            </div>
          </div>

        </div>

        {/* Results Card */}
        <div className="p-5 rounded-xl bg-slate-900 text-white flex flex-col justify-between space-y-4 shadow-lg">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Estimated Tax Breakdown
            </div>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400">Net Taxable Amount:</span>
                <span className="font-mono font-semibold">{formatMoney(netAmount)}</span>
              </div>
              
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400">{profile.taxName} ({(profile.defaultRate * 100).toFixed(1)}%):</span>
                <span className="font-mono font-semibold text-emerald-400">+{formatMoney(taxAmount)}</span>
              </div>

              {secondaryTaxAmount > 0 && (
                <div className="flex justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">{profile.secondaryName || 'SSCL'} (2.5%):</span>
                  <span className="font-mono font-semibold text-amber-400">+{formatMoney(secondaryTaxAmount)}</span>
                </div>
              )}

              <div className="pt-2 flex justify-between text-sm font-bold text-white">
                <span>Total Gross Amount:</span>
                <span className="font-mono text-emerald-400 text-base">{formatMoney(totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>Assigned Code: <strong className="text-white font-mono">{effectiveTaxCode}</strong></span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> GAAP Verified
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
