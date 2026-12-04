import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '../../../context/AppContext';
import {
  CreditCard,
  Printer,
  Search,
  Film,
  Calendar,
  Clock,
  Ticket,
  User,
  Phone,
  CheckCircle2,
  DollarSign,
  QrCode,
  Sparkles,
  Layers,
  Building2,
  RefreshCw,
  AlertCircle,
  FileText,
  History,
  ShieldCheck,
  ChevronRight,
  Receipt,
  ZoomIn,
  ZoomOut,
  RotateCcw
} from 'lucide-react';
import { Show, Booking } from '../../../types';
import { theatreOperationsService } from '../../../services/theatreOperationsService';

interface POSManagementTabProps {
  theatreId?: string | number;
  theatreName?: string;
}

export const POSManagementTab: React.FC<POSManagementTabProps> = ({
  theatreId: propTheatreId,
  theatreName: propTheatreName
}) => {
  const { shows, locations, activeLocationId, userSession } = useApp();

  const effectiveTheatreId = propTheatreId ? String(propTheatreId) : (activeLocationId || 'th_2');
  const effectiveTheatreName = propTheatreName || locations.find(l => String(l.id) === String(effectiveTheatreId))?.name || 'CineVenue Cinema';

  // Sub-view toggle: "terminal" (New POS Sale) or "reconciliation" (Daily Counter Closing & History)
  const [activeSubView, setActiveSubView] = useState<'terminal' | 'reconciliation'>('terminal');

  // Counter Selection
  const [selectedCounter, setSelectedCounter] = useState<string>('Counter 1 (Main Box Office)');

  // Load real database shows for this theatre, supplemented by local state if needed
  const [dbShows, setDbShows] = useState<any[]>([]);
  useEffect(() => {
    theatreOperationsService
      .getTheatreShowsForDate(effectiveTheatreId)
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setDbShows(list);
      })
      .catch(() => {});
  }, [effectiveTheatreId]);

  const locationShows = useMemo(() => {
    if (dbShows.length > 0) {
      return dbShows.map((s) => ({
        ...s,
        movieTitle: s.movie?.title || s.movieTitle || 'Movie',
        moviePoster: s.movie?.posterUrl || s.moviePoster,
        screenName: s.screen?.name || s.screenName || 'Screen 1',
        time: s.startTime
          ? new Date(s.startTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : (s.timeSlot || s.time || 'Showtime')
      }));
    }
    return shows.filter(s =>
      !effectiveTheatreId ||
      String(s.locationId) === String(effectiveTheatreId) ||
      (s as any).theatreName === effectiveTheatreName
    );
  }, [dbShows, shows, effectiveTheatreId, effectiveTheatreName]);

  const [selectedShowId, setSelectedShowId] = useState<string>(() => locationShows[0]?.id || '');

  // Keep selectedShowId valid when locationShows changes
  useEffect(() => {
    if (locationShows.length > 0 && !locationShows.some(s => s.id === selectedShowId)) {
      setSelectedShowId(locationShows[0].id);
    }
  }, [locationShows, selectedShowId]);

  const activeShow = useMemo(() => {
    return locationShows.find(s => s.id === selectedShowId) || locationShows[0];
  }, [locationShows, selectedShowId]);

  // Canonical Layout Data from Central Backend
  const [layoutRows, setLayoutRows] = useState<any[]>([]);
  const [loadingLayout, setLoadingLayout] = useState(false);
  const [layoutError, setLayoutError] = useState<string | null>(null);

  // Selected seats state
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [selectedSeatPrices, setSelectedSeatPrices] = useState<Record<string, number>>({});
  const [seatZoom, setSeatZoom] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      return Number(Math.max(0.65, Math.min(1, (window.innerWidth - 64) / 520)).toFixed(2));
    }
    return 1.0;
  });

  // Customer & Payment Info
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'POS_CASH' | 'POS_UPI' | 'POS_CARD'>('POS_CASH');

  // Generated Ticket Modal Preview
  const [printedTicket, setPrintedTicket] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Reconciliation data
  const [reconciliationData, setReconciliationData] = useState<any | null>(null);
  const [transactionsList, setTransactionsList] = useState<any[]>([]);
  const [loadingReconciliation, setLoadingReconciliation] = useState(false);

  // 1. Fetch Authoritative Show-wise Seat Status & Canonical Layout
  const fetchShowSeatStatus = useCallback(async (showId: string) => {
    if (!showId) return;
    setLoadingLayout(true);
    setLayoutError(null);
    try {
      const res = await theatreOperationsService.getShowSeatStatus(effectiveTheatreId, showId);
      if (res?.data?.layout?.rows) {
        setLayoutRows(res.data.layout.rows);
      } else {
        setLayoutRows([]);
        setLayoutError('Theatre seat blueprint is not configured yet for this screen.');
      }
    } catch (err: any) {
      setLayoutRows([]);
      setLayoutError(err?.message || 'Unable to load real theatre seat layout from backend.');
    } finally {
      setLoadingLayout(false);
    }
  }, [effectiveTheatreId]);

  useEffect(() => {
    if (activeShow?.id) {
      setSelectedSeats([]);
      setSelectedSeatPrices({});
      fetchShowSeatStatus(activeShow.id);
    }
  }, [activeShow?.id, fetchShowSeatStatus]);

  // Fetch Daily Reconciliation & Cashier Transactions
  const fetchReconciliation = useCallback(async () => {
    setLoadingReconciliation(true);
    try {
      const [recon, txs] = await Promise.all([
        theatreOperationsService.getPOSReconciliation(effectiveTheatreId),
        theatreOperationsService.getPOSTransactions(effectiveTheatreId)
      ]);
      if (recon) setReconciliationData(recon.summary || recon.reconciliation || recon);
      if (txs) setTransactionsList(txs);
    } catch (e) {
      console.warn("Reconciliation fetch error:", e);
    } finally {
      setLoadingReconciliation(false);
    }
  }, [effectiveTheatreId]);

  useEffect(() => {
    if (activeSubView === 'reconciliation') {
      fetchReconciliation();
    }
  }, [activeSubView, fetchReconciliation]);

  // Seat Selection Toggle
  const toggleSeatSelection = (seatCode: string, seatPrice: number) => {
    if (selectedSeats.includes(seatCode)) {
      setSelectedSeats(prev => prev.filter(s => s !== seatCode));
      setSelectedSeatPrices(prev => {
        const next = { ...prev };
        delete next[seatCode];
        return next;
      });
    } else {
      setSelectedSeats(prev => [...prev, seatCode]);
      setSelectedSeatPrices(prev => ({ ...prev, [seatCode]: seatPrice }));
    }
  };

  const [feeQuote, setFeeQuote] = useState<{ ticketSubtotal: number; convenienceFee: number; taxAmount: number; totalAmount: number }>({
    ticketSubtotal: 0,
    convenienceFee: 0,
    taxAmount: 0,
    totalAmount: 0
  });

  const ticketSubtotal = useMemo(() => {
    return selectedSeats.reduce((sum, s) => sum + (selectedSeatPrices[s] || 250), 0);
  }, [selectedSeats, selectedSeatPrices]);

  useEffect(() => {
    if (!activeShow?.id || selectedSeats.length === 0) {
      setFeeQuote({ ticketSubtotal: 0, convenienceFee: 0, taxAmount: 0, totalAmount: 0 });
      return;
    }
    const tickets = selectedSeats.map((s) => ({ price: selectedSeatPrices[s] || 250 }));
    theatreOperationsService
      .calculatePosPrice({ showId: activeShow.id, tickets })
      .then((q) => {
        if (q) {
          setFeeQuote({
            ticketSubtotal: Number(q.ticketAmount ?? ticketSubtotal),
            convenienceFee: Number(q.convenienceFee ?? 0),
            taxAmount: Number(q.taxAmount ?? 0),
            totalAmount: Number(q.totalAmount ?? ticketSubtotal)
          });
        }
      })
      .catch(() => {
        setFeeQuote({ ticketSubtotal, convenienceFee: 0, taxAmount: 0, totalAmount: ticketSubtotal });
      });
  }, [activeShow?.id, selectedSeats, selectedSeatPrices, ticketSubtotal]);

  const totalAmount = feeQuote.totalAmount || ticketSubtotal;

  // Handle Box Office POS Checkout directly through atomic /pos/checkout API
  const handlePOSCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShow || selectedSeats.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const cashierName = userSession?.name || 'Counter Executive';
      const result = await theatreOperationsService.posCheckout(effectiveTheatreId, {
        showId: activeShow.id,
        seats: selectedSeats,
        paymentMethod,
        customerName: customerName.trim() || 'Counter Walk-in Patron',
        customerMobile: customerPhone.trim() || 'N/A',
        counterId: selectedCounter,
        cashierName
      });

      const booked = result.booking;
      const ticketPayload = {
        ...booked,
        counterName: booked.counterId || selectedCounter,
        cashierName: booked.cashierName || cashierName,
        seats: booked.seats || selectedSeats,
        totalAmount: booked.totalAmount || totalAmount,
        paymentMethod: booked.paymentMethod || paymentMethod,
        theatreName: booked.theatreName || effectiveTheatreName,
        movieTitle: booked.movieTitle || activeShow.movieTitle,
        screenName: booked.screenName || activeShow.screenName || 'Screen',
        showDate: activeShow.date || new Date().toISOString().split('T')[0],
        showTime: activeShow.time || 'Showtime',
        ticketCode: booked.bookingNumber,
        qrToken: booked.qrToken
      };

      setPrintedTicket(ticketPayload);
      setSelectedSeats([]);
      setSelectedSeatPrices({});
      setCustomerName('');
      setCustomerPhone('');
      await fetchShowSeatStatus(activeShow.id);
    } catch (err: any) {
      const msg = err?.message || 'POS transaction declined by central booking server';
      setErrorMessage(msg);
      await fetchShowSeatStatus(activeShow.id);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left select-none text-zinc-100">
      
      {/* 1. Header & Counter Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#121215] border border-white/5 p-5 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
            <span className="text-[10px] font-bold text-gold uppercase tracking-wider">
              Central Box Office Counter POS
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-zinc-100 tracking-wide mt-1">
            Walk-in POS Ticket Counter & Thermal Receipt
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Venue: <strong className="text-gold font-bold">{effectiveTheatreName}</strong> • Central Atomic Redis Lock Protection
          </p>
        </div>

        {/* Counter Selection Dropdown & Sub-view Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCounter}
            onChange={(e) => setSelectedCounter(e.target.value)}
            className="bg-[#1A1A1E] border border-white/10 text-xs font-bold text-gold rounded-xl px-3 py-2 focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="Counter 1 (Main Box Office)">Counter 1 (Main Box Office)</option>
            <option value="Counter 2 (Express Ticketing)">Counter 2 (Express Ticketing)</option>
            <option value="Counter 3 (VIP & Member Lounge)">Counter 3 (VIP & Member Lounge)</option>
          </select>

          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-1 flex items-center gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveSubView('terminal')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer border-0 ${
                activeSubView === 'terminal'
                  ? 'bg-gold text-black font-bold shadow-md shadow-gold/20'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
              }`}
            >
              Ticket Terminal
            </button>
            <button
              type="button"
              onClick={() => setActiveSubView('reconciliation')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer border-0 ${
                activeSubView === 'reconciliation'
                  ? 'bg-gold text-black font-bold shadow-md shadow-gold/20'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
              }`}
            >
              Daily Reconciliation
            </button>
          </div>
        </div>
      </div>

      {/* 2. SUB-VIEW: POS TERMINAL */}
      {activeSubView === 'terminal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Show Selector & Interactive Canonical Seat Picker */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Show Selector Carousel */}
            <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 space-y-3 shadow-xl">
              <label className="text-xs font-bold text-gold uppercase tracking-wider block flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gold" /> 1. Select Published Show Slot
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {locationShows.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-3 col-span-3">No shows scheduled for this venue today.</p>
                ) : (
                  locationShows.map(show => {
                    const isSelected = show.id === activeShow?.id;
                    return (
                      <div
                        key={show.id}
                        onClick={() => setSelectedShowId(show.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                          isSelected
                            ? 'bg-gold/15 border-gold text-zinc-100 shadow-md shadow-gold/10'
                            : 'bg-[#1A1A1E] border-white/5 hover:border-white/20 text-zinc-400'
                        }`}
                      >
                        <img
                          src={show.moviePoster || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=200'}
                          alt={show.movieTitle}
                          className="w-10 h-14 rounded object-cover shrink-0"
                        />
                        <div className="space-y-0.5 text-xs overflow-hidden">
                          <div className="font-bold text-zinc-100 truncate">{show.movieTitle}</div>
                          <div className="text-[10px] text-gold font-medium truncate">{show.screenName}</div>
                          <div className="text-[10px] text-zinc-400 font-mono">{show.time || (show as any).timeSlot}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Canonical Auditorium Seat Map Picker */}
            <div className="bg-[#121215] border border-white/5 rounded-2xl p-6 space-y-5 shadow-xl relative">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/5 pb-3">
                <div>
                  <h3 className="text-xs font-bold text-gold uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gold" />
                    <span>2. Canonical Auditorium Seat Blueprint</span>
                  </h3>
                  <span className="text-[10px] text-zinc-400">
                    Audi: {activeShow?.screenName || 'Screen 1'} • Click available seats to select
                  </span>
                </div>

                {/* Seat Category Legend */}
                <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-zinc-800 border border-zinc-600 inline-block" /> Available
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-gold text-black font-bold inline-block" /> Selected
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-red-600/40 border border-red-500/50 inline-block" /> Booked
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-zinc-900 border border-zinc-800 opacity-40 inline-block" /> Blocked
                  </span>
                </div>
              </div>

              {/* The Cinema Screen Indicator */}
              <div className="w-full flex flex-col items-center pt-2">
                <div className="w-3/4 h-2 bg-gradient-to-r from-zinc-700 via-gold to-zinc-700 rounded-full shadow-lg shadow-gold/20" />
                <span className="text-[9px] text-zinc-500 tracking-[0.3em] uppercase mt-1">Screen / Stage Direction</span>
              </div>

              {/* Auditorium Seats Grid */}
              {loadingLayout ? (
                <div className="py-16 flex flex-col items-center justify-center text-zinc-400 gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-gold" />
                  <span className="text-xs font-mono">Loading canonical auditorium seat blueprint...</span>
                </div>
              ) : layoutError ? (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
                  <AlertCircle className="w-7 h-7 text-amber-400" />
                  <p className="text-xs text-zinc-300 max-w-md">{layoutError}</p>
                  {activeShow?.id && (
                    <button
                      type="button"
                      onClick={() => fetchShowSeatStatus(activeShow.id)}
                      className="px-3 py-1.5 bg-gold/15 hover:bg-gold/25 border border-gold/40 text-gold rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Retry Sync Seat Layout
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Touch Zoom & Fit Bar */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1 bg-[#1A1A1E] border border-white/10 rounded-lg p-1">
                      <button
                        type="button"
                        onClick={() => setSeatZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                        className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-gold rounded cursor-pointer"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatZoom(1.0)}
                        className="px-2 py-1 hover:bg-white/10 text-zinc-300 font-mono text-[10px] font-bold rounded cursor-pointer flex items-center gap-1"
                        title="Reset Zoom"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>{Math.round(seatZoom * 100)}%</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
                        className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-gold rounded cursor-pointer"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono sm:hidden">Swipe / zoom layout</span>
                  </div>

                  <div className="overflow-x-auto overflow-y-auto max-h-[60dvh] py-3 touch-pan-x touch-pan-y">
                    <div
                      style={{ transform: `scale(${seatZoom})`, transformOrigin: 'top left' }}
                      className="min-w-[480px] space-y-2 transition-transform duration-150 pb-4"
                    >
                      {layoutRows.map((row) => (
                      <div key={row.row} className="flex items-center justify-center gap-1 text-xs">
                        <span className="w-6 font-mono font-bold text-zinc-400 text-right pr-2 shrink-0">
                          {row.row}
                        </span>

                        <div className="flex items-center gap-1">
                          {row.seats?.map((st: any) => {
                            const code = st.seatCode || `${row.row}${st.number}`;
                            const isBooked = st.status === 'BOOKED';
                            const isHeld = st.status === 'LOCKED';
                            const isBlocked = st.isBlocked || st.status === 'BLOCKED';
                            const isSelected = selectedSeats.includes(code);
                            const price = st.price || row.price || 250;

                            const isUnavailable = isBooked || isHeld || isBlocked;
                            const seatTitle = `${code} (${st.category || row.category}) - ₹${price}${
                              isBooked
                                ? ` [BOOKED${st.bookingSource ? ` via ${st.bookingSource}` : ''}]`
                                : isHeld
                                ? ' [LOCKED IN CART]'
                                : isBlocked
                                ? ` [BLOCKED: ${st.blockedReason || 'Management Hold'}]`
                                : ''
                            }`;

                            return (
                              <button
                                key={st.id || code}
                                type="button"
                                disabled={isUnavailable}
                                onClick={() => toggleSeatSelection(code, price)}
                                title={seatTitle}
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md text-[10px] font-mono font-bold flex items-center justify-center transition-all ${
                                  isSelected
                                    ? 'bg-gold text-black border border-gold shadow-md shadow-gold/30 scale-105 cursor-pointer'
                                    : isBooked
                                    ? 'bg-red-500/30 text-red-400 border border-red-500/40 cursor-not-allowed opacity-70'
                                    : isHeld
                                    ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40 cursor-not-allowed'
                                    : isBlocked
                                    ? 'bg-rose-950/80 text-rose-400 border border-rose-700/60 cursor-not-allowed'
                                    : 'bg-[#1A1A1E] text-zinc-300 border border-white/10 hover:border-gold hover:text-gold cursor-pointer'
                                }`}
                              >
                                {isBlocked ? '✕' : st.number}
                              </button>
                            );
                          })}
                        </div>

                        <span className="w-6 font-mono font-bold text-zinc-400 text-left pl-2 shrink-0">
                          {row.row}
                        </span>
                      </div>
                    ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Checkout Panel */}
          <div id="pos-checkout-panel" className="lg:col-span-4 space-y-6">
            <div className="bg-[#121215] border border-white/5 rounded-2xl p-6 space-y-5 shadow-xl">
              <h3 className="text-xs font-bold text-gold uppercase tracking-wider border-b border-white/5 pb-3 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-gold" />
                <span>3. Box Office Checkout</span>
              </h3>

              <form onSubmit={handlePOSCheckout} className="space-y-4">
                {/* Walk-in Customer Info */}
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                      Customer Name (Walk-in)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Kumar (or leave blank)"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">
                      Customer Mobile Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-2 pt-2 border-t border-white/5">
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block">
                    Counter Payment Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                    {(
                      [
                        { id: 'POS_CASH', label: 'Cash' },
                        { id: 'POS_UPI', label: 'UPI QR' },
                        { id: 'POS_CARD', label: 'Card Tap' }
                      ] as const
                    ).map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`py-2 rounded-xl text-center border transition-all cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'bg-gold text-black border-gold shadow-md shadow-gold/20'
                            : 'bg-[#1A1A1E] text-zinc-400 border-white/5 hover:border-white/20'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary Box */}
                <div className="bg-[#0A0A0B] p-4 rounded-xl border border-white/5 space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Counter Terminal:</span>
                    <span className="font-mono text-zinc-200">{selectedCounter.split(' (')[0]}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Selected Seats ({selectedSeats.length}):</span>
                    <span className="font-mono text-gold font-bold">{selectedSeats.join(', ') || 'None'}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Tickets Subtotal:</span>
                    <span className="font-mono text-zinc-200">₹{feeQuote.ticketSubtotal || ticketSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Convenience Fee + GST:</span>
                    <span className="font-mono text-zinc-200">₹{(feeQuote.convenienceFee + feeQuote.taxAmount).toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-white/5 flex justify-between font-bold text-sm text-zinc-100">
                    <span>Total Payable:</span>
                    <span className="text-gold font-mono text-base">₹{totalAmount}</span>
                  </div>
                </div>

                {errorMessage && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={selectedSeats.length === 0 || isSubmitting}
                  className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    selectedSeats.length > 0 && !isSubmitting
                      ? 'bg-gold hover:bg-gold-light text-black shadow-lg shadow-gold/20 cursor-pointer'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
                  }`}
                >
                  <Printer className="w-4 h-4" />
                  {isSubmitting ? 'Confirming with Core DB...' : `Generate & Print Ticket (₹${totalAmount})`}
                </button>
              </form>
            </div>
          </div>

        </div>
      )}

      {/* 3. SUB-VIEW: DAILY RECONCILIATION & CASHIER HISTORY */}
      {activeSubView === 'reconciliation' && (
        <div className="space-y-6">
          
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#121215] border border-white/10 p-5 rounded-2xl space-y-1 shadow-xl">
              <span className="text-[10px] text-zinc-400 uppercase font-bold block">Total Reconciled Collections</span>
              <span className="text-2xl font-mono font-bold text-gold block">
                ₹{(reconciliationData?.totalPosRevenue ?? reconciliationData?.totalReconciled ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                {reconciliationData?.transactionsCount ?? reconciliationData?.totalTransactions ?? 0} counter transactions
              </span>
            </div>

            <div className="bg-[#121215] border border-white/10 p-5 rounded-2xl space-y-1 shadow-xl">
              <span className="text-[10px] text-zinc-400 uppercase font-bold block">Cash Register Total</span>
              <span className="text-2xl font-mono font-bold text-emerald-400 block">
                ₹{(reconciliationData?.cashRevenue ?? reconciliationData?.breakdown?.cash?.amount ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                Direct cash receipts
              </span>
            </div>

            <div className="bg-[#121215] border border-white/10 p-5 rounded-2xl space-y-1 shadow-xl">
              <span className="text-[10px] text-zinc-400 uppercase font-bold block">UPI QR Collections</span>
              <span className="text-2xl font-mono font-bold text-sky-400 block">
                ₹{(reconciliationData?.upiRevenue ?? reconciliationData?.breakdown?.upi?.amount ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                UPI QR counter settlements
              </span>
            </div>

            <div className="bg-[#121215] border border-white/10 p-5 rounded-2xl space-y-1 shadow-xl">
              <span className="text-[10px] text-zinc-400 uppercase font-bold block">Card Swipe / Tap Total</span>
              <span className="text-2xl font-mono font-bold text-purple-400 block">
                ₹{(reconciliationData?.cardRevenue ?? reconciliationData?.breakdown?.card?.amount ?? 0).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-zinc-500 font-mono">
                POS terminal card receipts
              </span>
            </div>
          </div>

          {/* Cashier Reconciliation Table */}
          <div className="bg-[#121215] border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-white/5 pb-3">
              <h3 className="text-xs font-bold text-gold uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gold" />
                <span>Cashier-wise Tally & Closing Balance</span>
              </h3>
              <button
                type="button"
                onClick={fetchReconciliation}
                className="text-xs text-gold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReconciliation ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            {/* Mobile Cashier Cards */}
            <div className="md:hidden space-y-2.5">
              {(reconciliationData?.cashiers || []).length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-500">
                  No transactions registered on counters today.
                </div>
              ) : (
                reconciliationData.cashiers.map((c: any, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-zinc-100 truncate">{c.cashierName}</span>
                      <span className="font-mono font-bold text-xs text-gold shrink-0">₹{c.total}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono pt-1 border-t border-white/5">
                      <div><span className="text-zinc-500 block">Txns</span>{c.count}</div>
                      <div><span className="text-zinc-500 block">Cash</span><span className="text-emerald-400">₹{c.cash}</span></div>
                      <div><span className="text-zinc-500 block">UPI</span><span className="text-sky-400">₹{c.upi}</span></div>
                      <div><span className="text-zinc-500 block">Card</span><span className="text-purple-400">₹{c.card}</span></div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-zinc-400 border-b border-white/5">
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Cashier / Counter Staff</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Transactions</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Cash Total</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">UPI Total</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Card Total</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px] text-right">Total Collection</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(reconciliationData?.cashiers || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-zinc-500">
                        No transactions registered on counters today.
                      </td>
                    </tr>
                  ) : (
                    reconciliationData.cashiers.map((c: any, idx: number) => (
                      <tr key={idx} className="hover:bg-white/[0.01]">
                        <td className="py-3.5 font-bold text-zinc-200">{c.cashierName}</td>
                        <td className="py-3.5 font-mono text-zinc-400">{c.count}</td>
                        <td className="py-3.5 font-mono text-emerald-400">₹{c.cash}</td>
                        <td className="py-3.5 font-mono text-sky-400">₹{c.upi}</td>
                        <td className="py-3.5 font-mono text-purple-400">₹{c.card}</td>
                        <td className="py-3.5 font-mono font-bold text-gold text-right">₹{c.total}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Counter Transactions Table */}
          <div className="bg-[#121215] border border-white/10 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
            <h3 className="text-xs font-bold text-gold uppercase tracking-wider border-b border-white/5 pb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-gold" />
              <span>Counter POS Transaction Log ({transactionsList.length})</span>
            </h3>

            {/* Mobile Counter Transaction Cards */}
            <div className="md:hidden space-y-2.5">
              {transactionsList.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-500">
                  No transactions found for today.
                </div>
              ) : (
                transactionsList.map((t) => (
                  <div key={t.bookingId} className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[11px] text-zinc-300">{t.posReference}</span>
                      <span className="font-mono font-bold text-xs text-gold">₹{t.totalAmount}</span>
                    </div>
                    <div className="font-bold text-xs text-zinc-100 truncate">{t.movieTitle}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <span>{t.screenName} · <span className="font-mono text-gold">{Array.isArray(t.seats) ? t.seats.join(', ') : t.seats}</span></span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-500/20 text-amber-400">
                          {t.paymentMethod}
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {new Date(t.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-zinc-400 border-b border-white/5">
                    <th className="pb-3 uppercase tracking-wider text-[10px]">POS Ref #</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Movie Film</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Audi Screen</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Seats</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Payment Method</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px]">Amount</th>
                    <th className="pb-3 uppercase tracking-wider text-[10px] text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactionsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-zinc-500">
                        No transactions found for today.
                      </td>
                    </tr>
                  ) : (
                    transactionsList.map((t) => (
                      <tr key={t.bookingId} className="hover:bg-white/[0.01]">
                        <td className="py-3 font-mono font-bold text-zinc-300">{t.posReference}</td>
                        <td className="py-3 font-bold text-zinc-100">{t.movieTitle}</td>
                        <td className="py-3 text-zinc-400">{t.screenName}</td>
                        <td className="py-3 font-mono text-gold font-bold">
                          {Array.isArray(t.seats) ? t.seats.join(', ') : t.seats}
                        </td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-400">
                            {t.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 font-mono font-bold text-zinc-100">₹{t.totalAmount}</td>
                        <td className="py-3 font-mono text-zinc-500 text-right">
                          {new Date(t.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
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

      {/* Floating Mobile Quick Summary Bar when Seats Selected */}
      {activeSubView === 'terminal' && selectedSeats.length > 0 && (
        <div className="lg:hidden fixed bottom-16 left-3 right-3 z-30 bg-[#18181D]/95 backdrop-blur-md border border-gold/40 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center justify-between gap-2 pb-safe hide-on-keyboard">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-gold truncate">
              {selectedSeats.length} Seat(s): {selectedSeats.join(', ')}
            </div>
            <div className="text-xs font-mono font-extrabold text-white">
              Total: ₹{totalAmount}
            </div>
          </div>
          <button
            type="button"
            onClick={() => document.getElementById('pos-checkout-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="px-3.5 py-2 rounded-xl bg-gold text-black text-xs font-bold shrink-0 cursor-pointer"
          >
            Checkout
          </button>
        </div>
      )}

      {/* 4. Thermal Print Ticket Modal Preview */}
      {printedTicket && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] text-zinc-950 border-2 border-gold rounded-3xl p-5 sm:p-6 max-w-sm w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl relative font-sans text-xs">
            
            {/* Ticket Header */}
            <div className="text-center space-y-1 border-b-2 border-dashed border-zinc-400 pb-3">
              <div className="font-serif text-lg font-black tracking-wider text-zinc-950">
                CINEVENUE CINEMAS
              </div>
              <div className="text-[10px] font-bold text-amber-900 uppercase tracking-widest">
                OFFICIAL BOX OFFICE ADMISSION PASS
              </div>
              <div className="text-[11px] font-semibold text-zinc-700">{printedTicket.theatreName}</div>
              <div className="text-[9px] text-zinc-500 font-mono">
                {printedTicket.counterName} • {printedTicket.cashierName}
              </div>
            </div>

            {/* Ticket Details */}
            <div className="space-y-2">
              <div>
                <span className="text-[9px] text-zinc-500 uppercase font-bold block">Feature Presentation</span>
                <span className="font-bold text-sm text-zinc-900 block">{printedTicket.movieTitle}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-zinc-800">
                <div>
                  <span className="text-[9px] text-zinc-500 uppercase font-bold block">Auditorium</span>
                  <span className="font-bold">{printedTicket.screenName}</span>
                </div>
                <div>
                  <span className="text-[9px] text-zinc-500 uppercase font-bold block">Date & Showtime</span>
                  <span className="font-bold">{printedTicket.showDate} • {printedTicket.showTime}</span>
                </div>
              </div>

              {/* Booked Seats Block */}
              <div className="bg-amber-100/70 p-3 rounded-xl border border-amber-300 space-y-0.5 text-center">
                <span className="text-[9px] font-bold text-amber-900 uppercase block">Reserved Seat(s)</span>
                <span className="font-mono text-base font-extrabold text-amber-950 tracking-widest block">
                  {Array.isArray(printedTicket.seats) ? printedTicket.seats.join(', ') : printedTicket.seats}
                </span>
                <span className="text-[9px] text-amber-800 font-medium">Standard Seating Class</span>
              </div>

              {/* Financial Tally */}
              <div className="border-t border-dashed border-zinc-300 pt-2 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Total Amount Paid:</span>
                  <span className="font-mono font-bold text-zinc-900 text-sm">₹{printedTicket.totalAmount}</span>
                </div>
                <div className="flex justify-between text-[10px] text-zinc-600">
                  <span>Payment Mode:</span>
                  <span className="font-mono font-bold uppercase">{printedTicket.paymentMethod}</span>
                </div>
                <div className="flex justify-between text-[10px] text-zinc-600">
                  <span>Customer:</span>
                  <span>{printedTicket.customerName || 'Counter Walk-in Patron'}</span>
                </div>
              </div>
            </div>

            {/* QR Code turnstile admission */}
            <div className="bg-white p-3 rounded-2xl border border-zinc-300 text-center space-y-1">
              <div className="w-28 h-28 mx-auto bg-zinc-950 rounded-xl p-2 flex items-center justify-center">
                <QrCode className="w-full h-full text-amber-400" />
              </div>
              <div className="font-mono text-[11px] font-bold text-zinc-900 tracking-wider">
                {printedTicket.ticketCode}
              </div>
              <div className="text-[9px] text-zinc-500">Scan at turnstile barrier for instant admission</div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border-0"
              >
                <Printer className="w-4 h-4" /> Print Thermal Ticket
              </button>
              <button
                type="button"
                onClick={() => setPrintedTicket(null)}
                className="py-2.5 px-4 rounded-xl bg-zinc-900 text-zinc-100 font-bold text-xs hover:bg-zinc-800 transition-colors cursor-pointer border-0"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};