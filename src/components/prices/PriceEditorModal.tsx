import React, { useState } from 'react';
import { 
  X, 
  DollarSign, 
  FileText, 
  Receipt, 
  PieChart, 
  BookOpen, 
  Check, 
  Edit3, 
  Save, 
  Search,
  Sparkles,
  AlertCircle,
  Download,
  Compass,
  Printer
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { exportPriceListPdf, printHtmlDocument } from '../../utils/printPdfUtils';

interface PriceEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PriceEditorModal: React.FC<PriceEditorModalProps> = ({ isOpen, onClose }) => {
  const { 
    invoices, 
    updateInvoice, 
    expenses, 
    updateExpense, 
    categoryBudgets, 
    updateCategoryBudget, 
    accounts, 
    updateAccountBalance,
    formatMoney,
    company,
    tourPackages,
    updateTourPackagePrice
  } = useAccounting();

  const [activeTab, setActiveTab] = useState<'packages' | 'invoices' | 'expenses' | 'budgets' | 'accounts'>('packages');
  const [searchTerm, setSearchTerm] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmClearPrices, setConfirmClearPrices] = useState(false);

  // Local editing states to avoid continuous re-rendering until save
  const [packageEdits, setPackageEdits] = useState<Record<string, { usd: number; lkr: number }>>({});
  const [invoiceEdits, setInvoiceEdits] = useState<Record<string, { total: number; subtotal: number; tax: number }>>({});
  const [expenseEdits, setExpenseEdits] = useState<Record<string, { amount: number; tax: number }>>({});
  const [budgetEdits, setBudgetEdits] = useState<Record<string, number>>({});
  const [accountEdits, setAccountEdits] = useState<Record<string, number>>({});

  if (!isOpen) return null;

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Save tour package price
  const handleSavePackage = (id: string, originalPkg: any) => {
    const edit = packageEdits[id];
    if (!edit) return;
    updateTourPackagePrice(id, edit.usd, edit.lkr);
    showSuccess(`Updated price for "${originalPkg.title}" to $${edit.usd} / Rs ${edit.lkr}!`);
  };

  // Save invoice price
  const handleSaveInvoice = (id: string, originalInv: any) => {
    const edit = invoiceEdits[id];
    if (!edit) return;
    updateInvoice(id, {
      total: edit.total,
      subtotal: edit.subtotal,
      taxAmount: edit.tax
    });
    showSuccess(`Updated Invoice #${originalInv.invoiceNumber} prices successfully!`);
  };

  // Save expense amount
  const handleSaveExpense = (id: string, originalExp: any) => {
    const edit = expenseEdits[id];
    if (!edit) return;
    updateExpense(id, {
      totalAmount: edit.amount,
      taxAmount: edit.tax,
      subtotal: edit.amount - edit.tax
    });
    showSuccess(`Updated Expense for ${originalExp.vendor} successfully!`);
  };

  // Save budget limit
  const handleSaveBudget = (category: string) => {
    const val = budgetEdits[category];
    if (val === undefined) return;
    updateCategoryBudget(category as any, val);
    showSuccess(`Updated monthly budget for ${category} to ${formatMoney(val)}!`);
  };

  // Save account balance
  const handleSaveAccount = (code: string) => {
    const val = accountEdits[code];
    if (val === undefined) return;
    if (updateAccountBalance) {
      updateAccountBalance(code, val);
      showSuccess(`Updated account ${code} balance successfully!`);
    }
  };

  // Export current price list to CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (activeTab === 'packages') {
      csvContent += "Package Code,Title,Duration,Price USD,Price LKR\n";
      tourPackages.forEach(pkg => {
        const edit = packageEdits[pkg.id] || { usd: pkg.basePriceUSD, lkr: pkg.basePriceLKR };
        csvContent += `"${pkg.code}","${pkg.title}","${pkg.duration}",${edit.usd},${edit.lkr}\n`;
      });
    } else if (activeTab === 'invoices') {
      csvContent += "Invoice Number,Client,Status,Subtotal,Tax,Total\n";
      invoices.forEach(inv => {
        const edit = invoiceEdits[inv.id] || { subtotal: inv.subtotal, tax: inv.taxAmount, total: inv.total };
        csvContent += `"${inv.invoiceNumber}","${inv.clientName}","${inv.status}",${edit.subtotal},${edit.tax},${edit.total}\n`;
      });
    } else if (activeTab === 'expenses') {
      csvContent += "Vendor,Category,Date,Amount,Tax\n";
      expenses.forEach(exp => {
        const edit = expenseEdits[exp.id] || { amount: exp.totalAmount, tax: exp.taxAmount };
        csvContent += `"${exp.vendor}","${exp.category}","${exp.date}",${edit.amount},${edit.tax}\n`;
      });
    } else if (activeTab === 'budgets') {
      csvContent += "Category,Monthly Limit,Spent\n";
      Object.entries(categoryBudgets).forEach(([cat, limit]) => {
        const edit = budgetEdits[cat] !== undefined ? budgetEdits[cat] : limit;
        csvContent += `"${cat}",${edit},0\n`;
      });
    } else if (activeTab === 'accounts') {
      csvContent += "Code,Name,Type,Balance\n";
      accounts.forEach(acc => {
        const edit = accountEdits[acc.code] !== undefined ? accountEdits[acc.code] : acc.balance;
        csvContent += `"${acc.code}","${acc.name}","${acc.type}",${edit}\n`;
      });
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `master_prices_${activeTab}_audit.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccess(`Exported ${activeTab} price list to CSV successfully!`);
  };

  // Clear all prices for active tab so user can enter custom prices from scratch
  const handleClearAllPrices = () => {
    setConfirmClearPrices(false);

    if (activeTab === 'packages') {
      tourPackages.forEach(pkg => {
        updateTourPackagePrice(pkg.id, 0, 0);
      });
    } else if (activeTab === 'invoices') {
      invoices.forEach(inv => {
        updateInvoice(inv.id, { total: 0, subtotal: 0, taxAmount: 0 });
      });
    } else if (activeTab === 'expenses') {
      expenses.forEach(exp => {
        updateExpense(exp.id, { totalAmount: 0, taxAmount: 0, subtotal: 0 });
      });
    } else if (activeTab === 'budgets') {
      Object.keys(categoryBudgets).forEach(cat => {
        updateCategoryBudget(cat as any, 0);
      });
    } else if (activeTab === 'accounts') {
      accounts.forEach(acc => {
        if (updateAccountBalance) {
          updateAccountBalance(acc.code, 0);
        }
      });
    }
    showSuccess(`Cleared all prices for ${activeTab}. Enter your custom prices below.`);
  };

  // Export current price list to real downloadable PDF report
  const handleExportPDF = () => {
    try {
      exportPriceListPdf(activeTab, company, {
        tourPackages,
        packageEdits,
        invoices,
        invoiceEdits,
        expenses,
        expenseEdits,
        categoryBudgets,
        budgetEdits,
        accounts,
        accountEdits,
      });
      showSuccess(`Exported ${activeTab} price list to PDF successfully!`);
    } catch (err) {
      console.error('PDF export error:', err);
      handlePrintPriceList();
    }
  };

  // Print current price list via isolated iframe print
  const handlePrintPriceList = () => {
    let htmlContent = `
      <table class="header-table">
        <tr>
          <td>
            <div class="company-title">${company.name}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 3px;">${company.address}</div>
            <div style="font-size: 11px; color: #475569;">Tax ID: ${company.taxNumber} · Tel: ${company.phone}</div>
          </td>
          <td style="text-align: right;">
            <div class="doc-type-badge">PRICE AUDIT</div>
            <div class="doc-meta">Category: <b>${activeTab.toUpperCase()}</b></div>
            <div class="doc-meta">Date: ${new Date().toLocaleDateString()}</div>
          </td>
        </tr>
      </table>

      <table class="data-table">
    `;

    if (activeTab === 'packages') {
      htmlContent += `<thead><tr><th>Package Code</th><th>Tour Package Title</th><th>Duration</th><th>Price (USD)</th><th>Price (LKR)</th></tr></thead><tbody>`;
      tourPackages.forEach(pkg => {
        const edit = packageEdits[pkg.id] || { usd: pkg.basePriceUSD, lkr: pkg.basePriceLKR };
        htmlContent += `<tr><td><b>${pkg.code}</b></td><td>${pkg.title}</td><td>${pkg.duration}</td><td><b>$${edit.usd}</b></td><td>Rs ${edit.lkr?.toLocaleString()}</td></tr>`;
      });
    } else if (activeTab === 'invoices') {
      htmlContent += `<thead><tr><th>Invoice #</th><th>Client</th><th>Status</th><th>Subtotal</th><th>Tax</th><th>Total</th></tr></thead><tbody>`;
      invoices.forEach(inv => {
        const edit = invoiceEdits[inv.id] || { subtotal: inv.subtotal, tax: inv.taxAmount, total: inv.total };
        htmlContent += `<tr><td>${inv.invoiceNumber}</td><td>${inv.clientName}</td><td>${inv.status}</td><td>${formatMoney(edit.subtotal)}</td><td>${formatMoney(edit.tax)}</td><td><b>${formatMoney(edit.total)}</b></td></tr>`;
      });
    } else if (activeTab === 'expenses') {
      htmlContent += `<thead><tr><th>Vendor</th><th>Category</th><th>Date</th><th>Amount</th><th>Tax</th></tr></thead><tbody>`;
      expenses.forEach(exp => {
        const edit = expenseEdits[exp.id] || { amount: exp.totalAmount, tax: exp.taxAmount };
        htmlContent += `<tr><td>${exp.vendor}</td><td>${exp.category}</td><td>${exp.date}</td><td><b>${formatMoney(edit.amount)}</b></td><td>${formatMoney(edit.tax)}</td></tr>`;
      });
    } else if (activeTab === 'budgets') {
      htmlContent += `<thead><tr><th>Category</th><th>Monthly Budget Limit</th></tr></thead><tbody>`;
      Object.entries(categoryBudgets).forEach(([cat, limit]) => {
        const edit = budgetEdits[cat] !== undefined ? budgetEdits[cat] : limit;
        htmlContent += `<tr><td><b>${cat}</b></td><td>${formatMoney(edit)}</td></tr>`;
      });
    } else if (activeTab === 'accounts') {
      htmlContent += `<thead><tr><th>Code</th><th>Account Name</th><th>Type</th><th>Balance</th></tr></thead><tbody>`;
      accounts.forEach(acc => {
        const edit = accountEdits[acc.code] !== undefined ? accountEdits[acc.code] : acc.balance;
        htmlContent += `<tr><td><code>${acc.code}</code></td><td>${acc.name}</td><td>${acc.type}</td><td><b>${formatMoney(edit)}</b></td></tr>`;
      });
    }

    htmlContent += `
        </tbody>
      </table>
      <div class="footer-note">
        ${company.name} · Certified Master Price & Amount Audit Sheet
      </div>
    `;

    printHtmlDocument(`Master Prices - ${activeTab.toUpperCase()}`, htmlContent);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Master Price & Amount Editor</h2>
              <p className="text-xs text-slate-400">Edit every tour price, invoice total, expense amount, and budget limit</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Banner */}
        {successMessage && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/30 px-6 py-2.5 flex items-center gap-2 text-emerald-400 text-xs animate-fadeIn">
            <Check className="w-4 h-4" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* Tabs & Search */}
        <div className="px-6 py-3 bg-slate-950/40 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('packages')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'packages' 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Tour Packages ({tourPackages.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'invoices' 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Invoices ({invoices.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'expenses' 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Expenses ({expenses.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('budgets')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'budgets' 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PieChart className="w-4 h-4" />
              <span>Category Budgets</span>
            </button>
            <button
              onClick={() => setActiveTab('accounts')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                activeTab === 'accounts' 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Chart of Accounts</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search records..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-48 sm:w-64"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded-xl text-xs font-semibold transition-colors"
                title="Export price list to CSV for external auditing"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">CSV</span>
              </button>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded-xl text-xs font-semibold transition-colors"
                title="Download true PDF report"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={handlePrintPriceList}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-semibold transition-colors"
                title="Print price list"
              >
                <Printer className="w-3.5 h-3.5 text-slate-400" />
                <span className="hidden sm:inline">Print</span>
              </button>
              {confirmClearPrices ? (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleClearAllPrices}
                    className="flex items-center gap-1 px-2.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm Clear</span>
                  </button>
                  <button
                    onClick={() => setConfirmClearPrices(false)}
                    className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClearPrices(true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-red-950/60 hover:bg-red-900/60 text-red-400 border border-red-900/50 rounded-xl text-xs font-semibold transition-colors"
                  title="Clear all prices to 0 so you can edit from scratch"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear Prices</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* TAB 0: TOUR PACKAGES & RATE CARD (Hansana Tours and Travels) */}
          {activeTab === 'packages' && (
            <div className="space-y-3">
              {tourPackages
                .filter(pkg => 
                  pkg.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  pkg.code.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(pkg => {
                  const currentEdit = packageEdits[pkg.id] || { 
                    usd: pkg.basePriceUSD, 
                    lkr: pkg.basePriceLKR 
                  };

                  return (
                    <div key={pkg.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-emerald-400 font-bold text-sm">[{pkg.code}]</span>
                          <span className="text-white font-semibold text-sm">{pkg.title}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">{pkg.duration}</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 max-w-md truncate">
                          {pkg.description}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">USD ($):</span>
                          <input
                            type="number"
                            step="1"
                            value={currentEdit.usd}
                            onChange={e => {
                              const usd = parseFloat(e.target.value) || 0;
                              setPackageEdits({
                                ...packageEdits,
                                [pkg.id]: {
                                  usd,
                                  lkr: Math.round(usd * 305.5)
                                }
                              });
                            }}
                            className="bg-slate-900 border border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs text-emerald-400 font-bold w-24 font-mono"
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">LKR (Rs):</span>
                          <input
                            type="number"
                            step="100"
                            value={currentEdit.lkr}
                            onChange={e => setPackageEdits({
                              ...packageEdits,
                              [pkg.id]: {
                                ...currentEdit,
                                lkr: parseFloat(e.target.value) || 0
                              }
                            })}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold w-32 font-mono"
                          />
                        </div>

                        <button
                          onClick={() => handleSavePackage(pkg.id, pkg)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Rate</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* TAB 1: INVOICES */}
          {activeTab === 'invoices' && (
            <div className="space-y-3">
              {invoices
                .filter(inv => 
                  inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  inv.clientName.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(inv => {
                  const currentEdit = invoiceEdits[inv.id] || { 
                    total: inv.total, 
                    subtotal: inv.subtotal, 
                    tax: inv.taxAmount 
                  };

                  return (
                    <div key={inv.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-emerald-400 font-bold text-sm">#{inv.invoiceNumber}</span>
                          <span className="text-white font-semibold text-sm">{inv.clientName}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 capitalize">{inv.status}</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Due: {inv.dueDate} · Currency: {inv.currency || company.currency}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-semibold text-slate-500">Subtotal</label>
                          <input
                            type="number"
                            step="0.01"
                            value={currentEdit.subtotal}
                            onChange={e => setInvoiceEdits({
                              ...invoiceEdits,
                              [inv.id]: { ...currentEdit, subtotal: parseFloat(e.target.value) || 0 }
                            })}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white w-28 font-mono"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-semibold text-slate-500">Tax</label>
                          <input
                            type="number"
                            step="0.01"
                            value={currentEdit.tax}
                            onChange={e => setInvoiceEdits({
                              ...invoiceEdits,
                              [inv.id]: { ...currentEdit, tax: parseFloat(e.target.value) || 0 }
                            })}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white w-24 font-mono"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-semibold text-slate-500">Total Price</label>
                          <input
                            type="number"
                            step="0.01"
                            value={currentEdit.total}
                            onChange={e => setInvoiceEdits({
                              ...invoiceEdits,
                              [inv.id]: { ...currentEdit, total: parseFloat(e.target.value) || 0 }
                            })}
                            className="bg-slate-900 border border-emerald-500 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold w-32 font-mono"
                          />
                        </div>
                        <button
                          onClick={() => handleSaveInvoice(inv.id, inv)}
                          className="mt-4 md:mt-0 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Price</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* TAB 2: EXPENSES */}
          {activeTab === 'expenses' && (
            <div className="space-y-3">
              {expenses
                .filter(exp => 
                  exp.vendor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  exp.category.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(exp => {
                  const currentEdit = expenseEdits[exp.id] || { 
                    amount: exp.totalAmount, 
                    tax: exp.taxAmount 
                  };

                  return (
                    <div key={exp.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-white font-semibold text-sm">{exp.vendor}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">{exp.category}</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Date: {exp.date} · Ref: {exp.referenceNumber || 'N/A'}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-semibold text-slate-500">Tax Amount</label>
                          <input
                            type="number"
                            step="0.01"
                            value={currentEdit.tax}
                            onChange={e => setExpenseEdits({
                              ...expenseEdits,
                              [exp.id]: { ...currentEdit, tax: parseFloat(e.target.value) || 0 }
                            })}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white w-24 font-mono"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-semibold text-slate-500">Total Cost</label>
                          <input
                            type="number"
                            step="0.01"
                            value={currentEdit.amount}
                            onChange={e => setExpenseEdits({
                              ...expenseEdits,
                              [exp.id]: { ...currentEdit, amount: parseFloat(e.target.value) || 0 }
                            })}
                            className="bg-slate-900 border border-emerald-500 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold w-32 font-mono"
                          />
                        </div>
                        <button
                          onClick={() => handleSaveExpense(exp.id, exp)}
                          className="mt-4 md:mt-0 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Cost</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* TAB 3: CATEGORY BUDGETS */}
          {activeTab === 'budgets' && (
            <div className="space-y-3">
              {Object.entries(categoryBudgets)
                .filter(([cat]) => cat.toLowerCase().includes(searchTerm.toLowerCase()))
                .map(([category, limit]) => {
                  const currentVal = budgetEdits[category] !== undefined ? budgetEdits[category] : limit;

                  return (
                    <div key={category} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-white font-semibold text-sm">{category}</div>
                        <div className="text-xs text-slate-400 mt-0.5">Monthly Spending Allocation Limit</div>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          step="10"
                          value={currentVal}
                          onChange={e => setBudgetEdits({
                            ...budgetEdits,
                            [category]: parseFloat(e.target.value) || 0
                          })}
                          className="bg-slate-900 border border-emerald-500 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold w-36 font-mono"
                        />
                        <button
                          onClick={() => handleSaveBudget(category)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Limit</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* TAB 4: CHART OF ACCOUNTS */}
          {activeTab === 'accounts' && (
            <div className="space-y-3">
              {accounts
                .filter(acc => 
                  acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  acc.code.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(acc => {
                  const currentVal = accountEdits[acc.code] !== undefined ? accountEdits[acc.code] : acc.balance;

                  return (
                    <div key={acc.code} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-emerald-400 font-bold text-sm">{acc.code}</span>
                          <span className="text-white font-semibold text-sm">{acc.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">{acc.type}</span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">Ledger Account Balance</div>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          step="0.01"
                          value={currentVal}
                          onChange={e => setAccountEdits({
                            ...accountEdits,
                            [acc.code]: parseFloat(e.target.value) || 0
                          })}
                          className="bg-slate-900 border border-emerald-500 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold w-36 font-mono"
                        />
                        <button
                          onClick={() => handleSaveAccount(acc.code)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-md"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Balance</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            All price edits apply instantly across reports, dashboards, and ledgers.
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors"
          >
            Done Editing
          </button>
        </div>

      </div>
    </div>
  );
};
