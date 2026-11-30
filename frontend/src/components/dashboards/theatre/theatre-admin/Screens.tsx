import React, { useState, useEffect, useCallback } from "react";
import {
  Layers,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Wrench,
  Ban,
  Sliders,
  Calendar,
  Edit2,
  Monitor,
  Volume2,
  Check
} from "lucide-react";
import AddScreen from "./AddScreen";
import { api } from "../../../../services/api";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

export interface ProjectionScreen {
  id: string;
  theatreId?: string;
  name: string;
  screenNumber?: number;
  type: string;
  screenType?: string;
  soundSystem?: string;
  projection?: string;
  rows?: string[];
  seatsPerRow?: number;
  totalCapacity: number;
  capacity?: number;
  configuredSeats?: number;
  facilities?: string[];
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
}

interface ScreensProps {
  theatreId: number | string;
  onNavigateTab?: (tab: string, screenId?: string) => void;
}

export default function Screens({ theatreId, onNavigateTab }: ScreensProps) {
  const [screens, setScreens] = useState<ProjectionScreen[]>([]);
  const [stats, setStats] = useState({
    totalScreens: 0,
    activeScreens: 0,
    inactiveScreens: 0,
    maintenanceScreens: 0,
    totalCapacity: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingScreen, setEditingScreen] = useState<ProjectionScreen | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusMenuOpenId, setStatusMenuOpenId] = useState<string | null>(null);

  const fetchScreens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/theatres/${theatreId}/screens`);
      if (res.ok && res.data?.data) {
        const rawScreens = res.data.data.screens || (Array.isArray(res.data.data) ? res.data.data : []);
        const mapped: ProjectionScreen[] = rawScreens.map((scr: any, idx: number) => {
          const capacity = Number(scr.capacity || scr.totalCapacity || 150);
          const rowLetters = scr.rows && Array.isArray(scr.rows) && scr.rows.length > 0
            ? scr.rows
            : Array.from({ length: Math.min(12, Math.max(4, Math.ceil(capacity / 16))) }, (_, i) => String.fromCharCode(65 + i));
          const seatsPerRow = scr.seatsPerRow || Math.round(capacity / Math.max(1, rowLetters.length));
          
          const sType = scr.screenType || scr.type || "Dolby Atmos";
          const status = (scr.status === "MAINTENANCE" || scr.status === "INACTIVE") ? scr.status : "ACTIVE";

          return {
            id: scr.id,
            theatreId: scr.theatreId,
            name: scr.name,
            screenNumber: scr.screenNumber || (idx + 1),
            type: sType,
            screenType: sType,
            soundSystem: scr.soundSystem || "Dolby Atmos 7.1",
            projection: scr.projection || "4K Laser RGB",
            rows: rowLetters,
            seatsPerRow,
            totalCapacity: capacity,
            capacity,
            configuredSeats: scr.configuredSeats || capacity,
            facilities: Array.isArray(scr.facilities) ? scr.facilities : ["Dolby Atmos", "Laser 4K"],
            status
          };
        });

        setScreens(mapped);

        // Fetch authoritative stats or calculate from screens
        const statsData = await theatreOperationsService.getScreenStats(theatreId).catch(() => null);
        if (statsData) {
          setStats(statsData);
        } else {
          setStats({
            totalScreens: mapped.length,
            activeScreens: mapped.filter(s => s.status === "ACTIVE").length,
            inactiveScreens: mapped.filter(s => s.status === "INACTIVE").length,
            maintenanceScreens: mapped.filter(s => s.status === "MAINTENANCE").length,
            totalCapacity: mapped.reduce((acc, s) => acc + s.totalCapacity, 0)
          });
        }
      } else {
        setError(res.data?.message || "Failed to load screens from central database.");
      }
    } catch (err: any) {
      setError(err?.message || "Network error loading screens.");
    } finally {
      setLoading(false);
    }
  }, [theatreId]);

  useEffect(() => {
    fetchScreens();
  }, [fetchScreens]);

  const handleSaveScreen = async (newScreen: any) => {
    setActionLoading(true);
    try {
      const res = await api.post(`/theatres/${theatreId}/screens`, {
        name: newScreen.name,
        screenNumber: newScreen.screenNumber,
        screenType: newScreen.type || newScreen.screenType || "Dolby Atmos",
        soundSystem: newScreen.soundSystem || "Dolby Atmos 7.1",
        projection: newScreen.projection || "4K Laser RGB",
        capacity: Number(newScreen.totalCapacity || newScreen.capacity || 150),
        facilities: newScreen.facilities || ["Dolby Atmos", "4K Projection"],
        status: newScreen.status || "ACTIVE"
      });

      if (res.ok) {
        await fetchScreens();
        setIsAdding(false);
      } else {
        alert("Failed to provision screen on server: " + (res.data?.message || "Server error"));
      }
    } catch (err: any) {
      alert("Error creating screen: " + (err?.message || "Network error"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (screenId: string, newStatus: "ACTIVE" | "INACTIVE" | "MAINTENANCE") => {
    setActionLoading(true);
    try {
      const res = await api.put(`/theatres/${theatreId}/screens/${screenId}`, {
        status: newStatus
      });
      if (res.ok) {
        setStatusMenuOpenId(null);
        await fetchScreens();
      } else {
        alert("Failed to update screen status: " + (res.data?.message || "Server error"));
      }
    } catch (err: any) {
      alert("Error updating screen: " + (err?.message || "Network error"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteScreen = async (id: string) => {
    if (!window.confirm("Are you sure you want to retire this screen? If shows are scheduled, it will be marked INACTIVE safely.")) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.delete(`/theatres/${theatreId}/screens/${id}`);
      if (res.ok) {
        await fetchScreens();
      } else {
        alert("Failed to retire screen: " + (res.data?.message || "Server error"));
      }
    } catch (err: any) {
      alert("Error retiring screen: " + (err?.message || "Network error"));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 text-left select-none">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-text-primary tracking-wide flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-gold" />
            <span>Screen Management</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Multi-screen multiplex orchestration, auditorium projection standards, and independent seat layouts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchScreens()}
            disabled={loading}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-text-secondary hover:text-white rounded-xl transition-all cursor-pointer border-0"
            title="Refresh from PostgreSQL"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-gold" : ""}`} />
          </button>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              disabled={actionLoading}
              className="px-4 py-2.5 bg-gold hover:bg-gold-light text-black text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border-0 shadow-lg shadow-gold/10 disabled:opacity-50"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Screen</span>
            </button>
          )}
        </div>
      </div>

      {/* Screen Statistics Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#121215] border border-white/5 rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Total Screens</span>
          <div className="text-2xl font-bold font-mono text-white">{stats.totalScreens}</div>
          <span className="text-[10px] text-zinc-500">{stats.totalCapacity} total seats configured</span>
        </div>

        <div className="bg-[#121215] border border-emerald-500/20 bg-emerald-500/[0.02] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active Screens
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-400">{stats.activeScreens}</div>
          <span className="text-[10px] text-emerald-500/80">Available for show scheduling</span>
        </div>

        <div className="bg-[#121215] border border-amber-500/20 bg-amber-500/[0.02] rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 flex items-center gap-1.5">
            <Wrench className="w-3 h-3 text-amber-400" />
            Under Maintenance
          </span>
          <div className="text-2xl font-bold font-mono text-amber-400">{stats.maintenanceScreens}</div>
          <span className="text-[10px] text-amber-500/80">Scheduling guarded & locked</span>
        </div>

        <div className="bg-[#121215] border border-white/5 rounded-2xl p-4 space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Ban className="w-3 h-3 text-zinc-500" />
            Inactive Screens
          </span>
          <div className="text-2xl font-bold font-mono text-zinc-400">{stats.inactiveScreens}</div>
          <span className="text-[10px] text-zinc-500">Deactivated / retired</span>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            onClick={() => fetchScreens()}
            className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-white rounded-lg font-mono text-[10px]"
          >
            Retry
          </button>
        </div>
      )}

      {isAdding ? (
        <AddScreen
          onSave={handleSaveScreen}
          onCancel={() => setIsAdding(false)}
        />
      ) : loading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-gold animate-spin" />
          <span className="text-xs font-mono text-text-secondary">Loading authoritative screens from PostgreSQL...</span>
        </div>
      ) : screens.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-white/10 rounded-2xl p-8 space-y-3">
          <Layers className="w-10 h-10 text-text-muted mx-auto" />
          <h3 className="text-sm font-bold text-text-primary">No Screening Halls Configured</h3>
          <p className="text-xs text-text-secondary max-w-sm mx-auto">
            Provision your theatre's auditoriums to schedule movies and open live seat inventory.
          </p>
          <button
            onClick={() => setIsAdding(true)}
            className="px-4 py-2 bg-gold text-black rounded-xl text-xs font-bold uppercase tracking-wider"
          >
            Provision First Screen
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {screens.map((scr) => {
            const isMaintenance = scr.status === "MAINTENANCE";
            const isInactive = scr.status === "INACTIVE";
            const isActive = scr.status === "ACTIVE";

            return (
              <div
                key={scr.id}
                className={`bg-[#121215] border rounded-2xl p-6 space-y-4 shadow-xl transition-all relative group overflow-hidden ${
                  isMaintenance
                    ? "border-amber-500/30 hover:border-amber-500/50"
                    : isInactive
                    ? "border-white/5 opacity-75 hover:opacity-100"
                    : "border-white/5 hover:border-gold/30"
                }`}
              >
                {/* Header Badge */}
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-gold/15 text-gold text-[10px] font-mono font-bold">
                        Screen #{scr.screenNumber || scr.id.slice(-2)}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        ID: {scr.id}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white group-hover:text-gold transition-colors">
                      {scr.name}
                    </h3>
                  </div>

                  {/* Status Dropdown Pill */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setStatusMenuOpenId(statusMenuOpenId === scr.id ? null : scr.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider flex items-center gap-1.5 cursor-pointer border ${
                        isActive
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                          : isMaintenance
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20"
                          : "bg-zinc-500/10 text-zinc-400 border-zinc-500/30 hover:bg-zinc-500/20"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? "bg-emerald-400 animate-pulse" : isMaintenance ? "bg-amber-400" : "bg-zinc-500"
                      }`} />
                      <span>{scr.status}</span>
                    </button>

                    {statusMenuOpenId === scr.id && (
                      <div className="absolute right-0 top-8 z-30 w-36 bg-[#18181C] border border-white/10 rounded-xl shadow-2xl p-1 space-y-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(scr.id, "ACTIVE")}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-400 hover:bg-emerald-500/10 flex items-center justify-between"
                        >
                          <span>ACTIVE</span>
                          {isActive && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(scr.id, "MAINTENANCE")}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-400 hover:bg-amber-500/10 flex items-center justify-between"
                        >
                          <span>MAINTENANCE</span>
                          {isMaintenance && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(scr.id, "INACTIVE")}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-zinc-400 hover:bg-zinc-500/10 flex items-center justify-between"
                        >
                          <span>INACTIVE</span>
                          {isInactive && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tech Specs */}
                <div className="grid grid-cols-2 gap-3 py-2 border-y border-white/5 text-xs">
                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">Format & Sound</span>
                    <div className="text-zinc-200 font-bold flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-gold shrink-0" />
                      <span className="truncate">{scr.screenType || scr.type}</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 truncate block">{scr.soundSystem}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-zinc-400 uppercase tracking-wider block">Capacity</span>
                    <div className="text-gold font-bold font-mono text-sm">
                      {scr.totalCapacity} <span className="text-[10px] text-zinc-400 font-sans font-normal">seats</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 truncate block">{scr.projection}</span>
                  </div>
                </div>

                {/* Facilities Tags */}
                {scr.facilities && scr.facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {scr.facilities.map((f, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/5 text-[9px] text-zinc-400 font-mono">
                        {f}
                      </span>
                    ))}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateTab) {
                        onNavigateTab("seat-layout", scr.id);
                      }
                    }}
                    className="flex-1 py-2 px-3 bg-gold/10 hover:bg-gold hover:text-black text-gold rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-gold/20"
                    title="Edit and manage individual seat layout for this screen"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Manage Seats</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateTab) {
                        onNavigateTab("shows", scr.id);
                      }
                    }}
                    className="py-2 px-3 bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border-0"
                    title="View show schedule for this screen"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteScreen(scr.id)}
                    disabled={actionLoading}
                    className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-black text-red-400 border border-red-500/10 cursor-pointer transition-all disabled:opacity-50"
                    title="Retire Screen"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
