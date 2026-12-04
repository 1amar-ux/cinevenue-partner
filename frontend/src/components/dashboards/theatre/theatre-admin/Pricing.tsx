import React, { useState, useEffect, useCallback } from "react";
import {
  DollarSign,
  Layers,
  Save,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Percent,
  Calendar,
  Clock,
  Sparkles,
  ShieldCheck,
  Check
} from "lucide-react";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

interface PricingProps {
  theatreId: number | string;
  onNavigateTab?: (tab: string) => void;
}

interface ScreenOption {
  id: string;
  name: string;
  screenNumber?: number;
  type?: string;
  capacity?: number;
  status?: string;
}

interface CategoryPrice {
  id: string;
  name: string;
  code: "SILVER" | "GOLD" | "PLATINUM" | "RECLINER" | "SOFA" | "WHEELCHAIR";
  basePrice: number;
  description: string;
  color: string;
}

export default function Pricing({ theatreId, onNavigateTab }: PricingProps) {
  const [screens, setScreens] = useState<ScreenOption[]>([]);
  const [selectedScreenId, setSelectedScreenId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Pricing matrix by category
  const [prices, setPrices] = useState<CategoryPrice[]>([
    { id: "1", name: "Silver Tier", code: "SILVER", basePrice: 180, description: "Standard front & lower auditorium seating", color: "text-zinc-300" },
    { id: "2", name: "Gold Tier", code: "GOLD", basePrice: 250, description: "Prime middle acoustic sweet-spot rows", color: "text-amber-400" },
    { id: "3", name: "Platinum Tier", code: "PLATINUM", basePrice: 320, description: "Elevated upper tier with expanded legroom", color: "text-cyan-300" },
    { id: "4", name: "VIP Recliner", code: "RECLINER", basePrice: 450, description: "Motorized plush recliners with private service", color: "text-gold" },
    { id: "5", name: "Couple / Sofa Lounger", code: "SOFA", basePrice: 550, description: "Dual wide-seat loveseats for couples", color: "text-pink-400" },
    { id: "6", name: "Wheelchair Accessible", code: "WHEELCHAIR", basePrice: 180, description: "Step-free companion accessible bay", color: "text-emerald-400" }
  ]);

  // Modifiers
  const [morningDiscount, setMorningDiscount] = useState<number>(15);
  const [weekendSurge, setWeekendSurge] = useState<number>(20);
  const [nightSurge, setNightSurge] = useState<number>(10);
  const [taxIncluded, setTaxIncluded] = useState<boolean>(true);

  // Load screens
  const fetchScreens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await theatreOperationsService.getTheatreScreens(theatreId);
      const rawScreens = data?.screens || (Array.isArray(data) ? data : []);
      if (rawScreens.length > 0) {
        setScreens(rawScreens);
        if (!selectedScreenId || !rawScreens.some((s: any) => s.id === selectedScreenId)) {
          setSelectedScreenId(rawScreens[0].id);
        }
      } else {
        setScreens([
          { id: "scr-1", name: "Screen 1 (IMAX Laser)", capacity: 250, status: "ACTIVE" },
          { id: "scr-2", name: "Screen 2 (Dolby Atmos)", capacity: 180, status: "ACTIVE" }
        ]);
        setSelectedScreenId("scr-1");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load screens");
    } finally {
      setLoading(false);
    }
  }, [theatreId, selectedScreenId]);

  useEffect(() => {
    fetchScreens();
  }, [fetchScreens]);

  const activeScreen = screens.find((s) => s.id === selectedScreenId) || screens[0];
  const capacity = activeScreen?.capacity || 150;

  // Handle Price Change
  const handlePriceChange = (code: string, newPrice: number) => {
    setPrices((prev) =>
      prev.map((p) => (p.code === code ? { ...p, basePrice: Math.max(0, newPrice) } : p))
    );
  };

  // Save Pricing
  const handleSavePricing = async () => {
    if (!selectedScreenId) return;
    setSaving(true);
    setSavedSuccess(false);
    try {
      // Fetch current layout, update seat prices matching category, and persist
      const layout = await theatreOperationsService.getScreenSeatLayout(theatreId, selectedScreenId);
      if (layout && Array.isArray(layout.rows)) {
        const priceMap: Record<string, number> = {};
        prices.forEach((p) => {
          priceMap[p.code] = p.basePrice;
        });

        const updatedRows = layout.rows.map((row: any) => {
          const rowCategory = String(row.category || "GOLD").toUpperCase();
          const rowPrice = priceMap[rowCategory] || row.price || 250;
          const updatedSeats = (row.seats || []).map((seat: any) => {
            const seatCat = String(seat.category || rowCategory).toUpperCase();
            return {
              ...seat,
              price: priceMap[seatCat] || rowPrice
            };
          });

          return {
            ...row,
            price: rowPrice,
            seats: updatedSeats
          };
        });

        await theatreOperationsService.saveScreenSeatLayout(theatreId, selectedScreenId, {
          ...layout,
          rows: updatedRows
        });
      }

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err: any) {
      setError(err?.message || "Error saving pricing matrix");
    } finally {
      setSaving(false);
    }
  };

  // Projected Full-House Revenue
  const estimatedRevenue = Math.round(
    capacity * 0.4 * (prices.find((p) => p.code === "GOLD")?.basePrice || 250) +
    capacity * 0.4 * (prices.find((p) => p.code === "SILVER")?.basePrice || 180) +
    capacity * 0.2 * (prices.find((p) => p.code === "RECLINER")?.basePrice || 450)
  );

  return (
    <div className="space-y-6 text-left select-none text-zinc-100 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#121215] border border-white/5 p-5 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-gold" />
            <h2 className="text-xl md:text-2xl font-display font-bold text-zinc-100 tracking-wide">
              Pricing Management & Tariff Matrix
            </h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Configure dynamic seat tier pricing, day-part yield multipliers, and auditorium surcharges
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchScreens}
            disabled={loading}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-gold rounded-xl transition-all cursor-pointer border-0"
            title="Refresh Screens"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-gold" : ""}`} />
          </button>
          <button
            type="button"
            onClick={handleSavePricing}
            disabled={saving || !selectedScreenId}
            className="px-4 py-2.5 bg-gold hover:bg-gold-light text-black text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border-0 shadow-lg shadow-gold/10 disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 stroke-[2.5]" />}
            <span>{saving ? "Persisting..." : "Save Pricing Matrix"}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {savedSuccess && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-3 text-emerald-400 text-xs shadow-lg">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
          <span>Auditorium pricing matrix permanently synchronized and saved to database!</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-400 text-xs">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Screen Selection & KPI Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Screen Selector Box */}
        <div className="lg:col-span-8 bg-[#121215] border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>Select Auditorium Screen</span>
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">
              {screens.length} Screens Configured
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {screens.map((scr) => (
              <button
                key={scr.id}
                type="button"
                onClick={() => setSelectedScreenId(scr.id)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedScreenId === scr.id
                    ? "bg-gold/15 border-gold text-zinc-100 shadow-md shadow-gold/5"
                    : "bg-[#18181D] border-white/5 text-zinc-400 hover:text-white hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold truncate block">{scr.name}</span>
                  {selectedScreenId === scr.id && <Check className="w-3.5 h-3.5 text-gold shrink-0" />}
                </div>
                <div className="text-[10px] text-zinc-500 font-mono flex items-center gap-2">
                  <span>{scr.capacity || 150} Seats</span>
                  <span className="w-1 h-1 rounded-full bg-zinc-600" />
                  <span className={scr.status === "ACTIVE" ? "text-emerald-400 font-bold" : "text-amber-400"}>
                    {scr.status || "ACTIVE"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Revenue Projection Card */}
        <div className="lg:col-span-4 bg-[#121215] border border-white/10 rounded-2xl p-5 flex flex-col justify-between shadow-xl space-y-3">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>Full-House Revenue</span>
            </span>
            <span className="text-[10px] text-emerald-400 font-bold uppercase">100% Sold</span>
          </div>

          <div className="space-y-1">
            <span className="text-3xl font-mono font-bold text-white block">
              ₹{estimatedRevenue.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] text-zinc-400 block">
              Projected single-show box office gross for {activeScreen?.name} ({capacity} seats)
            </span>
          </div>

          <div className="pt-2 border-t border-white/5 text-[10px] text-zinc-400 space-y-1">
            <div className="flex justify-between font-mono">
              <span>Avg Ticket Price:</span>
              <span className="text-zinc-200">₹{Math.round(estimatedRevenue / Math.max(1, capacity))}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span>GST Component (18%):</span>
              <span className="text-zinc-200">₹{Math.round(estimatedRevenue * 0.18).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Price Editor Grid */}
      <div className="bg-[#121215] border border-white/10 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/5 pb-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-gold" />
              <span>Seat Category Tariff Matrix</span>
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Set standard base prices per seat category. Changes apply immediately upon saving.
            </p>
          </div>
          <span className="text-[10px] text-zinc-400 font-mono">All prices in Indian Rupees (INR ₹)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {prices.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#18181D] border border-white/5 hover:border-gold/30 rounded-xl p-4 space-y-3 transition-colors"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h4 className={`text-xs font-bold ${cat.color}`}>{cat.name}</h4>
                  <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider">{cat.code}</span>
                </div>
                <div className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-zinc-300">
                  Base Tier
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 leading-tight min-h-[28px]">{cat.description}</p>

              <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                <span className="text-sm font-bold text-zinc-400">₹</span>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  step="10"
                  value={cat.basePrice}
                  onChange={(e) => handlePriceChange(cat.code, Number(e.target.value))}
                  className="w-full bg-[#0E0E11] border border-white/10 hover:border-gold focus:border-gold px-3 py-1.5 rounded-lg text-sm font-mono font-bold text-white focus:outline-none transition-all"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dynamic Show-Time Rules & Surges */}
      <div className="bg-[#121215] border border-white/10 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gold" />
              <span>Time-Slot & Day-Part Dynamic Rules</span>
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Automated yield adjustments applied dynamically during customer showtime selection
            </p>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold uppercase flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Active Engine
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#18181D] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider block">
              Morning Show Discount (Before 12:00 PM)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="50"
                value={morningDiscount}
                onChange={(e) => setMorningDiscount(Number(e.target.value))}
                className="w-24 bg-[#0E0E11] border border-white/10 px-3 py-1.5 rounded-lg text-sm font-mono font-bold text-white focus:outline-none focus:border-gold"
              />
              <span className="text-xs font-bold text-zinc-400">% off standard</span>
            </div>
            <span className="text-[10px] text-zinc-500 block">Encourages early morning occupancy</span>
          </div>

          <div className="bg-[#18181D] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider block">
              Weekend Prime Surge (Fri 6 PM – Sun)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                value={weekendSurge}
                onChange={(e) => setWeekendSurge(Number(e.target.value))}
                className="w-24 bg-[#0E0E11] border border-white/10 px-3 py-1.5 rounded-lg text-sm font-mono font-bold text-amber-400 focus:outline-none focus:border-gold"
              />
              <span className="text-xs font-bold text-zinc-400">% surge rate</span>
            </div>
            <span className="text-[10px] text-zinc-500 block">Maximizes peak weekend gross yields</span>
          </div>

          <div className="bg-[#18181D] border border-white/5 rounded-xl p-4 space-y-2">
            <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider block">
              Late Night Special (After 10:30 PM)
            </span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="50"
                value={nightSurge}
                onChange={(e) => setNightSurge(Number(e.target.value))}
                className="w-24 bg-[#0E0E11] border border-white/10 px-3 py-1.5 rounded-lg text-sm font-mono font-bold text-white focus:outline-none focus:border-gold"
              />
              <span className="text-xs font-bold text-zinc-400">% adjustment</span>
            </div>
            <span className="text-[10px] text-zinc-500 block">Configurable for midnight screenings</span>
          </div>
        </div>
      </div>
    </div>
  );
}
