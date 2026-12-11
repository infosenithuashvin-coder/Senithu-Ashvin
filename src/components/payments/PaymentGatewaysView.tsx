import React, { useState } from 'react';
import { 
  CreditCard, 
  Globe, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  ExternalLink, 
  DollarSign, 
  ShieldCheck, 
  ArrowUpRight, 
  Lock, 
  FileText, 
  Settings, 
  Copy, 
  Check, 
  Play,
  RotateCcw
} from 'lucide-react';
import { useAccounting } from '../../context/AccountingContext';
import { Invoice } from '../../types/accounting';

export const PaymentGatewaysView: React.FC = () => {
  const { 
    paymentGateways, 
    updatePaymentGateway, 
    gatewayTransactions, 
    invoices, 
    formatMoney, 
    processOnlinePayment,
    refundOnlinePayment
  } = useAccounting();

  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [selectedInvoiceForTest, setSelectedInvoiceForTest] = useState<string>('');
  const [selectedGatewayForTest, setSelectedGatewayForTest] = useState<'stripe' | 'paypal' | 'square' | 'bank_transfer'>('stripe');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationSuccessMsg, setSimulationSuccessMsg] = useState<string | null>(null);
  const [simulationErrorMsg, setSimulationErrorMsg] = useState<string | null>(null);

  const unpaidInvoices = invoices.filter(i => i.status !== 'paid' && i.status !== 'void');

  const handleCopyLink = async (invoiceNumber: string) => {
    const fakeUrl = `https://mark95pro.app/pay/${invoiceNumber}?token=tok_${Math.random().toString(36).substring(2, 10)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fakeUrl);
      }
    } catch {
      // Clipboard blocked in restricted iframe
    }
    setCopiedLink(invoiceNumber);
    setTimeout(() => setCopiedLink(null), 3000);
  };

  const handleSimulatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceForTest) return;

    const inv = invoices.find(i => i.id === selectedInvoiceForTest);
    if (!inv) return;

    setIsSimulating(true);
    setSimulationSuccessMsg(null);
    setSimulationErrorMsg(null);

    setTimeout(() => {
      const amountDue = inv.total - (inv.amountPaid || 0);
      try {
        processOnlinePayment(inv.id, selectedGatewayForTest, amountDue);
        setSimulationSuccessMsg(`Successfully processed online payment of ${formatMoney(amountDue, inv.currency)} for ${inv.invoiceNumber} via ${selectedGatewayForTest.toUpperCase()}!`);
        setSelectedInvoiceForTest('');
      } catch (err: any) {
        setSimulationErrorMsg(err?.message || 'Payment simulation failed');
      } finally {
        setIsSimulating(false);
      }
    }, 800);
  };

  // Calculate stats
  const totalCollectedOnline = gatewayTransactions
    .filter(t => t.status === 'succeeded')
    .reduce((sum, t) => sum + t.grossAmount, 0);

  const totalGatewayFees = gatewayTransactions
    .filter(t => t.status === 'succeeded')
    .reduce((sum, t) => sum + t.feeAmount, 0);

  const netOnlinePayouts = gatewayTransactions
    .filter(t => t.status === 'succeeded')
    .reduce((sum, t) => sum + t.netAmount, 0);

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              Secure Online Payments & Gateways Active
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Payment Gateways & Status Tracking
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Configure Stripe, PayPal, and Direct Bank Wire integrations. Generate secure customer payment links and track received funds against outstanding invoices in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-slate-800 px-4 py-3 rounded-xl border border-slate-700 text-right">
            <div className="text-[11px] text-slate-300 uppercase tracking-wider">Total Online Volume</div>
            <div className="text-lg font-bold font-mono text-emerald-400">{formatMoney(totalCollectedOnline)}</div>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Gross Gateway Collections</div>
          <div className="text-2xl font-bold text-slate-900 font-mono">{formatMoney(totalCollectedOnline)}</div>
          <div className="text-xs text-emerald-600 mt-1 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Fully auto-reconciled to ledger
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Merchant Processing Fees</div>
          <div className="text-2xl font-bold text-amber-700 font-mono">-{formatMoney(totalGatewayFees)}</div>
          <div className="text-xs text-slate-500 mt-1">Average rate ~2.9% + $0.30/txn</div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Net Payouts Deposited</div>
          <div className="text-2xl font-bold text-emerald-700 font-mono">{formatMoney(netOnlinePayouts)}</div>
          <div className="text-xs text-slate-500 mt-1">Settled to Main Bank Account (1-1100)</div>
        </div>
      </div>

      {/* Gateway Configuration & Test Simulator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Connected Gateways */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">Active Payment Integrations</h3>
              </div>
              <span className="text-xs text-slate-500">Live API Mode Enabled</span>
            </div>

            <div className="divide-y divide-slate-100">
              {paymentGateways.map((gw) => (
                <div key={gw.gatewayId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                      gw.gatewayId === 'stripe' ? 'bg-indigo-100 text-indigo-700' :
                      gw.gatewayId === 'paypal' ? 'bg-blue-100 text-blue-700' :
                      gw.gatewayId === 'square' ? 'bg-slate-200 text-slate-800' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {gw.gatewayId === 'stripe' ? 'St' : gw.gatewayId === 'paypal' ? 'PP' : gw.gatewayId === 'square' ? 'Sq' : 'Bank'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{gw.name}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          gw.isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {gw.isEnabled ? 'Connected' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">
                        Fee: {gw.feePercentage}% + ${gw.fixedFee.toFixed(2)} · Account: {gw.accountCode}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => updatePaymentGateway(gw.gatewayId, { isEnabled: !gw.isEnabled })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        gw.isEnabled 
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' 
                          : 'bg-emerald-600 text-white hover:bg-emerald-500'
                      }`}
                    >
                      {gw.isEnabled ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Instant Payment Simulator */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Play className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Simulate Client Payment</h3>
                <p className="text-xs text-slate-500">Test online payment gateway checkout</p>
              </div>
            </div>

            <form onSubmit={handleSimulatePayment} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Outstanding Invoice</label>
                <select
                  value={selectedInvoiceForTest}
                  onChange={(e) => setSelectedInvoiceForTest(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="">-- Choose Invoice --%</option>
                  {unpaidInvoices.map(inv => {
                    const due = inv.total - (inv.amountPaid || 0);
                    return (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} - {inv.clientName} ({formatMoney(due, inv.currency)})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Gateway</label>
                <select
                  value={selectedGatewayForTest}
                  onChange={(e: any) => setSelectedGatewayForTest(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="stripe">Stripe (Credit Card / Apple Pay)</option>
                  <option value="paypal">PayPal Checkout</option>
                  <option value="square">Square Invoices</option>
                  <option value="bank_transfer">Direct Bank Wire / PayID</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSimulating || !selectedInvoiceForTest}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-lg transition-all shadow-xs flex items-center justify-center gap-2"
              >
                {isSimulating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Processing Gateway...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Simulate Successful Payment</span>
                  </>
                )}
              </button>

              {simulationSuccessMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs leading-relaxed flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{simulationSuccessMsg}</span>
                </div>
              )}

              {simulationErrorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs leading-relaxed flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{simulationErrorMsg}</span>
                </div>
              )}
            </form>
          </div>
        </div>

      </div>

      {/* Gateway Transaction Event Logs & Invoice Payment Status Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Online Gateway Transaction Logs</h3>
            <p className="text-xs text-slate-500">Real-time webhook events and settlements</p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
            {gatewayTransactions.length} Events Logged
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4 font-semibold">Timestamp / ID</th>
                <th className="py-3 px-4 font-semibold">Invoice #</th>
                <th className="py-3 px-4 font-semibold">Client Name</th>
                <th className="py-3 px-4 font-semibold">Gateway</th>
                <th className="py-3 px-4 font-semibold text-right">Gross Amount</th>
                <th className="py-3 px-4 font-semibold text-right">Fee</th>
                <th className="py-3 px-4 font-semibold text-right">Net Payout</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gatewayTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{new Date(tx.timestamp).toLocaleString()}</div>
                    <div className="text-[11px] font-mono text-slate-400">{tx.referenceCode}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-emerald-700">{tx.invoiceNumber}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{tx.clientName}</td>
                  <td className="py-3 px-4 uppercase font-bold text-slate-700">{tx.gatewayId}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">{formatMoney(tx.grossAmount, tx.currency)}</td>
                  <td className="py-3 px-4 text-right font-mono text-amber-700">-{formatMoney(tx.feeAmount, tx.currency)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">{formatMoney(tx.netAmount, tx.currency)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      tx.status === 'succeeded' ? 'bg-emerald-100 text-emerald-800' :
                      tx.status === 'refunded' ? 'bg-purple-100 text-purple-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {tx.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {tx.status === 'succeeded' && (
                      <button
                        onClick={() => refundOnlinePayment(tx.id)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors"
                        title="Simulate Refund"
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Customer Payment Link generator */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Customer Online Payment Links</h3>
            <p className="text-xs text-slate-500">Copy secure invoice payment URLs to send to clients via email or SMS</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {invoices.slice(0, 6).map(inv => (
            <div key={inv.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
              <div className="truncate">
                <div className="font-bold text-xs text-slate-900">{inv.invoiceNumber} - {inv.clientName}</div>
                <div className="text-[11px] text-slate-500 font-mono">{formatMoney(inv.total, inv.currency)} · <span className={inv.status === 'paid' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>{inv.status.toUpperCase()}</span></div>
              </div>
              <button
                onClick={() => handleCopyLink(inv.invoiceNumber)}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
              >
                {copiedLink === inv.invoiceNumber ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
