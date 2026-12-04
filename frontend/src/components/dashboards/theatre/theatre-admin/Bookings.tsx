import React, { useState, useEffect, useCallback } from "react";
import {
  Ticket,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Download,
  RefreshCw,
  ShieldCheck
} from "lucide-react";
import { Booking } from "../../../../types";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";
import { useApp } from "../../../../context/AppContext";

interface BookingsProps {
  theatreId?: number | string;
  theatreName: string;
  bookings?: Booking[];
  onUpdateBookings?: (updatedBookings: Booking[]) => void;
}

export default function Bookings({ theatreId, theatreName }: BookingsProps) {
  const { activeLocationId, userSession } = useApp();
  const effectiveTheatreId = theatreId || activeLocationId || "th_2";

  const [bookingsList, setBookingsList] = useState<any[]>([]);
  const [screens, setScreens] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [screenFilter, setScreenFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Detail & Cancellation Modal
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState("Customer requested cancellation at counter");
  const [refundEnabled, setRefundEnabled] = useState(true);
  const [securityCodeInput, setSecurityCodeInput] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    theatreOperationsService
      .getTheatreScreens(effectiveTheatreId)
      .then((data) => {
        setScreens(data?.screens || []);
      })
      .catch(() => setScreens([]));
  }, [effectiveTheatreId]);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await theatreOperationsService.getBookingsHistory(effectiveTheatreId, {
        search: searchTerm.trim() || undefined,
        date: dateFilter || undefined,
        screenId: screenFilter !== "ALL" ? screenFilter : undefined,
        source: sourceFilter !== "ALL" ? sourceFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined
      });
      setBookingsList(list);
    } catch (err: any) {
      setError(err?.message || "Failed to fetch live booking history from PostgreSQL.");
    } finally {
      setLoading(false);
    }
  }, [effectiveTheatreId, searchTerm, dateFilter, screenFilter, sourceFilter, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleExportCsv = async () => {
    try {
      const csv = await theatreOperationsService.downloadBookingsCsv(effectiveTheatreId, {
        ...(searchTerm.trim() ? { search: searchTerm.trim() } : {}),
        ...(dateFilter ? { date: dateFilter } : {}),
        ...(screenFilter !== "ALL" ? { screenId: screenFilter } : {}),
        ...(sourceFilter !== "ALL" ? { source: sourceFilter } : {}),
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {})
      });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cinevenue_bookings_${effectiveTheatreId}_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToastMsg("Exported live booking ledger CSV.");
    } catch (err: any) {
      setError(err?.message || "Not authorized to export bookings CSV.");
    }
  };

  const handleConfirmCancelRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelling(true);
    setError(null);
    try {
      await theatreOperationsService.cancelRefundBooking(effectiveTheatreId, cancelTarget.id, {
        refund: refundEnabled,
        reason: cancelReason.trim(),
        ...(securityCodeInput.trim() ? { securityCode: securityCodeInput.trim() } : {})
      });
      showToastMsg(`Booking ${cancelTarget.bookingNumber} ${refundEnabled ? "refunded" : "cancelled"} & seats released.`);
      setCancelTarget(null);
      setSecurityCodeInput("");
      fetchBookings();
    } catch (err: any) {
      setError(err?.message || "Failed to cancel/refund booking.");
    } finally {
      setCancelling(false);
    }
  };

  const userRole = String(userSession?.role || "OWNER").toUpperCase();
  const isOwner = userRole.includes("OWNER") || userRole.includes("ADMIN");

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#121215] border border-gold/40 text-gold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-text-primary tracking-wide">
            Booking History &amp; Customer Ledger
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Live PostgreSQL ticket records for {theatreName} across Online &amp; POS channels
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchBookings}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-gold hover:bg-gold-light text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <div className="bg-[#121215] border border-white/5 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search booking ID, customer name, mobile, movie..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/[0.02] border border-white/10 pl-9 pr-3 py-2 rounded-xl text-white focus:outline-none focus:border-gold"
          />
        </div>

        <select
          value={screenFilter}
          onChange={(e) => setScreenFilter(e.target.value)}
          className="bg-[#1A1A1E] border border-white/10 px-3 py-2 rounded-xl text-white focus:outline-none"
        >
          <option value="ALL">All Screens</option>
          {screens.map((sc) => (
            <option key={sc.id} value={sc.id}>{sc.name}</option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="bg-[#1A1A1E] border border-white/10 px-3 py-2 rounded-xl text-white focus:outline-none"
        >
          <option value="ALL">All Channels (Online &amp; POS)</option>
          <option value="ONLINE">Online Bookings</option>
          <option value="POS">POS Counter Bookings</option>
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="flex-1 bg-[#1A1A1E] border border-white/10 px-2.5 py-2 rounded-xl text-white focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#1A1A1E] border border-white/10 px-2.5 py-2 rounded-xl text-white focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REFUNDED">Refunded</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {/* Bookings Ledger: Mobile Cards + Desktop Table */}
      <div className="bg-[#121215] border border-white/5 rounded-2xl p-3 sm:p-5 shadow-xl">
        {/* Mobile Booking Cards */}
        <div className="md:hidden space-y-3">
          {bookingsList.map((b) => (
            <div key={b.id} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-3.5 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-gold block">{b.bookingNumber}</span>
                  <span className="font-bold text-white block">{b.customerName}</span>
                  <span className="text-[11px] text-text-muted font-mono">{b.customerMobile}</span>
                </div>
                <div className="text-right space-y-1">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                    b.status === "CONFIRMED"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : b.status === "CANCELLED" || b.status === "REFUNDED"
                      ? "bg-red-500/10 text-red-400 border-red-500/20"
                      : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  }`}>
                    {b.status}
                  </span>
                  <div className="font-mono font-bold text-gold text-sm">₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}</div>
                </div>
              </div>
              <div className="text-[11px] text-text-secondary border-t border-white/5 pt-2 flex flex-wrap justify-between gap-1">
                <span><strong className="text-white">{b.movieTitle}</strong> • {b.screenName}</span>
                <span className="font-mono text-gold">{b.showDate} {b.showTime}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-white">Seats: <strong>{(b.seats || []).join(", ") || "Assigned"}</strong> ({b.ticketCount})</span>
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                  b.source === "POS" ? "bg-amber-500/15 text-amber-300" : "bg-sky-500/15 text-sky-300"
                }`}>
                  {b.source} · {b.paymentMethod}
                </span>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(b)}
                  className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                >
                  Details
                </button>
                {b.status === "CONFIRMED" && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b)}
                    className="flex-1 py-2 bg-red-500/10 hover:bg-red-500 hover:text-black text-red-400 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Cancel / Refund
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[1050px]">
          <thead>
            <tr className="text-text-secondary border-b border-white/10 uppercase text-[10px]">
              <th className="pb-3 font-bold">Booking ID</th>
              <th className="pb-3 font-bold">Customer &amp; Mobile</th>
              <th className="pb-3 font-bold">Movie &amp; Screen</th>
              <th className="pb-3 font-bold">Show Date &amp; Time</th>
              <th className="pb-3 font-bold">Seats (Qty)</th>
              <th className="pb-3 font-bold">Amount</th>
              <th className="pb-3 font-bold">Payment / Source</th>
              <th className="pb-3 font-bold">Status</th>
              <th className="pb-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {bookingsList.map((b) => (
              <tr key={b.id} className="hover:bg-white/[0.02]">
                <td className="py-3.5 font-mono font-bold text-gold">{b.bookingNumber}</td>
                <td className="py-3.5">
                  <div className="font-bold text-white">{b.customerName}</div>
                  <div className="text-[10px] text-text-muted font-mono">{b.customerMobile}</div>
                </td>
                <td className="py-3.5">
                  <div className="font-semibold text-white">{b.movieTitle}</div>
                  <div className="text-[10px] text-text-secondary">{b.screenName}</div>
                </td>
                <td className="py-3.5 text-text-secondary">
                  <div>{b.showDate || new Date(b.bookingDate).toLocaleDateString()}</div>
                  <div className="text-[10px] font-mono text-gold">{b.showTime}</div>
                </td>
                <td className="py-3.5 font-mono">
                  <span className="text-white font-semibold">{(b.seats || []).join(", ") || "Assigned"}</span>
                  <span className="text-[10px] text-text-muted ml-1">({b.ticketCount})</span>
                </td>
                <td className="py-3.5 font-mono font-bold text-gold">₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}</td>
                <td className="py-3.5">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase mr-1 ${
                    b.source === "POS"
                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/20"
                      : "bg-sky-500/15 text-sky-300 border border-sky-500/20"
                  }`}>
                    {b.source}
                  </span>
                  <span className="text-[10px] text-text-muted block mt-0.5">{b.paymentMethod}</span>
                </td>
                <td className="py-3.5">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                    b.status === "CONFIRMED"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : b.status === "CANCELLED" || b.status === "REFUNDED"
                      ? "bg-red-500/10 text-red-400 border-red-500/20"
                      : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  }`}>
                    {b.status}
                  </span>
                </td>
                <td className="py-3.5 text-right space-x-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className="px-2 py-1 bg-white/5 hover:bg-white/10 text-white rounded text-[10px] font-bold cursor-pointer"
                  >
                    Details
                  </button>
                  {b.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(b)}
                      className="px-2 py-1 bg-red-500/10 hover:bg-red-500 hover:text-black text-red-400 rounded text-[10px] font-bold cursor-pointer"
                    >
                      Cancel / Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {!loading && bookingsList.length === 0 && (
          <div className="text-center py-12 text-text-muted space-y-2">
            <Ticket className="w-10 h-10 mx-auto opacity-20" />
            <p className="text-xs">No bookings found for the selected filters.</p>
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-white/10 rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white font-mono">{selectedBooking.bookingNumber}</h3>
                <p className="text-[11px] text-text-secondary">
                  Booked {new Date(selectedBooking.bookingDate).toLocaleString()} ({selectedBooking.source})
                </p>
              </div>
              <button type="button" onClick={() => setSelectedBooking(null)} className="text-text-muted hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-black/30 p-4 rounded-xl border border-white/5">
              <div><span className="text-text-muted block">Customer</span><strong className="text-white">{selectedBooking.customerName}</strong></div>
              <div><span className="text-text-muted block">Mobile</span><strong className="text-white font-mono">{selectedBooking.customerMobile}</strong></div>
              <div><span className="text-text-muted block">Movie</span><strong className="text-white">{selectedBooking.movieTitle}</strong></div>
              <div><span className="text-text-muted block">Screen</span><strong className="text-gold">{selectedBooking.screenName}</strong></div>
              <div><span className="text-text-muted block">Show Timing</span><strong className="text-white">{selectedBooking.showDate} {selectedBooking.showTime}</strong></div>
              <div><span className="text-text-muted block">Seats ({selectedBooking.ticketCount})</span><strong className="text-gold font-mono">{(selectedBooking.seats || []).join(", ")}</strong></div>
              <div><span className="text-text-muted block">Payment Method</span><strong className="text-white">{selectedBooking.paymentMethod}</strong></div>
              <div><span className="text-text-muted block">Total Paid</span><strong className="text-emerald-400 font-mono">₹{selectedBooking.totalAmount}</strong></div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel / Refund Confirmation Modal (Security Code Enabled for Managers) */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmCancelRefund} className="bg-[#121215] border border-red-500/30 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-red-400" />
              Cancel / Refund Booking {cancelTarget.bookingNumber}
            </h3>
            <p className="text-text-secondary">
              Cancelling releases seats <strong>{(cancelTarget.seats || []).join(", ")}</strong> back into live inventory across POS and Online booking.
            </p>
            <label className="flex items-center gap-2 text-white cursor-pointer">
              <input type="checkbox" checked={refundEnabled} onChange={(e) => setRefundEnabled(e.target.checked)} />
              Mark payment (₹{cancelTarget.totalAmount}) as REFUNDED
            </label>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-text-secondary">Cancellation Reason</label>
              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full bg-black/40 border border-white/10 px-3 py-2 rounded-xl text-white"
              />
            </div>
            {!isOwner && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-amber-400">
                  Manager Shift Security Code (Required for Refunds/Cancellations)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter Super Admin / Owner shift code (e.g. ABCD-EFGH)"
                  value={securityCodeInput}
                  onChange={(e) => setSecurityCodeInput(e.target.value)}
                  className="w-full bg-black/60 border border-amber-500/30 px-3 py-2 rounded-xl text-gold font-mono uppercase"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCancelTarget(null)} className="px-3 py-1.5 bg-white/5 rounded-lg text-white cursor-pointer">
                Close
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg cursor-pointer"
              >
                {cancelling ? "Processing..." : "Confirm Cancel / Refund"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
