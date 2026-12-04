import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Layers,
  Calendar,
  Clock,
  Film,
  RefreshCw,
  Cpu,
  CheckCircle,
  AlertTriangle,
  X,
  Ticket,
  Lock,
  Unlock,
  Ban,
  Radio,
  ChevronRight,
  ChevronLeft,
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  UserCheck,
  CheckCircle2,
  Sliders,
  Printer,
  Save,
  Plus
} from "lucide-react";
import { Theatre } from "../../../../types";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

interface SeatLayoutProps {
  theatre: Theatre;
  onUpdateTheatre?: (t: Theatre) => void;
  onNavigateTab?: (tab: string) => void;
}

export type SeatShowStatus = "AVAILABLE" | "BOOKED" | "LOCKED" | "BLOCKED" | "CHECKED_IN" | "UNAVAILABLE" | "UNKNOWN";

export interface SeatItem {
  id: string;
  row: string;
  number: string;
  seatCode: string;
  category: "SILVER" | "GOLD" | "PLATINUM" | "REGULAR" | "PREMIUM" | "RECLINER" | "WHEELCHAIR" | "COMPANION" | "SOFA" | "COUPLE" | string;
  price: number;
  colIndex: number;
  isAisleGap?: boolean;
  isWheelchair?: boolean;
  isCompanion?: boolean;
  isBlocked?: boolean;
  status: SeatShowStatus;
  bookingRef?: string;
  bookingId?: string;
  bookingSource?: string;
  isCheckedIn?: boolean;
  lastUpdated?: string;
}

export interface RowItem {
  row: string;
  category: string;
  price: number;
  seats: SeatItem[];
}

export interface ScreenOption {
  id: string;
  name: string;
  capacity?: number;
  screenType?: string;
}

export interface ShowOption {
  id: string;
  movieTitle?: string;
  movieName?: string;
  timeSlot?: string;
  startTime?: string;
  date?: string;
  posterUrl?: string;
  format?: string;
  [key: string]: any;
}

export interface LayoutSummary {
  showId?: string;
  movieTitle?: string;
  theatreId?: string;
  theatreName?: string;
  screenId?: string;
  screenName?: string;
  showDate?: string;
  showTime?: string;
  totalConfiguredSeats?: number;
  sellableSeats?: number;
  bookedSeats?: number;
  checkedInSeats?: number;
  temporarilyHeldSeats?: number;
  blockedSeats?: number;
  remainingAvailableSeats?: number;
  occupancyPercentage?: number;
  occupancyPercent?: number;
  grossBookingAmount?: number;
  isPosIntegrated?: boolean;
  posProvider?: string;
  posConnectionStatus?: string;
  lastSyncedAt?: string | null;
  isStale?: boolean;
  syncWarning?: string;
  [key: string]: any;
}

export interface PosIntegrationInfo {
  provider: string;
  status: string;
  lastSync: string | null;
}

export default function SeatLayout({ theatre, onNavigateTab }: SeatLayoutProps) {
  // 1. Selector States
  const [screens, setScreens] = useState<ScreenOption[]>([]);
  const [selectedScreenId, setSelectedScreenId] = useState<string>("");
  const [shows, setShows] = useState<ShowOption[]>([]);
  const [selectedShowId, setSelectedShowId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });

  // 2. Data States
  const [layoutRows, setLayoutRows] = useState<RowItem[]>([]);
  const [screenType, setScreenType] = useState<string>("DOLBY_ATMOS");
  const [summary, setSummary] = useState<LayoutSummary | null>(null);
  const [bookingsList, setBookingsList] = useState<any[]>([]);
  const [posInfo, setPosInfo] = useState<PosIntegrationInfo>({
    provider: "CineVenue Native",
    status: "STANDALONE",
    lastSync: null
  });

  // 3. UI, Zoom, Pan & Fullscreen States
  const [zoom, setZoom] = useState<number>(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return Number(Math.max(0.45, Math.min(0.85, (window.innerWidth - 36) / 720)).toFixed(2));
    }
    return 1.0;
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // 4. Selection & Inspector States
  const [selectedSeat, setSelectedSeat] = useState<SeatItem | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [bookingSearchQuery, setBookingSearchQuery] = useState<string>("");

  // 5. Loading & Feedback States
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [syncingPos, setSyncingPos] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());

  // 6. Layout Customization & Permanent DB Persistence
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editTool, setEditTool] = useState<"SILVER" | "GOLD" | "PLATINUM" | "RECLINER" | "WHEELCHAIR" | "BLOCKED" | "AVAILABLE">("GOLD");
  const [savingLayout, setSavingLayout] = useState<boolean>(false);

  // 6B. Seat Blocking Reason Modal & Audit History
  const [blockModalSeat, setBlockModalSeat] = useState<SeatItem | null>(null);
  const [blockReason, setBlockReason] = useState<string>("");
  const [blockCategory, setBlockCategory] = useState<"VIP" | "MAINTENANCE" | "MANAGEMENT" | "TECHNICAL" | "OTHER">("VIP");
  const [blockHistory, setBlockHistory] = useState<any[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);

  const categoryPrices: Record<string, number> = {
    SILVER: 180,
    GOLD: 250,
    PREMIUM: 300,
    PLATINUM: 320,
    RECLINER: 450,
    WHEELCHAIR: 180,
    REGULAR: 200
  };

  const handleSeatClickInEditMode = (rowName: string, seatIdx: number) => {
    setLayoutRows(prev => {
      const copy = JSON.parse(JSON.stringify(prev));
      const targetRow = copy.find((r: any) => r.row === rowName);
      if (!targetRow || !targetRow.seats[seatIdx]) return prev;

      const st = targetRow.seats[seatIdx];
      if (editTool === "BLOCKED") {
        st.isBlocked = !st.isBlocked;
        st.status = st.isBlocked ? "BLOCKED" : "AVAILABLE";
      } else if (editTool === "AVAILABLE") {
        st.isBlocked = false;
        st.status = "AVAILABLE";
      } else {
        st.category = editTool;
        st.price = categoryPrices[editTool] || 250;
      }
      return copy;
    });
  };

  const handleAddRow = () => {
    const nextLetter = String.fromCharCode(65 + layoutRows.length);
    const newSeatsCount = layoutRows[0]?.seats?.length || 14;
    const newSeats: SeatItem[] = Array.from({ length: newSeatsCount }, (_, i) => ({
      id: `seat-${nextLetter}-${i + 1}`,
      row: nextLetter,
      number: String(i + 1),
      seatCode: `${nextLetter}${i + 1}`,
      category: "REGULAR",
      price: 200,
      colIndex: i + 1,
      status: "AVAILABLE"
    }));

    setLayoutRows(prev => [
      ...prev,
      {
        row: nextLetter,
        category: "REGULAR",
        price: 200,
        seats: newSeats
      }
    ]);
    showNotification(`Row ${nextLetter} added to layout blueprint.`, "success");
  };

  const handleSaveLayoutToDatabase = async () => {
    if (!selectedScreenId) return;
    setSavingLayout(true);
    try {
      const totalSeats = layoutRows.reduce((acc, r) => acc + (r.seats?.length || 0), 0);
      const res = await theatreOperationsService.saveScreenSeatLayout(theatre.id, selectedScreenId, {
        screenType,
        capacity: totalSeats,
        rows: layoutRows
      });

      if (res.success || res.screen) {
        showNotification(`Independent seat layout permanently saved to database! (${totalSeats} seats configured)`, "success");
        setIsEditMode(false);
      } else {
        showNotification("Failed to save layout to database", "error");
      }
    } catch (err: any) {
      showNotification(err?.message || "Error saving layout", "error");
    } finally {
      setSavingLayout(false);
    }
  };

  // Show action notification helper
  const showNotification = (text: string, type: "success" | "error" = "success") => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 4000);
  };

  // 1. Load screens for this theatre
  useEffect(() => {
    let isMounted = true;
    async function loadScreens() {
      try {
        setLoading(true);
        const data = await theatreOperationsService.getTheatreScreens(theatre.id);
        if (!isMounted) return;

        if (data.screens && data.screens.length > 0) {
          setScreens(data.screens);
          setSelectedScreenId(data.screens[0].id);
        }
        if (data.theatre?.posIntegration) {
          setPosInfo({
            provider: data.theatre.posIntegration.provider,
            status: data.theatre.posIntegration.status,
            lastSync: data.theatre.posIntegration.lastSync
          });
        }
      } catch (err: any) {
        console.error("Failed to load screens:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadScreens();
    return () => {
      isMounted = false;
    };
  }, [theatre.id]);

  // 2. Load shows when screen or date changes
  useEffect(() => {
    let isMounted = true;
    async function loadShows() {
      if (!selectedScreenId) return;
      try {
        const showList = await theatreOperationsService.getTheatreShowsForDate(
          theatre.id,
          selectedDate,
          selectedScreenId
        );
        if (!isMounted) return;

        setShows(showList);
        if (showList.length > 0) {
          setSelectedShowId(showList[0].id);
        } else {
          setSelectedShowId("");
          loadPhysicalScreenLayout(selectedScreenId);
        }
      } catch (err) {
        console.error("Failed to load shows:", err);
      }
    }

    loadShows();
    return () => {
      isMounted = false;
    };
  }, [theatre.id, selectedScreenId, selectedDate]);

  // 3. Fallback physical layout when no show is selected
  async function loadPhysicalScreenLayout(screenId: string) {
    try {
      setLoading(true);
      const layout = await theatreOperationsService.getScreenSeatLayout(theatre.id, screenId);
      if (layout) {
        setLayoutRows(layout.rows || []);
        setScreenType(layout.screenType || "DOLBY_ATMOS");
        setSummary({
          showId: "",
          movieTitle: "No Show Scheduled",
          theatreId: String(theatre.id),
          theatreName: theatre.name,
          screenId,
          screenName: layout.screenName,
          showDate: selectedDate,
          showTime: "N/A",
          totalConfiguredSeats: layout.capacity || 0,
          sellableSeats: layout.capacity || 0,
          bookedSeats: 0,
          checkedInSeats: 0,
          temporarilyHeldSeats: 0,
          blockedSeats: (layout.rows || []).reduce(
            (acc: number, r: any) => acc + (r.seats?.filter((s: any) => s.isBlocked)?.length || 0),
            0
          ),
          remainingAvailableSeats: layout.capacity || 0,
          occupancyPercentage: 0,
          grossBookingAmount: 0,
          isPosIntegrated: layout.posConnectionStatus === "CONNECTED",
          posProvider: layout.posProvider,
          posConnectionStatus: layout.posConnectionStatus,
          lastSyncedAt: layout.lastSync,
          isStale: false,
          syncWarning: "No show scheduled for this slot. Displaying physical screen blueprint."
        });
        setBookingsList([]);
      }
    } catch (err) {
      console.error("Failed to load physical layout:", err);
    } finally {
      setLoading(false);
    }
  }

  // 4. Authoritative Show Seat Status & Bookings Fetch
  const fetchShowData = useCallback(async (showId: string) => {
    if (!showId) return;
    try {
      const [statusRes, bookings] = await Promise.all([
        theatreOperationsService.getShowSeatStatus(theatre.id, showId),
        theatreOperationsService.getShowBookings(theatre.id, showId)
      ]);

      if (statusRes?.data) {
        setSummary(statusRes.data.summary);
        setLayoutRows(statusRes.data.layout?.rows || []);
        setScreenType(statusRes.data.layout?.screenType || "DOLBY_ATMOS");
        if (statusRes.data.summary.posProvider) {
          setPosInfo({
            provider: statusRes.data.summary.posProvider,
            status: statusRes.data.summary.posConnectionStatus,
            lastSync: statusRes.data.summary.lastSyncedAt
          });
        }
      }

      setBookingsList(bookings || []);
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error("Failed to load show seat status:", err);
    }
  }, [theatre.id]);

  useEffect(() => {
    if (selectedShowId) {
      setLoading(true);
      fetchShowData(selectedShowId).finally(() => setLoading(false));
    }
  }, [selectedShowId, fetchShowData]);

  // 5. Background Polling (Every 10 seconds for live synchronization)
  useEffect(() => {
    if (!selectedShowId) return;
    const interval = setInterval(() => {
      fetchShowData(selectedShowId);
    }, 10000);
    return () => clearInterval(interval);
  }, [selectedShowId, fetchShowData]);

  // Active Show Details
  const activeShow = useMemo(() => {
    return shows.find(s => s.id === selectedShowId);
  }, [shows, selectedShowId]);

  // Highlighted seat codes when a booking is selected
  const highlightedSeatCodes = useMemo(() => {
    if (!selectedBooking) return new Set<string>();
    const codes = Array.isArray(selectedBooking.seats) ? selectedBooking.seats : [selectedBooking.seats];
    return new Set<string>(codes.map((c: string) => String(c).toUpperCase().trim()));
  }, [selectedBooking]);

  // Filtered Bookings List
  const filteredBookings = useMemo(() => {
    if (!bookingSearchQuery) return bookingsList;
    const q = bookingSearchQuery.toLowerCase().trim();
    return bookingsList.filter((b: any) =>
      b.bookingNumber?.toLowerCase().includes(q) ||
      b.customerName?.toLowerCase().includes(q) ||
      b.customerPhone?.toLowerCase().includes(q) ||
      (Array.isArray(b.seats) && b.seats.some((s: string) => s.toLowerCase().includes(q))) ||
      b.ticketCode?.toLowerCase().includes(q)
    );
  }, [bookingsList, bookingSearchQuery]);

  // 6. Handle Seat Click
  const handleSeatClick = (seat: SeatItem) => {
    setSelectedSeat(seat);

    // If booked, locate and select its booking in the right panel
    if (seat.bookingRef || seat.bookingId) {
      const match = bookingsList.find(b =>
        b.id === seat.bookingId ||
        b.bookingNumber === seat.bookingRef ||
        seat.bookingRef?.includes(b.bookingNumber) ||
        (Array.isArray(b.seats) && b.seats.includes(seat.seatCode))
      );
      if (match) {
        setSelectedBooking(match);
      }
    } else {
      setSelectedBooking(null);
    }
  };

  // 7. Handle Guest Check-in Action
  const handleCheckInGuest = async (bookingId: string) => {
    if (!selectedShowId || !bookingId) return;
    try {
      const res = await theatreOperationsService.checkInShowBooking(theatre.id, selectedShowId, bookingId);
      showNotification(res.message || "Guest admission confirmed. Turnstile cleared.", "success");
      // Refresh status
      await fetchShowData(selectedShowId);
    } catch (err: any) {
      showNotification(err.message || "Failed to process check-in", "error");
    }
  };

  // 8. Handle Staff Block / Release Seat (with Mandatory Reason for Blocking)
  const handleToggleBlockSeat = async (seat: SeatItem) => {
    if (!selectedScreenId) return;
    if (seat.isBlocked || seat.status === "BLOCKED") {
      try {
        await theatreOperationsService.releaseSeat(
          theatre.id,
          selectedScreenId,
          seat.seatCode,
          "Released by theatre operator"
        );
        showNotification(`Seat ${seat.seatCode} released and is now Available.`, "success");
        await fetchShowData(selectedShowId);
        setSelectedSeat(null);
      } catch (err: any) {
        showNotification(err.message || "Action declined by server", "error");
      }
    } else {
      setBlockReason("");
      setBlockCategory("VIP");
      setBlockModalSeat(seat);
    }
  };

  const handleConfirmBlockSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScreenId || !blockModalSeat) return;
    if (!blockReason.trim()) {
      showNotification("Blocking reason is mandatory for audit log.", "error");
      return;
    }
    try {
      await theatreOperationsService.blockSeat(
        theatre.id,
        selectedScreenId,
        blockModalSeat.seatCode,
        blockReason.trim(),
        blockCategory
      );
      showNotification(`Seat ${blockModalSeat.seatCode} blocked (${blockCategory}): ${blockReason.trim()}`, "success");
      setBlockModalSeat(null);
      setBlockReason("");
      await fetchShowData(selectedShowId);
      setSelectedSeat(null);
    } catch (err: any) {
      showNotification(err.message || "Action declined by server", "error");
    }
  };

  const handleOpenBlockHistory = async () => {
    if (!selectedScreenId) return;
    try {
      const data = await theatreOperationsService.getBlockingHistory(theatre.id, selectedScreenId);
      setBlockHistory(data?.history || []);
      setIsHistoryModalOpen(true);
    } catch (err: any) {
      showNotification(err?.message || "Failed loading block history", "error");
    }
  };

  // 9. Handle Release Expired Locks
  const handleReleaseExpiredLocks = async () => {
    if (!selectedShowId) return;
    try {
      const res = await theatreOperationsService.releaseExpiredLocks(theatre.id, selectedShowId);
      showNotification(res.message || `Expired locks cleared (${res.releasedCount || 0} released).`, "success");
      await fetchShowData(selectedShowId);
    } catch (err: any) {
      showNotification(err.message || "Failed to release expired locks", "error");
    }
  };

  // 10. Handle Fullscreen Toggle
  const handleToggleFullscreen = () => {
    if (!mapContainerRef.current) return;
    if (!document.fullscreenElement) {
      mapContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Zoom helpers
  const handleZoomIn = () => setZoom(prev => Math.min(2.0, Number((prev + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom(prev => Math.max(0.6, Number((prev - 0.15).toFixed(2))));
  const handleFitToScreen = () => setZoom(1.0);

  // Group layout rows into Sections (Balcony/VIP, Premium, Executive)
  const sections = useMemo(() => {
    const vipRows = layoutRows.filter(r => r.category === "RECLINER" || r.row === "J" || r.row === "K");
    const premRows = layoutRows.filter(r => r.category === "PREMIUM" && r.row !== "J" && r.row !== "K");
    const regRows = layoutRows.filter(r => r.category !== "RECLINER" && r.category !== "PREMIUM");

    return [
      { id: "vip", title: "BALCONY & VIP RECLINER LOUNGE", rows: vipRows },
      { id: "premium", title: "PREMIUM TIER AUDITORIUM", rows: premRows },
      { id: "regular", title: "EXECUTIVE STALLS", rows: regRows }
    ].filter(s => s.rows.length > 0);
  }, [layoutRows]);

  return (
    <div
      ref={mapContainerRef}
      className={`h-full w-full flex flex-col overflow-hidden text-zinc-100 bg-[#0A0A0B] font-sans ${
        isFullscreen ? "p-4" : ""
      }`}
    >
      
      {/* =========================================================================
          TOP CONTEXT & CONTROL BAR
          ========================================================================= */}
      <header className="bg-[#121215] border-b border-white/5 px-4 py-3 shrink-0 flex flex-wrap items-center justify-between gap-3 select-none">
        
        {/* Selected Movie & Show Context Banner */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-12 rounded-lg bg-zinc-800 overflow-hidden shrink-0 border border-white/10 hidden sm:block">
            <img
              src={activeShow?.posterUrl || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=200"}
              alt={activeShow?.movieTitle || "Movie"}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <h1 className="text-sm font-bold text-zinc-100 tracking-wide truncate max-w-xs md:max-w-md">
                {activeShow?.movieTitle || "Live Auditorium Seat Plan"}
              </h1>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-gold/20 text-gold uppercase border border-gold/30">
                {activeShow?.format || "4K Laser"}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5 font-mono">
              Venue: <span className="text-gold font-semibold">{theatre.name}</span> • Audi: {summary?.screenName || "Screen 1"}
            </p>
          </div>
        </div>

        {/* Dynamic Selectors: Screen, Date, Showtime */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Screen Selector */}
          <div className="flex items-center gap-1.5 bg-[#1A1A1E] border border-white/10 rounded-xl px-2.5 py-1.5">
            <Layers className="w-3.5 h-3.5 text-gold shrink-0" />
            <select
              value={selectedScreenId}
              onChange={(e) => setSelectedScreenId(e.target.value)}
              className="bg-transparent text-zinc-200 text-xs font-bold focus:outline-none cursor-pointer"
            >
              {screens.map(sc => (
                <option key={sc.id} value={sc.id} className="bg-[#121215] text-zinc-200">
                  {sc.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Selector */}
          <div className="flex items-center gap-1.5 bg-[#1A1A1E] border border-white/10 rounded-xl px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-gold shrink-0" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-zinc-200 text-xs font-bold focus:outline-none cursor-pointer"
            />
          </div>

          {/* Showtime Selector */}
          <div className="flex items-center gap-1.5 bg-[#1A1A1E] border border-white/10 rounded-xl px-2.5 py-1.5">
            <Clock className="w-3.5 h-3.5 text-gold shrink-0" />
            <select
              value={selectedShowId}
              onChange={(e) => setSelectedShowId(e.target.value)}
              className="bg-transparent text-zinc-200 text-xs font-bold focus:outline-none cursor-pointer"
            >
              {shows.length === 0 ? (
                <option value="" className="bg-[#121215] text-zinc-500">No shows</option>
              ) : (
                shows.map(s => (
                  <option key={s.id} value={s.id} className="bg-[#121215] text-zinc-200">
                    {s.timeSlot} - {s.movieTitle}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Top Quick Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Edit Blueprint & Save to Database */}
          {isEditMode ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveLayoutToDatabase}
                disabled={savingLayout}
                className="px-3 py-1.5 rounded-lg bg-gold hover:bg-gold-light text-black text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border-0 shadow-lg shadow-gold/10"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingLayout ? "Saving..." : "Save to DB"}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditMode(false)}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 text-xs font-bold transition-all cursor-pointer border-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditMode(true)}
              className="px-2.5 py-1.5 rounded-lg bg-gold/10 hover:bg-gold hover:text-black text-gold text-xs font-bold flex items-center gap-1.5 border border-gold/30 transition-all cursor-pointer"
              title="Edit rows, seat categories, and save layout permanently"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Edit Blueprint</span>
            </button>
          )}

          {/* Release Expired Holds */}
          <button
            type="button"
            onClick={handleReleaseExpiredLocks}
            disabled={!selectedShowId}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-gold text-xs font-bold flex items-center gap-1.5 border border-white/5 transition-colors cursor-pointer"
            title="Clean expired locks"
          >
            <Unlock className="w-3.5 h-3.5 text-gold" />
            <span className="hidden md:inline">Release Holds</span>
          </button>

          {/* Refresh Action */}
          <button
            type="button"
            onClick={() => selectedShowId && fetchShowData(selectedShowId)}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-gold transition-colors cursor-pointer border-0"
            title="Refresh Authoritative Inventory"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-gold" : ""}`} />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer border-0"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Toggle Right Booking Sidebar */}
          <button
            type="button"
            onClick={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
            className="p-2 rounded-lg bg-gold/15 text-gold hover:bg-gold/25 transition-colors cursor-pointer border border-gold/30"
            title="Toggle Booking Management Panel"
          >
            {isRightSidebarOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

      </header>

      {/* Edit Mode Palette Banner */}
      {isEditMode && (
        <div className="bg-[#18181D] border-b border-gold/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs z-30">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gold font-mono">
              Paint Tool:
            </span>
            {(["SILVER", "GOLD", "PLATINUM", "RECLINER", "WHEELCHAIR", "BLOCKED"] as const).map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setEditTool(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all border cursor-pointer ${
                  editTool === cat
                    ? "bg-gold text-black border-gold shadow-md"
                    : "bg-white/5 text-zinc-300 border-white/10 hover:border-white/30"
                }`}
              >
                {cat} {cat !== "BLOCKED" && `(₹${categoryPrices[cat]})`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg font-bold text-xs cursor-pointer border-0 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>

            <button
              type="button"
              onClick={handleSaveLayoutToDatabase}
              disabled={savingLayout}
              className="px-4 py-1.5 bg-gold hover:bg-gold-light text-black font-bold text-xs rounded-xl shadow-lg shadow-gold/20 flex items-center gap-1.5 cursor-pointer border-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Layout to DB</span>
            </button>
          </div>
        </div>
      )}

      {/* Action Notification Toast */}
      {actionMessage && (
        <div className={`mx-4 mt-2 p-2.5 rounded-xl text-xs flex items-center justify-between border shadow-lg ${
          actionMessage.type === "success"
            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
            : "bg-red-500/15 border-red-500/30 text-red-300"
        }`}>
          <div className="flex items-center gap-2">
            {actionMessage.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
            <span>{actionMessage.text}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-zinc-400 hover:text-white cursor-pointer border-0 bg-transparent">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =========================================================================
          MAIN 2-COLUMN SPLIT: CENTRE AUDITORIUM MAP + RIGHT BOOKING PANEL
          ========================================================================= */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* =========================================================================
            CENTRE WORKSPACE: LARGE INTERACTIVE AUDITORIUM MAP
            ========================================================================= */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#0D0D11] relative">
          
          {/* Floating Zoom & Canvas Controls Bar */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-1 bg-[#1A1A1E]/90 backdrop-blur-md border border-white/10 rounded-xl p-1 shadow-2xl">
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-gold rounded-lg transition-colors cursor-pointer border-0"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-gold rounded-lg transition-colors cursor-pointer border-0"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              className="px-2 py-1 hover:bg-white/10 text-zinc-300 hover:text-gold rounded-lg font-mono text-[10px] font-bold transition-colors cursor-pointer border-0 flex items-center gap-1"
              title="Fit to Screen (100%)"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{Math.round(zoom * 100)}%</span>
            </button>
          </div>

          {/* Canvas Scroll & Pan Wrapper */}
          <div className="flex-1 overflow-auto pt-14 sm:pt-16 p-3 sm:p-6 md:p-10 flex flex-col items-start md:items-center justify-start select-none no-scrollbar touch-pan-x touch-pan-y">
            
            {/* Scaled Auditorium Container */}
            <div
              style={{ transform: `scale(${zoom})` }}
              className="origin-top-left md:origin-top transition-transform duration-200 flex flex-col items-center space-y-8 min-w-[720px] pb-16"
            >
              
              {/* Cinema Screen Curved Stage Visual */}
              <div className="w-3/4 max-w-2xl flex flex-col items-center space-y-1 pt-2">
                <div className="w-full h-3 rounded-t-[100px] bg-gradient-to-b from-gold/60 via-gold/30 to-transparent border-t-2 border-gold shadow-[0_-8px_25px_rgba(212,175,55,0.25)]" />
                <span className="text-[10px] font-mono uppercase tracking-[0.35em] text-zinc-400">
                  {summary?.screenName || "AUDITORIUM 1"} • ALL EYES TOWARDS THE SCREEN
                </span>
              </div>

              {/* Auditorium Layout Sections */}
              {loading ? (
                <div className="py-24 flex flex-col items-center justify-center text-zinc-400 space-y-3">
                  <RefreshCw className="w-8 h-8 text-gold animate-spin" />
                  <span className="text-xs font-mono">Loading canonical auditorium seat blueprint...</span>
                </div>
              ) : (
                <div className="space-y-6 w-full flex flex-col items-center">
                  {sections.map(section => (
                    <div key={section.id} className="space-y-2.5 w-full flex flex-col items-center">
                      
                      {/* Section Header Label */}
                      <div className="flex items-center gap-2 px-3 py-1 bg-[#1A1A1E] border border-white/5 rounded-full text-[9px] uppercase font-bold tracking-widest text-zinc-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-gold" />
                        <span>{section.title}</span>
                      </div>

                      {/* Row List in Section */}
                      <div className="space-y-1.5">
                        {section.rows.map(row => (
                          <div key={row.row} className="flex items-center justify-center gap-1.5">
                            
                            {/* Left Row Identifier */}
                            <span className="w-6 text-center font-mono font-bold text-xs text-zinc-500">
                              {row.row}
                            </span>

                            {/* Seat Buttons Grid */}
                            <div className="flex items-center gap-1.5">
                              {row.seats.map((seat, seatIdx) => {
                                const isAvailable = seat.status === "AVAILABLE";
                                const isBooked = seat.status === "BOOKED";
                                const isLocked = seat.status === "LOCKED";
                                const isBlocked = seat.status === "BLOCKED";
                                const isCheckedIn = seat.status === "CHECKED_IN" || seat.isCheckedIn;
                                const isSelected = selectedSeat?.seatCode === seat.seatCode;
                                const isHighlightedByBooking = highlightedSeatCodes.has(seat.seatCode);

                                // Distinct Seat Visual Colors matching Section 3
                                let colorClass = "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500 hover:text-black hover:border-emerald-400 cursor-pointer";

                                if (isBlocked) {
                                  colorClass = "bg-zinc-800 text-zinc-500 border-zinc-700 opacity-40 cursor-not-allowed";
                                } else if (isCheckedIn) {
                                  colorClass = "bg-emerald-900/80 text-emerald-200 border-emerald-600 ring-1 ring-emerald-400 shadow-md shadow-emerald-500/30 cursor-pointer";
                                } else if (isBooked) {
                                  colorClass = "bg-red-500/30 text-red-300 border-red-500/50 hover:border-red-400 cursor-pointer";
                                } else if (isLocked) {
                                  colorClass = "bg-amber-500/30 text-amber-300 border-amber-500/50 animate-pulse cursor-pointer";
                                }

                                if (isHighlightedByBooking || isSelected) {
                                  colorClass = "bg-purple-600 text-white border-purple-300 ring-2 ring-purple-400 shadow-lg shadow-purple-500/50 scale-105 z-10 cursor-pointer";
                                }

                                if (isEditMode) {
                                  if (isBlocked) {
                                    colorClass = "bg-zinc-800 text-zinc-500 border-zinc-700 opacity-60 cursor-pointer hover:border-red-400";
                                  } else if (seat.category === "RECLINER") {
                                    colorClass = "bg-amber-500/20 text-amber-300 border-amber-500/60 ring-1 ring-gold shadow-md cursor-pointer hover:scale-105";
                                  } else if (seat.category === "PLATINUM") {
                                    colorClass = "bg-purple-500/20 text-purple-300 border-purple-500/60 cursor-pointer hover:scale-105";
                                  } else if (seat.category === "GOLD" || seat.category === "PREMIUM") {
                                    colorClass = "bg-yellow-500/20 text-yellow-300 border-yellow-500/60 cursor-pointer hover:scale-105";
                                  } else if (seat.category === "WHEELCHAIR") {
                                    colorClass = "bg-blue-500/20 text-blue-300 border-blue-500/60 cursor-pointer hover:scale-105";
                                  } else {
                                    colorClass = "bg-cyan-500/20 text-cyan-300 border-cyan-500/60 cursor-pointer hover:scale-105";
                                  }
                                }

                                return (
                                  <React.Fragment key={seat.id || seat.seatCode}>
                                    {/* Aisle Gap Divider */}
                                    {seat.isAisleGap && (
                                      <div className="w-5 shrink-0" />
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (isEditMode) {
                                          handleSeatClickInEditMode(row.row, seatIdx);
                                        } else {
                                          handleSeatClick(seat);
                                        }
                                      }}
                                      title={`${seat.seatCode} (${seat.category}) - ₹${seat.price} [${seat.status}]${seat.bookingRef ? ` Ref: ${seat.bookingRef}` : ""}`}
                                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-mono text-[10px] font-bold flex flex-col items-center justify-center transition-all border ${colorClass}`}
                                    >
                                      <span>{seat.number}</span>
                                      {isCheckedIn && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 mt-[-2px]" />
                                      )}
                                    </button>
                                  </React.Fragment>
                                );
                              })}
                            </div>

                            {/* Right Row Identifier */}
                            <span className="w-6 text-center font-mono font-bold text-xs text-zinc-500">
                              {row.row}
                            </span>
                          </div>
                        ))}
                      </div>

                    </div>
                  ))}
                </div>
              )}

            </div>
          </div>

          {/* =========================================================================
              BOTTOM SEAT STATUS COLOURS LEGEND
              ========================================================================= */}
          <footer className="bg-[#121215] border-t border-white/5 px-6 py-2.5 shrink-0 flex flex-wrap items-center justify-between gap-4 select-none text-[10px] font-mono">
            
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-zinc-500 uppercase tracking-widest font-bold">Status Legend:</span>
              
              {/* AVAILABLE – Green */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-400 inline-block" />
                <span className="text-zinc-300">Available</span>
              </div>

              {/* BOOKED – Red */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-red-500/40 border border-red-500 inline-block" />
                <span className="text-zinc-300">Booked</span>
              </div>

              {/* LOCKED – Yellow or Orange */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-400 inline-block" />
                <span className="text-zinc-300">Locked / Hold</span>
              </div>

              {/* SELECTED – Purple or Blue */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-600 border border-purple-400 inline-block" />
                <span className="text-zinc-300">Selected</span>
              </div>

              {/* BLOCKED – Grey */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-zinc-800 border border-zinc-700 opacity-60 inline-block" />
                <span className="text-zinc-300">Blocked</span>
              </div>

              {/* CHECKED-IN – Darker Green */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-900 border border-emerald-600 ring-1 ring-emerald-400 inline-block" />
                <span className="text-zinc-300">Checked-in</span>
              </div>
            </div>

            {/* Live Polling Sync Status Pill */}
            <div className="flex items-center gap-2 bg-[#1A1A1E] px-3 py-1 rounded-full border border-white/5">
              <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span className="text-zinc-400">
                Live Polling (10s) • Synced {lastSyncedAt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            </div>

          </footer>

        </div>

        {/* =========================================================================
            RIGHT SIDEBAR: BOOKING MANAGEMENT PANEL (Bottom sheet on mobile/tablet, docked sidebar on lg+)
            ========================================================================= */}
        {isRightSidebarOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40 lg:hidden"
              onClick={() => setIsRightSidebarOpen(false)}
            />
            <aside className="fixed inset-x-0 bottom-0 max-h-[82dvh] rounded-t-3xl lg:rounded-none lg:static lg:max-h-none lg:h-full w-full lg:w-96 bg-[#121215] border-t lg:border-t-0 lg:border-l border-white/10 lg:border-white/5 flex flex-col justify-between shrink-0 overflow-hidden shadow-2xl z-50 pb-safe lg:pb-0">
            
            {/* Panel Header */}
            <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-xs font-bold text-gold uppercase tracking-wider flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-gold" />
                  <span>Show Booking Operations</span>
                </h3>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {summary?.screenName || "Screen 1"} • {summary?.showTime || "7:30 PM"}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Booking Panel"
                onClick={() => setIsRightSidebarOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer border-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Scrollable Panel Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar text-xs">
              
              {/* 1. Realtime Occupancy & Seat Metrics Strip */}
              <div className="bg-[#18181D] border border-white/5 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">Occupancy Ratio</span>
                  <span className="font-mono font-bold text-gold text-sm">{summary?.occupancyPercentage || 0}%</span>
                </div>
                
                {/* Gauge bar */}
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, summary?.occupancyPercentage || 0)}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-mono text-center">
                  <div className="bg-white/[0.02] p-1.5 rounded-lg">
                    <span className="text-zinc-500 block uppercase">Capacity</span>
                    <span className="font-bold text-zinc-200">{summary?.totalConfiguredSeats || 0}</span>
                  </div>
                  <div className="bg-white/[0.02] p-1.5 rounded-lg">
                    <span className="text-emerald-400 block uppercase">Available</span>
                    <span className="font-bold text-emerald-300">{summary?.remainingAvailableSeats || 0}</span>
                  </div>
                  <div className="bg-white/[0.02] p-1.5 rounded-lg">
                    <span className="text-red-400 block uppercase">Booked</span>
                    <span className="font-bold text-red-300">{summary?.bookedSeats || 0}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-center">
                  <div className="bg-white/[0.02] p-1.5 rounded-lg">
                    <span className="text-amber-400 block uppercase">Active Holds</span>
                    <span className="font-bold text-amber-300">{summary?.temporarilyHeldSeats || 0}</span>
                  </div>
                  <div className="bg-white/[0.02] p-1.5 rounded-lg">
                    <span className="text-emerald-400 block uppercase">Checked In</span>
                    <span className="font-bold text-emerald-400">{summary?.checkedInSeats || 0}</span>
                  </div>
                </div>
              </div>

              {/* 2. Selected Seat Details & Staff Quick Actions */}
              {selectedSeat && (
                <div className="bg-[#18181D] border border-gold/40 rounded-2xl p-4 space-y-3 animate-fade-in shadow-xl">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-[10px] font-bold text-gold uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-gold" /> Selected Seat Inspector
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSeat(null)}
                      className="text-zinc-500 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Seat Code:</span>
                      <span className="font-mono font-bold text-gold text-sm">{selectedSeat.seatCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Row & Number:</span>
                      <span className="font-mono text-zinc-200">Row {selectedSeat.row}, #{selectedSeat.number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Tier Category:</span>
                      <span className="font-bold text-zinc-200">{selectedSeat.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Seat Price:</span>
                      <span className="font-mono font-bold text-zinc-100">₹{selectedSeat.price}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-400">Live Status:</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                        selectedSeat.status === "AVAILABLE"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : selectedSeat.status === "CHECKED_IN"
                          ? "bg-emerald-900 text-emerald-200 border border-emerald-500"
                          : selectedSeat.status === "BOOKED"
                          ? "bg-red-500/20 text-red-300"
                          : selectedSeat.status === "LOCKED"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}>
                        {selectedSeat.status}
                      </span>
                    </div>
                    {selectedSeat.bookingRef && (
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Booking Ref:</span>
                        <span className="font-mono text-gold font-bold">{selectedSeat.bookingRef}</span>
                      </div>
                    )}
                  </div>

                  {/* Staff Seat Actions */}
                  <div className="pt-2 border-t border-white/5 flex flex-col gap-2">
                    {selectedSeat.status === "AVAILABLE" && (
                      <button
                        type="button"
                        onClick={() => handleToggleBlockSeat(selectedSeat)}
                        className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-white/10 flex items-center justify-center gap-1.5"
                      >
                        <Ban className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Block Seat (Staff Hold)</span>
                      </button>
                    )}

                    {selectedSeat.status === "BLOCKED" && (
                      <button
                        type="button"
                        onClick={() => handleToggleBlockSeat(selectedSeat)}
                        className="w-full py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-emerald-500/30 flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Release Seat (Make Available)</span>
                      </button>
                    )}

                    {selectedBooking && !selectedBooking.isCheckedIn && (
                      <button
                        type="button"
                        onClick={() => handleCheckInGuest(selectedBooking.id)}
                        className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Check-in Booking {selectedBooking.bookingNumber}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 3. Selected Booking Details Card */}
              {selectedBooking && (
                <div className="bg-[#18181D] border border-purple-500/40 rounded-2xl p-4 space-y-3 animate-fade-in shadow-xl">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-purple-400" /> Linked Booking Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(null)}
                      className="text-zinc-500 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Booking Ref:</span>
                      <span className="font-mono font-bold text-gold text-sm">{selectedBooking.bookingNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Customer:</span>
                      <span className="font-bold text-zinc-200">{selectedBooking.customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Contact:</span>
                      <span className="font-mono text-zinc-300">{selectedBooking.customerPhone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Seats ({selectedBooking.seatCount || selectedBooking.seats?.length}):</span>
                      <span className="font-mono font-bold text-purple-300">
                        {Array.isArray(selectedBooking.seats) ? selectedBooking.seats.join(", ") : selectedBooking.seats}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Total Paid:</span>
                      <span className="font-mono font-bold text-zinc-100">₹{selectedBooking.totalAmount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Source:</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        selectedBooking.isPos ? "bg-amber-500/20 text-amber-300" : "bg-sky-500/20 text-sky-300"
                      }`}>
                        {selectedBooking.bookingSource || "Online App"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-400">Admission:</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                        selectedBooking.isCheckedIn
                          ? "bg-emerald-900 text-emerald-200 border border-emerald-500"
                          : "bg-zinc-800 text-zinc-400"
                      }`}>
                        {selectedBooking.isCheckedIn ? "Checked In" : "Pending Gate Entry"}
                      </span>
                    </div>
                  </div>

                  {!selectedBooking.isCheckedIn && (
                    <button
                      type="button"
                      onClick={() => handleCheckInGuest(selectedBooking.id)}
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 mt-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Admit & Clear Turnstile</span>
                    </button>
                  )}
                </div>
              )}

              {/* 4. Booking Search & Show Roster Feed */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Bookings for Show ({filteredBookings.length})
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">Click card to highlight seats</span>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search by ref, customer, seat..."
                    value={bookingSearchQuery}
                    onChange={(e) => setBookingSearchQuery(e.target.value)}
                    className="w-full bg-[#18181D] border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-gold"
                  />
                  {bookingSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setBookingSearchQuery("")}
                      className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Booking Cards Feed */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1 no-scrollbar pt-1">
                  {filteredBookings.length === 0 ? (
                    <p className="text-center py-8 text-zinc-500 text-xs">
                      {bookingSearchQuery ? "No bookings match search." : "No bookings registered for this showtime yet."}
                    </p>
                  ) : (
                    filteredBookings.map((b: any) => {
                      const isSelected = selectedBooking?.id === b.id;
                      return (
                        <div
                          key={b.id}
                          onClick={() => {
                            setSelectedBooking(b);
                            // Also select first seat of booking
                            if (Array.isArray(b.seats) && b.seats.length > 0) {
                              const seatCode = b.seats[0];
                              const found = layoutRows
                                .flatMap(r => r.seats)
                                .find(s => s.seatCode === seatCode);
                              if (found) setSelectedSeat(found);
                            }
                          }}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1 ${
                            isSelected
                              ? "bg-purple-900/30 border-purple-500 shadow-md shadow-purple-500/10"
                              : "bg-[#18181D] border-white/5 hover:border-white/20"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-zinc-100">{b.bookingNumber}</span>
                            <span className="font-mono font-bold text-gold">₹{b.totalAmount}</span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-zinc-400">
                            <span className="truncate max-w-[140px] font-semibold text-zinc-300">{b.customerName}</span>
                            <span className="font-mono text-purple-300 font-bold">
                              {Array.isArray(b.seats) ? b.seats.join(", ") : b.seats}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[9px] font-mono">
                            <span className={b.isPos ? "text-amber-400 font-bold" : "text-sky-400 font-bold"}>
                              {b.bookingSource || "Online"}
                            </span>
                            <span className={b.isCheckedIn ? "text-emerald-400 font-bold" : "text-zinc-500"}>
                              {b.isCheckedIn ? "CHECKED-IN" : "CONFIRMED"}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

            {/* Panel Quick Actions Footer */}
            <div className="p-4 border-t border-white/5 bg-[#0E0E12] space-y-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenBlockHistory}
                className="w-full py-2 bg-white/5 hover:bg-white/10 text-zinc-200 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer border border-white/10"
              >
                <Lock className="w-3.5 h-3.5 text-rose-400" />
                <span>View Seat Blocking Audit History</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab ? onNavigateTab("pos-counter") : null}
                className="w-full py-2.5 bg-gold hover:bg-gold-light text-black font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer border-0 shadow-md shadow-gold/20"
              >
                <Printer className="w-4 h-4" />
                <span>Open POS Counter Terminal</span>
              </button>
            </div>

          </aside>
          </>
        )}

      </div>

      {/* Mandatory Seat Blocking Reason Modal */}
      {blockModalSeat && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmBlockSeat} className="bg-[#121215] border border-white/10 rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4 text-left">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-400" />
              Block Seat {blockModalSeat.seatCode}
            </h3>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Hold Category</label>
              <select
                value={blockCategory}
                onChange={(e) => setBlockCategory(e.target.value as any)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="VIP">VIP Hold</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="MANAGEMENT">Management Hold</option>
                <option value="TECHNICAL">Technical Hold</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Mandatory Blocking Reason</label>
              <input
                type="text"
                required
                placeholder="e.g. Recliner hydraulic service / VIP reservation"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockModalSeat(null)}
                className="px-3 py-1.5 bg-zinc-800 rounded-lg text-xs text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Confirm Block Seat
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Blocking Audit History Modal */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-white/10 rounded-2xl max-w-xl w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold text-white">Seat Blocking &amp; Unblocking Audit Trail</h3>
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="text-xs px-2.5 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
              {blockHistory.length === 0 ? (
                <p className="text-zinc-500 text-center py-6">No blocking events recorded for this screen yet.</p>
              ) : (
                blockHistory.map((h) => (
                  <div key={h.id} className="bg-black/40 border border-white/5 p-3 rounded-xl space-y-1">
                    <div className="flex justify-between">
                      <span className={`font-bold ${h.action === "BLOCK" ? "text-rose-400" : "text-emerald-400"}`}>
                        {h.action} • Seats: {(h.seatCodes || []).join(", ")} ({h.category})
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">{new Date(h.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-zinc-300">Reason: {h.reason}</p>
                    <p className="text-[10px] text-zinc-500">By: {h.blockedBy} ({h.blockedByRole})</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}