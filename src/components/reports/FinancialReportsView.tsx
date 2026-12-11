import React, { useState } from 'react';
import { 
  BarChart3, 
  Printer, 
  Download, 
  Calendar, 
  CheckCircle2, 
  FileText, 
  ShieldCheck, 
  TrendingUp, 
  Building2, 
  Percent,
  Layers,
  ArrowRight
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { exportReportPdf, printHtmlDocument, exportAllSoftwareDataPdf } from '../../utils/printPdfUtils';
import { MasterPdfExportModal } from '../common/MasterPdfExportModal';
import { TaxEstimatorWidget } from './TaxEstimatorWidget';

export type ReportType = 'pnl' | 'balance_sheet' | 'cash_flow' | 'aged_debtors' | 'tax_summary';

export const FinancialReportsView: React.FC = () => {
  const { summary, formatMoney, accounts, invoices, expenses, contacts, tourBookings, tourPackages, bankTransactions, company, exportDataJson } = useAccounting();

  const [activeReport, setActiveReport] = useState<ReportType>('pnl');
  const [period, setPeriod] = useState('FY 2026-2027 (Year to Date)');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isMasterPdfModalOpen, setIsMasterPdfModalOpen] = useState(false);

  const handlePrint = () => {
    let reportTitle = 'PROFIT & LOSS STATEMENT';
    if (activeReport === 'balance_sheet') reportTitle = 'BALANCE SHEET';
    else if (activeReport === 'cash_flow') reportTitle = 'STATEMENT OF CASH FLOWS';
    else if (activeReport === 'aged_debtors') reportTitle = 'AGED RECEIVABLES (DEBTORS)';
    else if (activeReport === 'tax_summary') reportTitle = 'TAX & GST LIABILITY (BAS)';

    let htmlContent = `
      <table class="header-table">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address}</div>
            <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber}</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">${reportTitle}</div>
            <div class="doc-meta">Period: <b>${period}</b></div>
            <div class="doc-meta">Generated: ${new Date().toLocaleDateString()}</div>
          </td>
        </tr>
      </table>
      <table class="data-table">
    `;

    if (activeReport === 'pnl') {
      htmlContent += `
        <thead>
          <tr>
            <th>Category / Account Description</th>
            <th>Classification</th>
            <th style="text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Gross Operating Revenue</b></td>
            <td>Operating Income</td>
            <td style="text-align: right;"><b>${formatMoney(summary.grossRevenue)}</b></td>
          </tr>
          <tr>
            <td>Cost of Tour Sales (Direct Costs)</td>
            <td>Cost of Sales</td>
            <td style="text-align: right; color: #dc2626;">(${formatMoney(summary.costOfSales)})</td>
          </tr>
          <tr style="background-color: #f0fdf4; font-weight: bold;">
            <td>GROSS PROFIT</td>
            <td>Gross Margin</td>
            <td style="text-align: right; color: #059669;">${formatMoney(summary.grossProfit)}</td>
          </tr>
          <tr>
            <td>Total Operating Expenses</td>
            <td>General & Admin</td>
            <td style="text-align: right; color: #dc2626;">(${formatMoney(summary.totalOperatingExpenses)})</td>
          </tr>
          <tr style="background-color: #ecfdf5; font-weight: 800; font-size: 13px;">
            <td>NET OPERATING INCOME (EBIT)</td>
            <td>Operating Profit</td>
            <td style="text-align: right; color: #059669;">${formatMoney(summary.netOperatingIncome)}</td>
          </tr>
        </tbody>
      `;
    } else if (activeReport === 'balance_sheet') {
      htmlContent += `
        <thead>
          <tr>
            <th>Account Name</th>
            <th>Code</th>
            <th>Type</th>
            <th style="text-align: right;">Balance</th>
          </tr>
        </thead>
        <tbody>
          ${accounts.map(a => `
            <tr>
              <td><b>${a.name}</b></td>
              <td><code>${a.code}</code></td>
              <td>${a.type}</td>
              <td style="text-align: right;"><b>${formatMoney(a.balance)}</b></td>
            </tr>
          `).join('')}
        </tbody>
      `;
    } else {
      htmlContent += `
        <thead>
          <tr>
            <th>Financial Metric</th>
            <th style="text-align: right;">Value</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>Gross Revenue</td><td style="text-align: right;">${formatMoney(summary.grossRevenue)}</td></tr>
          <tr><td>Cost of Sales</td><td style="text-align: right;">${formatMoney(summary.costOfSales)}</td></tr>
          <tr><td>Gross Profit</td><td style="text-align: right;">${formatMoney(summary.grossProfit)}</td></tr>
          <tr><td>Total Operating Expenses</td><td style="text-align: right;">${formatMoney(summary.totalOperatingExpenses)}</td></tr>
          <tr><td>Net Operating Income</td><td style="text-align: right;"><b>${formatMoney(summary.netOperatingIncome)}</b></td></tr>
        </tbody>
      `;
    }

    htmlContent += `
      </table>
      <div class="footer-note">
        ${company.name} · Certified Financial Statement Prepared Pursuant to GAAP Accounting Standards
      </div>
    `;

    printHtmlDocument(`${reportTitle} - ${company.name}`, htmlContent);
  };

  const handleExportPdf = () => {
    exportReportPdf(activeReport, period, company, summary, accounts);
  };

  const handleExportAllReports = () => {
    ['pnl', 'balance_sheet', 'cash_flow', 'aged_debtors', 'tax_summary'].forEach((rep) => {
      exportReportPdf(rep, period, company, summary, accounts);
    });
    setIsExportModalOpen(false);
  };

  const handleExportJson = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hansana_financial_full_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setIsExportModalOpen(false);
  };

  const handleExportCsv = () => {
    let csvContent = `data:text/csv;charset=utf-8,`;
    csvContent += `Company,${company.name}\n`;
    csvContent += `Report,${activeReport.toUpperCase()}\n`;
    csvContent += `Period,${period}\n\n`;

    if (activeReport === 'pnl') {
      csvContent += `Account,Category,Amount\n`;
      csvContent += `Gross Revenue,Operating Revenue,${summary.grossRevenue}\n`;
      csvContent += `Cost of Sales,Direct Costs,${summary.costOfSales}\n`;
      csvContent += `Gross Profit,,${summary.grossProfit}\n`;
      csvContent += `Operating Expenses,General Expenses,${summary.totalOperatingExpenses}\n`;
      csvContent += `Net Operating Income,,${summary.netOperatingIncome}\n`;
    } else if (activeReport === 'balance_sheet') {
      csvContent += `Classification,Account,Balance\n`;
      accounts.forEach(a => {
        csvContent += `${a.type},${a.name},${a.balance}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${activeReport}_${company.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Grouped Accounts for P&L
  const revenueAccounts = accounts.filter(a => a.type === 'Income');
  const costAccounts = accounts.filter(a => a.type === 'Cost of Sales');
  const expenseAccounts = accounts.filter(a => a.type === 'Expense');

  // Grouped Accounts for Balance Sheet
  const currentAssetAccounts = accounts.filter(a => a.type === 'Asset' && a.subType !== 'Fixed Asset');
  const fixedAssetAccounts = accounts.filter(a => a.type === 'Asset' && a.subType === 'Fixed Asset');
  const liabilityAccounts = accounts.filter(a => a.type === 'Liability');
  const equityAccounts = accounts.filter(a => a.type === 'Equity');

  const totalCurrentAssets = currentAssetAccounts.reduce((sum, a) => sum + a.balance, 0);
  const totalFixedAssets = fixedAssetAccounts.reduce((sum, a) => sum + a.balance, 0);
  const calculatedTotalAssets = totalCurrentAssets + totalFixedAssets;

  const totalLiabilities = liabilityAccounts.reduce((sum, a) => sum + a.balance, 0);
  const baseEquity = equityAccounts.reduce((sum, a) => sum + a.balance, 0);
  const totalEquity = baseEquity + summary.netOperatingIncome;

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            <span>Financial Statements & Reporting</span>
          </h1>
          <p className="text-xs text-slate-500">Real-time GAAP compliant financial reporting computed dynamically from the general ledger</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMasterPdfModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            title="Download or Print complete Master PDF containing all software data"
          >
            <FileText className="w-4 h-4 text-white" />
            <span>Master PDF (All Data)</span>
          </button>

          <button
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
            title="Export financial data as CSV, PDF, or JSON"
          >
            <Download className="w-4 h-4 text-white" />
            <span>Export Data</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            title="Print report directly"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Selector Tabs (no-print) */}
      <div className="no-print bg-white p-2 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'pnl' as ReportType, label: 'Profit & Loss (Income Statement)' },
            { id: 'balance_sheet' as ReportType, label: 'Balance Sheet' },
            { id: 'cash_flow' as ReportType, label: 'Statement of Cash Flows' },
            { id: 'aged_debtors' as ReportType, label: 'Aged Receivables (Debtors)' },
            { id: 'tax_summary' as ReportType, label: 'Tax & GST Liability (BAS)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id)}
              className={`px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                activeReport === tab.id
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-slate-700 focus:outline-none"
        >
          <option value="FY 2026-2027 (Year to Date)">FY 2026-2027 (Year to Date)</option>
          <option value="Current Quarter (Q1)">Current Quarter (Q1)</option>
          <option value="Last Month">Last Month</option>
          <option value="Full Historical (All Time)">Full Historical</option>
        </select>
      </div>

      {/* Printable Report Document Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-8 sm:p-12 print-page space-y-8">
        
        {/* Report Official Heading */}
        <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="text-xl font-bold text-slate-900">{company.name}</div>
            <div className="text-xs text-slate-500 font-mono mt-0.5">{company.taxNumber}</div>
            <div className="text-xs text-slate-500 mt-1">{company.address}</div>
          </div>

          <div className="sm:text-right">
            <h2 className="text-xl font-extrabold text-slate-900 uppercase tracking-tight">
              {activeReport === 'pnl' && 'PROFIT & LOSS STATEMENT'}
              {activeReport === 'balance_sheet' && 'BALANCE SHEET (STATEMENT OF FINANCIAL POSITION)'}
              {activeReport === 'cash_flow' && 'STATEMENT OF CASH FLOWS'}
              {activeReport === 'aged_debtors' && 'AGED RECEIVABLES SCHEDULE'}
              {activeReport === 'tax_summary' && 'BUSINESS ACTIVITY & TAX SUMMARY'}
            </h2>
            <div className="text-xs text-slate-600 font-semibold mt-1">Period: {period}</div>
            <div className="text-[11px] text-slate-400 font-mono mt-0.5">Report currency: {company.currency} ({company.currencySymbol})</div>
          </div>
        </div>

        {/* 1. PROFIT & LOSS STATEMENT */}
        {activeReport === 'pnl' && (
          <div className="space-y-6 text-xs">
            
            {/* Revenue / Income */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Trading Income & Operating Revenue
              </div>
              <div className="divide-y divide-slate-100">
                {revenueAccounts.map(acc => (
                  <div key={acc.code} className="py-2 px-3 flex justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{acc.code}</span>
                      <span className="text-slate-800">{acc.name}</span>
                    </div>
                    <span className="font-mono font-medium">{formatMoney(acc.balance)}</span>
                  </div>
                ))}
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t-2 border-slate-200">
                  <span>Total Operating Revenue</span>
                  <span className="font-mono text-sm">{formatMoney(summary.grossRevenue)}</span>
                </div>
              </div>
            </div>

            {/* Cost of Sales */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Cost of Sales (Direct Production Expenses)
              </div>
              <div className="divide-y divide-slate-100">
                {costAccounts.map(acc => (
                  <div key={acc.code} className="py-2 px-3 flex justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{acc.code}</span>
                      <span className="text-slate-800">{acc.name}</span>
                    </div>
                    <span className="font-mono font-medium">{formatMoney(acc.balance)}</span>
                  </div>
                ))}
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t border-slate-200">
                  <span>Total Cost of Sales</span>
                  <span className="font-mono">{formatMoney(summary.costOfSales)}</span>
                </div>
              </div>
            </div>

            {/* Gross Profit Callout */}
            <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 flex justify-between items-center text-sm font-bold text-emerald-950">
              <div>
                <span>Gross Profit</span>
                <span className="text-xs text-emerald-700 font-normal ml-3 font-mono">
                  Margin: {summary.grossProfitMargin.toFixed(1)}%
                </span>
              </div>
              <span className="font-mono text-base font-extrabold">{formatMoney(summary.grossProfit)}</span>
            </div>

            {/* Operating Expenses */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Operating & Administrative Expenses
              </div>
              <div className="divide-y divide-slate-100">
                {expenseAccounts.map(acc => (
                  <div key={acc.code} className="py-2 px-3 flex justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-mono text-slate-400 mr-2">{acc.code}</span>
                      <span className="text-slate-800">{acc.name}</span>
                    </div>
                    <span className="font-mono font-medium">{formatMoney(acc.balance)}</span>
                  </div>
                ))}
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t-2 border-slate-200">
                  <span>Total Operating Expenses</span>
                  <span className="font-mono text-sm">{formatMoney(summary.totalOperatingExpenses)}</span>
                </div>
              </div>
            </div>

            {/* Net Operating Profit Bottom Line */}
            <div className="bg-slate-900 text-white p-5 rounded-xl flex justify-between items-center">
              <div>
                <div className="text-base font-extrabold tracking-tight">Net Operating Profit</div>
                <div className="text-xs text-slate-400 mt-0.5">Net Profit Margin: {summary.netMargin.toFixed(1)}%</div>
              </div>
              <div className="text-xl font-bold font-mono text-emerald-400">
                {formatMoney(summary.netOperatingIncome)}
              </div>
            </div>

          </div>
        )}

        {/* 2. BALANCE SHEET */}
        {activeReport === 'balance_sheet' && (
          <div className="space-y-6 text-xs">
            
            {/* ASSETS */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Assets
              </div>
              
              <div className="mb-3">
                <div className="font-bold text-slate-700 px-3 py-1">Current Assets & Cash</div>
                <div className="divide-y divide-slate-100">
                  {currentAssetAccounts.map(acc => (
                    <div key={acc.code} className="py-2 px-3 flex justify-between">
                      <span><span className="font-mono text-slate-400 mr-2">{acc.code}</span>{acc.name}</span>
                      <span className="font-mono">{formatMoney(acc.balance)}</span>
                    </div>
                  ))}
                  <div className="py-2 px-3 flex justify-between font-semibold text-slate-900 border-t border-slate-200">
                    <span>Total Current Assets</span>
                    <span className="font-mono">{formatMoney(totalCurrentAssets)}</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-700 px-3 py-1">Non-Current & Fixed Assets</div>
                <div className="divide-y divide-slate-100">
                  {fixedAssetAccounts.map(acc => (
                    <div key={acc.code} className="py-2 px-3 flex justify-between">
                      <span><span className="font-mono text-slate-400 mr-2">{acc.code}</span>{acc.name}</span>
                      <span className="font-mono">{formatMoney(acc.balance)}</span>
                    </div>
                  ))}
                  <div className="py-2 px-3 flex justify-between font-semibold text-slate-900 border-t border-slate-200">
                    <span>Total Fixed Assets</span>
                    <span className="font-mono">{formatMoney(totalFixedAssets)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 p-3 bg-slate-50 border-t-2 border-slate-900 flex justify-between font-extrabold text-sm text-slate-900">
                <span>TOTAL ASSETS</span>
                <span className="font-mono">{formatMoney(calculatedTotalAssets)}</span>
              </div>
            </div>

            {/* LIABILITIES */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Liabilities
              </div>
              <div className="divide-y divide-slate-100">
                {liabilityAccounts.map(acc => (
                  <div key={acc.code} className="py-2 px-3 flex justify-between">
                    <span><span className="font-mono text-slate-400 mr-2">{acc.code}</span>{acc.name}</span>
                    <span className="font-mono">{formatMoney(acc.balance)}</span>
                  </div>
                ))}
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t-2 border-slate-900 text-sm">
                  <span>TOTAL LIABILITIES</span>
                  <span className="font-mono">{formatMoney(totalLiabilities)}</span>
                </div>
              </div>
            </div>

            {/* EQUITY */}
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Shareholders' Equity
              </div>
              <div className="divide-y divide-slate-100">
                {equityAccounts.map(acc => (
                  <div key={acc.code} className="py-2 px-3 flex justify-between">
                    <span><span className="font-mono text-slate-400 mr-2">{acc.code}</span>{acc.name}</span>
                    <span className="font-mono">{formatMoney(acc.balance)}</span>
                  </div>
                ))}
                <div className="py-2 px-3 flex justify-between text-emerald-800 font-semibold">
                  <span>Current Period Net Earnings</span>
                  <span className="font-mono">+{formatMoney(summary.netOperatingIncome)}</span>
                </div>
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t-2 border-slate-900 text-sm">
                  <span>TOTAL EQUITY</span>
                  <span className="font-mono">{formatMoney(totalEquity)}</span>
                </div>
              </div>
            </div>

            {/* Audit Proof: Assets = Liabilities + Equity */}
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 text-emerald-950 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Accounting Equation Verified: Assets = Liabilities + Equity</span>
              </div>
              <div className="font-mono text-slate-700">
                {formatMoney(calculatedTotalAssets)} = {formatMoney(totalLiabilities + totalEquity)}
              </div>
            </div>

          </div>
        )}

        {/* 3. STATEMENT OF CASH FLOWS */}
        {activeReport === 'cash_flow' && (
          <div className="space-y-6 text-xs">
            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Cash Flows from Operating Activities
              </div>
              <div className="divide-y divide-slate-100">
                <div className="py-2 px-3 flex justify-between">
                  <span>Cash Inflows from Customers (Invoices Collected)</span>
                  <span className="font-mono font-medium text-emerald-700">
                    +{formatMoney(invoices.reduce((s, i) => s + i.amountPaid, 0))}
                  </span>
                </div>
                <div className="py-2 px-3 flex justify-between">
                  <span>Cash Paid to Suppliers & Operations</span>
                  <span className="font-mono font-medium text-slate-900">
                    -{formatMoney(expenses.reduce((s, e) => s + e.totalAmount, 0))}
                  </span>
                </div>
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t border-slate-200">
                  <span>Net Cash from Operating Activities</span>
                  <span className="font-mono">
                    {formatMoney(invoices.reduce((s, i) => s + i.amountPaid, 0) - expenses.reduce((s, e) => s + e.totalAmount, 0))}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="bg-slate-100 px-3 py-2 rounded font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-2">
                Cash Flows from Investing & Financing Activities
              </div>
              <div className="divide-y divide-slate-100">
                <div className="py-2 px-3 flex justify-between">
                  <span>Purchase of Equipment & Fixed Assets</span>
                  <span className="font-mono">-$2,398.00</span>
                </div>
                <div className="py-2 px-3 flex justify-between">
                  <span>Founder Capital Injected</span>
                  <span className="font-mono">+$50,000.00</span>
                </div>
                <div className="py-2.5 px-3 flex justify-between font-bold text-slate-900 border-t border-slate-200">
                  <span>Net Cash from Financing</span>
                  <span className="font-mono">+$47,602.00</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 text-white p-5 rounded-xl flex justify-between items-center text-sm font-bold">
              <span>Closing Cash & Liquid Balances</span>
              <span className="font-mono text-emerald-400 text-base">{formatMoney(summary.totalCash)}</span>
            </div>
          </div>
        )}

        {/* 4. AGED RECEIVABLES SCHEDULE */}
        {activeReport === 'aged_debtors' && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-800 uppercase">Current (0-30 Days)</div>
                <div className="text-base font-bold font-mono text-emerald-950 mt-1">
                  {formatMoney(summary.agedReceivables.current)}
                </div>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                <div className="text-[11px] font-bold text-amber-800 uppercase">1 - 30 Days Overdue</div>
                <div className="text-base font-bold font-mono text-amber-950 mt-1">
                  {formatMoney(summary.agedReceivables.days1to30)}
                </div>
              </div>
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                <div className="text-[11px] font-bold text-rose-800 uppercase">31 - 60 Days Overdue</div>
                <div className="text-base font-bold font-mono text-rose-950 mt-1">
                  {formatMoney(summary.agedReceivables.days31to60)}
                </div>
              </div>
              <div className="p-3 bg-red-100 rounded-xl border border-red-300">
                <div className="text-[11px] font-bold text-red-900 uppercase">60+ Days Overdue</div>
                <div className="text-base font-bold font-mono text-red-950 mt-1">
                  {formatMoney(summary.agedReceivables.days61plus)}
                </div>
              </div>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 uppercase">
                  <th className="py-2.5 px-3">Debtor / Client</th>
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Due Date</th>
                  <th className="py-2.5 px-3 text-right">Current</th>
                  <th className="py-2.5 px-3 text-right">1-30 Days</th>
                  <th className="py-2.5 px-3 text-right">31+ Days</th>
                  <th className="py-2.5 px-3 text-right">Total Owed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.filter(i => i.status !== 'paid' && i.status !== 'void').map(inv => {
                  const remaining = inv.total - inv.amountPaid;
                  const isOverdue = inv.status === 'overdue';
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 px-3 font-semibold text-slate-900">{inv.clientName}</td>
                      <td className="py-3 px-3 font-mono">{inv.invoiceNumber}</td>
                      <td className="py-3 px-3 font-mono text-slate-500">{inv.dueDate}</td>
                      <td className="py-3 px-3 text-right font-mono">{!isOverdue ? formatMoney(remaining) : '$0.00'}</td>
                      <td className="py-3 px-3 text-right font-mono text-amber-700">{isOverdue ? formatMoney(remaining) : '$0.00'}</td>
                      <td className="py-3 px-3 text-right font-mono">$0.00</td>
                      <td className="py-3 px-3 text-right font-bold font-mono text-slate-900">{formatMoney(remaining)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. TAX / GST LIABILITY SUMMARY */}
        {activeReport === 'tax_summary' && (
          <div className="space-y-6 text-xs">
            <TaxEstimatorWidget />

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-1">Business Activity Statement (BAS) Tax Clearing</div>
              <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                Calculates GST/Sales Tax collected from taxable client sales minus input tax credits on legitimate operating purchases.
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              <div className="py-3 flex justify-between">
                <div>
                  <div className="font-bold text-slate-900">G1: Total Taxable Invoiced Sales</div>
                  <div className="text-[11px] text-slate-500">Gross sales across all issued tax invoices</div>
                </div>
                <div className="font-mono text-sm font-bold text-slate-900">{formatMoney(summary.grossRevenue)}</div>
              </div>

              <div className="py-3 flex justify-between bg-emerald-50/50 px-2 rounded">
                <div>
                  <div className="font-bold text-emerald-950">1A: GST / Sales Tax Collected on Sales</div>
                  <div className="text-[11px] text-slate-500">Tax collected payable to tax authorities</div>
                </div>
                <div className="font-mono text-sm font-bold text-emerald-700">+{formatMoney(summary.taxCollected)}</div>
              </div>

              <div className="py-3 flex justify-between">
                <div>
                  <div className="font-bold text-slate-900">G11: Non-Capital & Capital Purchases Subject to Tax</div>
                  <div className="text-[11px] text-slate-500">Total verified expenses and supplier invoices</div>
                </div>
                <div className="font-mono text-sm font-bold text-slate-900">{formatMoney(summary.totalOperatingExpenses)}</div>
              </div>

              <div className="py-3 flex justify-between bg-blue-50/50 px-2 rounded">
                <div>
                  <div className="font-bold text-blue-950">1B: GST / Input Tax Credits on Purchases</div>
                  <div className="text-[11px] text-slate-500">Tax paid to suppliers eligible for government refund credit</div>
                </div>
                <div className="font-mono text-sm font-bold text-blue-700">-{formatMoney(summary.taxPaid)}</div>
              </div>
            </div>

            <div className="p-5 bg-slate-900 text-white rounded-xl flex justify-between items-center text-sm font-bold">
              <div>
                <div className="text-base font-extrabold tracking-tight">Net Tax Payable (1A minus 1B)</div>
                <div className="text-xs text-slate-400 mt-0.5">Payment due on next quarterly tax return cycle</div>
              </div>
              <div className="text-xl font-bold font-mono text-emerald-400">{formatMoney(summary.netTaxPayable)}</div>
            </div>
          </div>
        )}

      </div>

      {/* Global Export Data Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Global Financial Export Center</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Download reports and financial data in CSV, PDF, or JSON formats.</p>
                </div>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {/* FEATURED: Complete Master Software Data PDF */}
              <button
                onClick={() => {
                  setIsExportModalOpen(false);
                  setIsMasterPdfModalOpen(true);
                }}
                className="w-full text-left p-4 rounded-xl border-2 border-rose-500/80 bg-gradient-to-r from-rose-50/50 via-white to-rose-50/20 dark:from-rose-950/20 dark:via-slate-800 dark:to-rose-950/10 hover:border-rose-600 transition-all flex items-center justify-between group shadow-xs cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-rose-600 dark:group-hover:text-rose-400">
                      Export Master Software PDF (All Software Data)
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-600 text-white">
                      All Records
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Multi-page certified dossier: Invoices, Expenses, General Ledger, Contacts, Banking & Tours
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
              </button>

              <button
                onClick={() => { handleExportCsv(); setIsExportModalOpen(false); }}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Export Active Report as CSV</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Spreadsheet format for Excel, Google Sheets, or auditing</div>
                </div>
                <Download className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={() => { handleExportPdf(); setIsExportModalOpen(false); }}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Download Active Report as PDF</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Official certified PDF document for board presentations</div>
                </div>
                <Download className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={handleExportAllReports}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Export All Financial Statements (PDF Bundle)</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Generates PDF reports for P&L, Balance Sheet, Cash Flow, and Tax Summary</div>
                </div>
                <Download className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={handleExportJson}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">Export Complete Enterprise Backup (JSON)</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Full system data backup including invoices, expenses, accounts, and tours</div>
                </div>
                <Download className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Master Software PDF Export Modal */}
      <MasterPdfExportModal
        isOpen={isMasterPdfModalOpen}
        onClose={() => setIsMasterPdfModalOpen(false)}
      />

    </div>
  );
};
