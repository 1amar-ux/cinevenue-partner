import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Lock, Unlock, ShieldAlert } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { theatreOperationsService } from '../../../services/theatreOperationsService';

export const LiveSeatMap: React.FC = () => {
  const { activeLocationId, userSession } = useApp();
  const theatreId = activeLocationId || (userSession as any)?.assignedTheatreId || 'th_2';

  const [showsList, setShowsList] = useState<any[]>([]);
  const [activeShowId, setActiveShowId] = useState<string>('');
  const [layoutRows, setLayoutRows] = useState<any[]>([]);
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockModalSeat, setBlockModalSeat] = useState<{ code: string; isBlocked: boolean; blockedReason?: string } | null>(null);
  const [blockReason, setBlockReason] = useState('');
  const [blockCategory, setBlockCategory] = useState<'VIP' | 'MAINTENANCE' | 'MANAGEMENT' | 'TECHNICAL' | 'OTHER'>('VIP');
  const [actionBusy, setActionBusy] = useState(false);

  const loadShows = useCallback(async () => {
    try {
      const list = await theatreOperationsService.getTheatreShowsForDate(theatreId);
      setShowsList(list || []);
      if (list?.length > 0 && !activeShowId) {
        setActiveShowId(list[0].id);
      }
    } catch {
      setShowsList([]);
    }
  }, [theatreId, activeShowId]);

  useEffect(() => {
    loadShows();
  }, [loadShows]);

  const loadSeatStatus = useCallback(async (showId: string) => {
    if (!showId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await theatreOperationsService.getShowSeatStatus(theatreId, showId);
      setSummary(res?.data?.summary || null);
      setLayoutRows(res?.data?.layout?.rows || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load live seat status from PostgreSQL.');
      setLayoutRows([]);
    } finally {
      setLoading(false);
    }
  }, [theatreId]);

  useEffect(() => {
    if (activeShowId) {
      loadSeatStatus(activeShowId);
    }
  }, [activeShowId, loadSeatStatus]);

  const activeShow = showsList.find((s) => s.id === activeShowId);
  const activeScreenId = summary?.screenId || activeShow?.screenId || '';

  const handleConfirmBlockOrRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockModalSeat || !activeScreenId) return;
    setActionBusy(true);
    setError(null);
    try {
      if (blockModalSeat.isBlocked) {
        await theatreOperationsService.releaseSeat(
          theatreId,
          activeScreenId,
          blockModalSeat.code,
          blockReason.trim() || 'Released from live map'
        );
      } else {
        if (!blockReason.trim()) {
          setError('A blocking reason is mandatory.');
          setActionBusy(false);
          return;
        }
        await theatreOperationsService.blockSeat(
          theatreId,
          activeScreenId,
          blockModalSeat.code,
          blockReason.trim(),
          blockCategory
        );
      }
      setBlockModalSeat(null);
      setBlockReason('');
      await loadSeatStatus(activeShowId);
    } catch (err: any) {
      setError(err?.message || 'Seat blocking update failed');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
            Live Database Seat Control
          </span>
          <h2 className="text-xl font-bold font-cinzel text-zinc-100">
            Live Seat Layout &amp; Audited Seat Blocking
          </h2>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={activeShowId}
            onChange={(e) => setActiveShowId(e.target.value)}
            className="w-full sm:w-auto bg-zinc-900 border border-amber-500/30 rounded-xl px-3 py-2 text-xs font-semibold text-amber-300 focus:outline-none"
          >
            {showsList.length === 0 ? (
              <option value="">No active shows found</option>
            ) : (
              showsList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.movie?.title || s.movieTitle} — {s.screen?.name || s.screenName} (
                  {s.startTime ? new Date(s.startTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : s.time})
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            onClick={() => activeShowId && loadSeatStatus(activeShowId)}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400 hover:bg-zinc-800 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
            <span className="text-zinc-400 block text-[10px]">Total Seats</span>
            <span className="font-mono font-bold text-white text-base">{summary.totalConfiguredSeats}</span>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
            <span className="text-zinc-400 block text-[10px]">Available</span>
            <span className="font-mono font-bold text-emerald-400 text-base">{summary.remainingAvailableSeats}</span>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
            <span className="text-zinc-400 block text-[10px]">Booked</span>
            <span className="font-mono font-bold text-amber-400 text-base">{summary.bookedSeats}</span>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
            <span className="text-zinc-400 block text-[10px]">Blocked</span>
            <span className="font-mono font-bold text-rose-400 text-base">{summary.blockedSeats}</span>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
            <span className="text-zinc-400 block text-[10px]">Occupancy</span>
            <span className="font-mono font-bold text-white text-base">{summary.occupancyPercentage}%</span>
          </div>
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 sm:p-6 text-center space-y-6 shadow-2xl">
        <div className="max-w-md mx-auto space-y-2">
          <div className="h-2.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent rounded-full shadow-lg shadow-amber-400/50" />
          <div className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">
            {summary?.screenName || 'Configured Auditorium'} — SILVER SCREEN VIEW
          </div>
        </div>

        <div className="space-y-2 overflow-x-auto py-4">
          {layoutRows.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8">Select a show with configured screen seating to manage live seat status.</p>
          ) : (
            layoutRows.map((rowGroup: any) => (
              <div key={rowGroup.row} className="flex items-center justify-center gap-2 min-w-max">
                <span className="w-6 text-xs font-bold text-zinc-500 font-mono">{rowGroup.row}</span>
                <div className="flex gap-1.5">
                  {rowGroup.seats?.map((st: any) => {
                    const code = st.seatCode || `${rowGroup.row}${st.number}`;
                    const isBooked = st.status === 'BOOKED';
                    const isLocked = st.status === 'LOCKED';
                    const isBlocked = st.isBlocked || st.status === 'BLOCKED';

                    return (
                      <button
                        key={st.id || code}
                        type="button"
                        disabled={isBooked || isLocked}
                        onClick={() => {
                          setBlockReason('');
                          setBlockModalSeat({ code, isBlocked, blockedReason: st.blockedReason });
                        }}
                        className={`w-8 h-8 rounded-lg font-mono text-[11px] font-bold transition-all flex items-center justify-center ${
                          isBooked
                            ? 'bg-amber-400 text-zinc-950 font-extrabold cursor-not-allowed'
                            : isLocked
                            ? 'bg-sky-900 text-sky-300 border border-sky-700 cursor-not-allowed'
                            : isBlocked
                            ? 'bg-rose-950 text-rose-400 border border-rose-700 ring-1 ring-rose-500/40 cursor-pointer'
                            : 'bg-zinc-950 text-zinc-300 border border-zinc-800 hover:border-amber-400 hover:text-amber-300 cursor-pointer'
                        }`}
                        title={
                          isBooked
                            ? `Booked (${st.bookingSource || 'Ticket Issued'})`
                            : isBlocked
                            ? `Blocked: ${st.blockedReason || 'Click to Unblock'}`
                            : `${code} (${st.category}) ₹${st.price} — Click to Block`
                        }
                      >
                        {isBlocked ? '✕' : st.number}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-zinc-400 pt-4 border-t border-zinc-800">
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-zinc-950 border border-zinc-800 inline-block" /> Available (Click to Block)</span>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-rose-950 border border-rose-700 inline-block" /> Blocked (Click to Unblock)</span>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-amber-400 inline-block" /> Booked</span>
          <span className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-sky-900 border border-sky-700 inline-block" /> Cart Lock</span>
        </div>
      </div>

      {blockModalSeat && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmBlockOrRelease} className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-5 space-y-4 text-left">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              {blockModalSeat.isBlocked ? <Unlock className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4 text-rose-400" />}
              {blockModalSeat.isBlocked ? `Unblock Seat ${blockModalSeat.code}` : `Block Seat ${blockModalSeat.code}`}
            </h3>
            {blockModalSeat.isBlocked && blockModalSeat.blockedReason && (
              <p className="text-xs text-zinc-400">Current Block Reason: <strong className="text-rose-300">{blockModalSeat.blockedReason}</strong></p>
            )}
            {!blockModalSeat.isBlocked && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400 uppercase">Category</label>
                <select
                  value={blockCategory}
                  onChange={(e) => setBlockCategory(e.target.value as any)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="VIP">VIP Hold</option>
                  <option value="MAINTENANCE">Maintenance / Repair</option>
                  <option value="MANAGEMENT">Management Hold</option>
                  <option value="TECHNICAL">Technical Obstruction</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            )}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400 uppercase">
                {blockModalSeat.isBlocked ? 'Release Note (Optional)' : 'Mandatory Blocking Reason'}
              </label>
              <input
                type="text"
                required={!blockModalSeat.isBlocked}
                placeholder={blockModalSeat.isBlocked ? 'Reason for unblocking seat...' : 'e.g. Recliner motor repair / VIP guest hold'}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockModalSeat(null)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  blockModalSeat.isBlocked ? 'bg-emerald-500 text-black' : 'bg-rose-600 text-white'
                }`}
              >
                {actionBusy ? 'Saving...' : blockModalSeat.isBlocked ? 'Confirm Unblock' : 'Confirm Block'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
