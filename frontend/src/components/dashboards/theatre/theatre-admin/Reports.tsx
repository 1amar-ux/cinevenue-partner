import React, { useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  DollarSign,
  Download,
  Printer,
  Film,
  Layers,
  RefreshCw,
  AlertCircle,
  Ticket
} from "lucide-react";
import { Theatre, Booking } from "../../../../types";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

interface ReportsProps {
  theatre: Theatre;
  bookings?: Booking[];
}

export default function Reports({ theatre }: ReportsProps) {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly" | "yearly" | "custom">("daily");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [screenFilter, setScreenFilter] = useState("ALL");
  const [screens, setScreens] = useState<Array<{ id: string; name: string }>>([]);
  const [analyticsData, setAnalyticsData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    theatreOperationsService
      .getTheatreScreens(theatre.id)
      .then((res) => setScreens(res?.screens || []))
      .catch(() => setScreens([]));
  }, [theatre.id]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await theatreOperationsService.getBIAnalytics(
        theatre.id,
        period,
        period === "custom" ? startDate : undefined,
        period === "custom" ? endDate : undefined,
        screenFilter
      );
      setAnalyticsData(data);
    } catch (err: any) {
      setError(err?.message || "Failed to compute PostgreSQL theatre analytics.");
      setAnalyticsData(null);
    } finally {
      setLoading(false);
    }
  }, [theatre.id, period, startDate, endDate, screenFilter]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleDownloadCsv = async () => {
    try {
      const csv = await theatreOperationsService.downloadBIAnalyticsCsv(
        theatre.id,
        period,
        period === "custom" ? startDate : undefined,
        period === "custom" ? endDate : undefined,
        screenFilter
      );
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cinevenue_analytics_${theatre.id}_${period}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.message || "Failed exporting analytics CSV");
    }
  };

  const s = analyticsData?.summary || {};
  const deltas = s.deltas || { revenuePct: 0, bookingsPct: 0, ticketsPct: 0 };

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-text-primary tracking-wide">
            Box Office Analytics &amp; Financial Reports
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Real-time PostgreSQL revenue, occupancy &amp; channel telemetry for {theatre.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-[#121215] border border-white/10 p-1 rounded-xl flex items-center gap-1 text-xs">
            {(
              [
                { id: "daily", label: "Daily" },
                { id: "weekly", label: "Weekly" },
                { id: "monthly", label: "Monthly" },
                { id: "yearly", label: "Yearly" },
                { id: "custom", label: "Custom" }
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  period === p.id ? "bg-gold text-black" : "text-text-secondary hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-gold" />
            CSV / Excel
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-gold hover:bg-gold-light text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Custom Date & Screen Filters */}
      <div className="bg-[#121215] border border-white/5 p-4 rounded-2xl flex flex-wrap items-center gap-3 text-xs">
        <select
          value={screenFilter}
          onChange={(e) => setScreenFilter(e.target.value)}
          className="bg-[#1A1A1E] border border-white/10 px-3 py-2 rounded-xl text-white"
        >
          <option value="ALL">All Screens Combined</option>
          {screens.map((sc) => (
            <option key={sc.id} value={sc.id}>{sc.name}</option>
          ))}
        </select>

        {period === "custom" && (
          <>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-[#1A1A1E] border border-white/10 px-3 py-2 rounded-xl text-white"
            />
            <span className="text-text-muted">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-[#1A1A1E] border border-white/10 px-3 py-2 rounded-xl text-white"
            />
          </>
        )}

        <button
          type="button"
          onClick={fetchAnalytics}
          className="ml-auto px-3 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-white font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Sync Data
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121215] border border-white/5 p-5 rounded-2xl space-y-1.5">
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Total Box Office Revenue</span>
            <DollarSign className="w-4 h-4 text-gold" />
          </div>
          <div className="text-2xl font-mono font-bold text-white">
            ₹{Number(s.totalRevenue || 0).toLocaleString("en-IN")}
          </div>
          <div className={`text-[11px] font-mono ${deltas.revenuePct >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {deltas.revenuePct >= 0 ? "+" : ""}{deltas.revenuePct}% vs prior {period} period
          </div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-5 rounded-2xl space-y-1.5">
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Total Bookings &amp; Tickets</span>
            <Ticket className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-mono font-bold text-white">
            {s.totalBookings || 0} <span className="text-sm text-text-muted">/ {s.totalTicketsSold || 0} tix</span>
          </div>
          <div className="text-[11px] text-text-muted">
            Online: {s.onlineBookings || 0} • POS: {s.posBookings || 0}
          </div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-5 rounded-2xl space-y-1.5">
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Channel Split Revenue</span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-sm font-mono font-bold text-white space-y-0.5">
            <div className="flex justify-between">
              <span className="text-sky-400">Online:</span>
              <span>₹{Number(s.onlineRevenue || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-400">POS Counter:</span>
              <span>₹{Number(s.posRevenue || 0).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        <div className="bg-[#121215] border border-white/5 p-5 rounded-2xl space-y-1.5">
          <div className="flex justify-between text-xs text-text-secondary">
            <span>Cancellations &amp; Refunds</span>
            <Layers className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-mono font-bold text-red-400">
            ₹{Number(s.refundAmounts || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-text-muted">
            {s.cancelledBookings || 0} cancelled • Avg Occ: {s.occupancyPercentage || 0}%
          </div>
        </div>
      </div>

      {/* Screen-Wise Performance & Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gold flex items-center gap-2 border-b border-white/5 pb-2">
            <Layers className="w-4 h-4" /> Screen-Wise Occupancy &amp; Revenue
          </h3>
          <div className="space-y-3 text-xs">
            {(analyticsData?.screenWisePerformance || []).length === 0 ? (
              <p className="text-text-muted py-4 text-center">No screen performance rows in this period.</p>
            ) : (
              analyticsData.screenWisePerformance.map((sc: any) => (
                <div key={sc.screenId} className="bg-black/30 p-3 rounded-xl border border-white/5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">{sc.screenName}</span>
                    <span className="font-mono font-bold text-gold">₹{Number(sc.revenue || 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-text-muted">
                    <span>{sc.showsCount} shows • {sc.ticketsSold} tickets sold</span>
                    <span>{sc.occupancyPercentage}% occupancy</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gold flex items-center gap-2 border-b border-white/5 pb-2">
            <Film className="w-4 h-4" /> Show-Wise &amp; Payment Method Breakdown
          </h3>
          <div className="space-y-3 text-xs">
            {(analyticsData?.paymentMethodBreakdown || []).map((pm: any) => (
              <div key={pm.method} className="flex items-center justify-between bg-black/30 px-3 py-2.5 rounded-xl border border-white/5">
                <span className="font-bold text-white">{pm.method} ({pm.count} txns)</span>
                <span className="font-mono text-emerald-400 font-bold">₹{Number(pm.amount || 0).toLocaleString("en-IN")}</span>
              </div>
            ))}

            <div className="pt-2 border-t border-white/5 space-y-2">
              <div className="text-[10px] font-bold uppercase text-text-secondary">Top Show Slots</div>
              {(analyticsData?.showWisePerformance || []).slice(0, 5).map((sh: any) => (
                <div key={sh.showId} className="flex justify-between items-center text-[11px]">
                  <span className="text-white truncate max-w-[220px]">{sh.movieTitle} ({sh.screenName})</span>
                  <span className="font-mono text-gold">{sh.ticketsSold} tix • ₹{sh.revenue}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Employee POS Performance & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/5 pb-2">
            Employee-Wise POS Counter Performance
          </h3>
          {(analyticsData?.employeeWisePosPerformance || []).length === 0 ? (
            <p className="text-xs text-text-muted py-4 text-center">No POS sales recorded in this period.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {analyticsData.employeeWisePosPerformance.map((emp: any, i: number) => (
                <div key={i} className="flex justify-between items-center bg-black/30 p-3 rounded-xl border border-white/5">
                  <div>
                    <div className="font-bold text-white">{emp.employee}</div>
                    <div className="text-[10px] text-text-muted">{emp.counter} • {emp.bookingsCount} bills</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-gold font-bold">₹{Number(emp.revenue || 0).toLocaleString("en-IN")}</div>
                    <div className="text-[10px] text-text-muted">{emp.ticketsSold} tickets</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/5 pb-2">
            Recent Booking Activity
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
            {(analyticsData?.recentBookings || []).map((rb: any) => (
              <div key={rb.id} className="flex justify-between items-center bg-black/30 px-3 py-2 rounded-xl border border-white/5">
                <div>
                  <span className="font-mono text-gold font-bold mr-2">{rb.bookingNumber}</span>
                  <span className="text-white">{rb.movieTitle}</span>
                  <span className="text-[10px] text-text-muted block">{rb.screenName} • {rb.source}</span>
                </div>
                <div className="text-right font-mono">
                  <span className="text-white font-bold">₹{rb.totalAmount}</span>
                  <span className="text-[9px] block text-emerald-400">{rb.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
