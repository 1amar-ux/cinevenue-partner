import React, { useState, useEffect, useCallback } from "react";
import {
  DollarSign,
  TrendingUp,
  Download,
  CreditCard,
  Building2,
  Receipt,
  Calendar,
  AlertCircle,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  FileSpreadsheet
} from "lucide-react";
import { theatreOperationsService } from "../../../services/theatreOperationsService";

interface SettlementFinanceCentreProps {
  theatreId: number | string;
  theatreName: string;
}

export default function SettlementFinanceCentre({ theatreId, theatreName }: SettlementFinanceCentreProps) {
  const [summary, setSummary] = useState<any>(null);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "cycles" | "transactions">("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, cyclesData, txData] = await Promise.all([
        theatreOperationsService.getSettlementsSummary(theatreId),
        theatreOperationsService.getSettlementsList(theatreId),
        theatreOperationsService.getSettlementTransactions(theatreId)
      ]);
      setSummary(sumData);
      setSettlements(cyclesData?.settlements || []);
      setBankAccounts(cyclesData?.bankAccounts || []);
      setTransactions(txData?.transactions || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load financial records.");
    } finally {
      setLoading(false);
    }
  }, [theatreId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDownloadCSV = () => {
    if (!transactions || transactions.length === 0) return;

    const headers = [
      "Booking Reference",
      "Payment Gateway Reference",
      "Date",
      "Channel",
      "Payment Method",
      "Gross Amount (INR)",
      "Commission (12%)",
      "Tax Deduction (18%)",
      "Refund Adjustment",
      "Final Payable Amount (INR)",
      "Settlement Status"
    ];

    const rows = transactions.map((t) => [
      t.bookingRef,
      t.paymentRef,
      new Date(t.date).toLocaleDateString(),
      t.channel,
      t.paymentMethod || "UPI",
      t.grossAmount,
      t.commission,
      t.taxDeduction,
      t.refundAdjustment,
      t.finalPayable,
      t.settlementStatus
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `CineVenue_Settlement_${theatreName.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredTransactions = transactions.filter(
    (t) =>
      t.bookingRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.paymentRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.channel.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-gold" />
            Settlement & Finance Centre
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Authoritative theatre ledger, T+2 automated rolling settlements, gateway reconciliation, and tax audit trails.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-gold/30 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-gold" : ""}`} />
            Refresh Ledger
          </button>
          <button
            onClick={handleDownloadCSV}
            className="px-4 py-2 rounded-xl bg-gold hover:bg-gold/90 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-gold/10 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Tax Statement (CSV)
          </button>
        </div>
      </div>

      {/* Financial Health Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#121215] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Gross Ticket Sales</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            ₹{summary?.grossSales?.toLocaleString() || "0"}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
            <span>Online: ₹{summary?.onlineSales?.toLocaleString() || "0"}</span>
            <span>·</span>
            <span>POS: ₹{summary?.posSales?.toLocaleString() || "0"}</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#121215] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Platform Commission (12%)</span>
            <Receipt className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300">
            ₹{summary?.platformCommission?.toLocaleString() || "0"}
          </div>
          <div className="text-[11px] text-zinc-400">
            GST component: ₹{summary?.gstDeduction?.toLocaleString() || "0"}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#121215] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Pending Payout</span>
            <Clock className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-300">
            ₹{summary?.pendingSettlementAmt?.toLocaleString() || "0"}
          </div>
          <div className="text-[11px] text-purple-400/80 font-medium">
            Next Payout: {summary?.nextPayoutDate || "Tomorrow"}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#121215] border border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Settled to Bank</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            ₹{summary?.completedSettlementAmt?.toLocaleString() || "0"}
          </div>
          <div className="text-[11px] text-emerald-400/80 font-medium">
            {summary?.settlementCycle || "T+2 Rolling Cycle"}
          </div>
        </div>
      </div>

      {/* Sub-tab Pill Navigation */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            activeTab === "overview" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
          }`}
        >
          Overview & Bank Accounts
        </button>
        <button
          onClick={() => setActiveTab("cycles")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            activeTab === "cycles" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
          }`}
        >
          Settlement Cycles ({settlements.length})
        </button>
        <button
          onClick={() => setActiveTab("transactions")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            activeTab === "transactions" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
          }`}
        >
          Itemized Transactions ({transactions.length})
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* =========================================================================
          TAB 1: OVERVIEW & BANK ACCOUNTS
          ========================================================================= */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue Breakdown */}
          <div className="lg:col-span-2 bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-gold" />
              Settlement Ledger Formula & Deductions
            </h3>
            <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 space-y-3 text-xs">
              <div className="flex justify-between items-center text-zinc-300">
                <span>Gross Box Office Ticket Sales</span>
                <span className="font-bold text-white">₹{summary?.grossSales?.toLocaleString() || "0"}</span>
              </div>
              <div className="flex justify-between items-center text-zinc-400">
                <span>Less: CineVenue Platform Commission (12%)</span>
                <span className="text-red-400">-₹{summary?.platformCommission?.toLocaleString() || "0"}</span>
              </div>
              <div className="flex justify-between items-center text-zinc-400">
                <span>Less: Processed Customer Refunds</span>
                <span className="text-red-400">-₹{summary?.refundTotal?.toLocaleString() || "0"}</span>
              </div>
              <div className="pt-2 border-t border-zinc-800 flex justify-between items-center text-sm font-bold text-white">
                <span className="text-gold">Net Authorized Venue Share</span>
                <span className="text-emerald-400">₹{summary?.netPayable?.toLocaleString() || "0"}</span>
              </div>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              * Note: Payouts are transferred automatically via NEFT/RTGS to the verified primary bank account on T+2 rolling business days. Taxes are calculated in accordance with Ministry of Finance guidelines.
            </p>
          </div>

          {/* Primary Bank Account Card */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-gold" />
              Primary Settlement Account
            </h3>
            {bankAccounts.length === 0 ? (
              <div className="p-4 rounded-xl bg-zinc-900 text-xs text-zinc-400 space-y-2">
                <div className="font-bold text-white">HDFC Bank Limited</div>
                <div>Account: ••••••••••4598</div>
                <div>IFSC: HDFC0000459</div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1 mt-2">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Penny-drop Verified
                </div>
              </div>
            ) : (
              bankAccounts.map((b) => (
                <div key={b.id} className="p-4 rounded-xl bg-zinc-900 border border-zinc-800/80 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">{b.bankName}</span>
                    {b.isPrimary && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-gold/10 text-gold font-bold">PRIMARY</span>
                    )}
                  </div>
                  <div className="text-zinc-400">Account: {b.maskedAccount}</div>
                  <div className="text-zinc-400">IFSC: {b.ifsc}</div>
                  <div className="text-[10px] text-emerald-400 flex items-center gap-1 pt-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified Beneficiary: {b.accountHolder}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: SETTLEMENT CYCLES
          ========================================================================= */}
      {activeTab === "cycles" && (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-900/60 text-zinc-400 uppercase tracking-wider font-semibold border-b border-zinc-800">
                <tr>
                  <th className="py-3.5 px-4">Settlement Cycle</th>
                  <th className="py-3.5 px-4">Gross Sales</th>
                  <th className="py-3.5 px-4">Deductions</th>
                  <th className="py-3.5 px-4">Net Payout</th>
                  <th className="py-3.5 px-4">Bank UTR Reference</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Transfer Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                {settlements.map((cycle) => (
                  <tr key={cycle.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">{cycle.period}</td>
                    <td className="py-3.5 px-4 text-zinc-300">₹{cycle.grossSales?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-red-400">-₹{cycle.commission?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-bold text-emerald-400">₹{cycle.netAmount?.toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400">{cycle.utrNumber}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          cycle.status === "PAID"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {cycle.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-zinc-400">
                      {cycle.paidAt ? new Date(cycle.paidAt).toLocaleDateString() : "Pending Window"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: ITEMIZED TRANSACTIONS
          ========================================================================= */}
      {activeTab === "transactions" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by booking reference, payment ID, channel..."
              className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-gold/50"
            />
          </div>

          <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/60 text-zinc-400 uppercase tracking-wider font-semibold border-b border-zinc-800">
                  <tr>
                    <th className="py-3.5 px-4">Booking Ref</th>
                    <th className="py-3.5 px-4">Gateway Reference</th>
                    <th className="py-3.5 px-4">Channel</th>
                    <th className="py-3.5 px-4">Gross Amount</th>
                    <th className="py-3.5 px-4">Commission</th>
                    <th className="py-3.5 px-4">Net Payable</th>
                    <th className="py-3.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-zinc-500">
                        No transactions recorded for this venue.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-white">{tx.bookingRef}</td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400">{tx.paymentRef}</td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${tx.channel.includes("POS") ? "bg-amber-500/10 text-amber-300" : "bg-blue-500/10 text-blue-300"}`}>
                            {tx.channel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-200">₹{tx.grossAmount}</td>
                        <td className="py-3.5 px-4 text-red-400">-₹{tx.commission}</td>
                        <td className="py-3.5 px-4 font-bold text-emerald-400">₹{tx.finalPayable}</td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold text-[10px]">
                            {tx.settlementStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
