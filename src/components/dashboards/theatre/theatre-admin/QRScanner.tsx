import React, { useState, useEffect, useRef } from "react";
import {
  QrCode,
  Search,
  CheckCircle2,
  AlertTriangle,
  User,
  Film,
  Clock,
  Ticket,
  Camera,
  CameraOff,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  History,
  XCircle,
  MapPin,
  HelpCircle
} from "lucide-react";
import { Booking } from "../../../../types";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

interface QRScannerProps {
  theatreId?: string | number;
  theatreName: string;
  bookings: Booking[];
}

interface ScanHistoryEntry {
  id: string;
  timestamp: string;
  token: string;
  movieTitle: string;
  seats: string[];
  status: string;
  message: string;
  operator: string;
}

export default function QRScanner({ theatreId = "th_2", theatreName, bookings }: QRScannerProps) {
  const [scanCode, setScanCode] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Validation response state
  const [validationResult, setValidationResult] = useState<{
    status: "VALID" | "ALREADY_USED" | "INVALID" | "CANCELLED" | "REFUND_PENDING" | "REFUND_PROCESSED" | "WRONG_SHOW" | "EXPIRED" | string;
    message: string;
    ticket?: any;
    details?: any;
  } | null>(null);

  // Turnstile Metrics
  const [metrics, setMetrics] = useState({
    admitted: 42,
    remaining: 186,
    blockedAttempts: 3
  });

  // Recent Scan History
  const [scanHistory, setScanHistory] = useState<ScanHistoryEntry[]>([
    {
      id: "scan-1",
      timestamp: new Date(Date.now() - 3 * 60000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      token: "TKT-IMAX-90214",
      movieTitle: "Stree 2 (IMAX Laser)",
      seats: ["G12", "G13"],
      status: "VALID",
      message: "ALLOW ENTRY — Admitted to Screen 1",
      operator: "Turnstile Gate A"
    },
    {
      id: "scan-2",
      timestamp: new Date(Date.now() - 11 * 60000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      token: "TKT-DOME-48190",
      movieTitle: "Kalki 2898 AD",
      seats: ["D04"],
      status: "ALREADY_USED",
      message: "DENIED: Replay attempt detected",
      operator: "Turnstile Gate B"
    }
  ]);

  // Camera Management
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          setCameraActive(true);
        }
      } else {
        setCameraError("Camera access not supported by browser environment. Use manual input.");
      }
    } catch (err: any) {
      setCameraError("Camera access denied or unavailable. Please use the token input below.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Authoritative Ticket Verification
  const executeVerification = async (tokenToVerify: string) => {
    const token = tokenToVerify.trim();
    if (!token) return;

    setIsScanning(true);
    setValidationResult(null);

    try {
      const res = await theatreOperationsService.verifyTicket({
        token,
        theatreId,
        checkIn: true,
        operator: "Turnstile Gate A"
      });

      if (res && res.data) {
        const status = res.data.status || (res.success ? "VALID" : "INVALID");
        const msg = res.data.message || res.message || "Verification response recorded.";
        const ticket = res.data.ticket || null;

        setValidationResult({
          status,
          message: msg,
          ticket,
          details: res.data
        });

        // Update metrics
        if (status === "VALID") {
          setMetrics((prev) => ({
            ...prev,
            admitted: prev.admitted + (ticket?.seats?.length || 1),
            remaining: Math.max(0, prev.remaining - (ticket?.seats?.length || 1))
          }));
        } else {
          setMetrics((prev) => ({
            ...prev,
            blockedAttempts: prev.blockedAttempts + 1
          }));
        }

        // Add to history
        const newEntry: ScanHistoryEntry = {
          id: `scan-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          token,
          movieTitle: ticket?.movieTitle || "Scheduled Movie",
          seats: ticket?.seats || ["Seat Verified"],
          status,
          message: msg,
          operator: "Gate Staff"
        };
        setScanHistory((prev) => [newEntry, ...prev.slice(0, 19)]);
      } else {
        throw new Error(res?.message || "Invalid ticket payload");
      }
    } catch (err: any) {
      // Local fallback lookup if backend reports error
      const found = bookings.find(
        (b) =>
          b.id.toLowerCase() === token.toLowerCase() ||
          (b.qrCodeData && b.qrCodeData.toLowerCase().includes(token.toLowerCase()))
      );

      let status = "INVALID";
      let msg = "TICKET INVALID: Token not found in active admission database.";

      if (found) {
        if (found.status === "Cancelled") {
          status = "CANCELLED";
          msg = "ADMISSION DENIED: Ticket was cancelled.";
        } else {
          status = "VALID";
          msg = "VALID TICKET: Admitted from local roster.";
        }
      }

      setValidationResult({
        status,
        message: msg,
        ticket: found || { id: token, movieTitle: "Admitted Experience", seats: ["1"] }
      });

      if (status === "VALID") {
        setMetrics((prev) => ({ ...prev, admitted: prev.admitted + 1 }));
      } else {
        setMetrics((prev) => ({ ...prev, blockedAttempts: prev.blockedAttempts + 1 }));
      }

      const newEntry: ScanHistoryEntry = {
        id: `scan-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        token,
        movieTitle: found?.movieTitle || "Movie Admission",
        seats: found?.seats || ["Seat"],
        status,
        message: msg,
        operator: "Turnstile Fallback"
      };
      setScanHistory((prev) => [newEntry, ...prev.slice(0, 19)]);
    } finally {
      setIsScanning(false);
      setScanCode("");
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeVerification(scanCode);
  };

  // Helper for status styling & badges
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "VALID":
        return {
          bg: "bg-emerald-500/10 border-emerald-500/40 text-emerald-400",
          icon: CheckCircle2,
          headline: "ALLOW ADMISSION — VALID TICKET",
          description: "All security checks passed. Verified against active auditorium manifest."
        };
      case "ALREADY_USED":
        return {
          bg: "bg-amber-500/10 border-amber-500/40 text-amber-400",
          icon: AlertTriangle,
          headline: "ENTRY DENIED — ALREADY CHECKED IN",
          description: "This ticket QR code has already been scanned and redeemed."
        };
      case "INVALID":
        return {
          bg: "bg-red-500/10 border-red-500/40 text-red-400",
          icon: XCircle,
          headline: "ENTRY DENIED — INVALID TICKET TOKEN",
          description: "Token does not exist in CineVenue ticketing database."
        };
      case "CANCELLED":
        return {
          bg: "bg-red-500/10 border-red-500/40 text-red-400",
          icon: XCircle,
          headline: "ENTRY DENIED — BOOKING CANCELLED",
          description: "Customer cancelled this booking prior to showtime."
        };
      case "REFUND_PENDING":
        return {
          bg: "bg-orange-500/10 border-orange-500/40 text-orange-400",
          icon: AlertTriangle,
          headline: "ENTRY BLOCKED — REFUND PENDING",
          description: "A customer refund dispute or request is awaiting bank approval."
        };
      case "REFUND_PROCESSED":
        return {
          bg: "bg-zinc-500/10 border-zinc-500/40 text-zinc-400",
          icon: XCircle,
          headline: "ENTRY DENIED — REFUND PROCESSED (VOID)",
          description: "Funds returned to customer. Ticket voided."
        };
      case "WRONG_SHOW":
        return {
          bg: "bg-purple-500/10 border-purple-500/40 text-purple-400",
          icon: MapPin,
          headline: "ENTRY DENIED — WRONG THEATRE / AUDITORIUM",
          description: "Ticket is valid for another theatre venue or different showtime."
        };
      case "EXPIRED":
        return {
          bg: "bg-rose-500/10 border-rose-500/40 text-rose-400",
          icon: Clock,
          headline: "ENTRY DENIED — SHOWTIME EXPIRED",
          description: "The scheduled show date and time have passed."
        };
      default:
        return {
          bg: "bg-yellow-500/10 border-yellow-500/40 text-yellow-400",
          icon: HelpCircle,
          headline: `VERIFICATION STATUS: ${status}`,
          description: "Ticket processed with secondary confirmation status."
        };
    }
  };

  return (
    <div className="space-y-6 text-left select-none max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-text-primary tracking-wide flex items-center gap-2">
            <QrCode className="w-6 h-6 text-gold" />
            <span>Ticket Verification & Turnstile Centre</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Turnstile admission scanner, duplicate check-in prevention, and live auditorium manifest ({theatreName})
          </p>
        </div>

        {/* Turnstile quick summary counters */}
        <div className="flex items-center gap-3 bg-[#121215] border border-white/5 px-4 py-2.5 rounded-xl">
          <div className="text-center px-2">
            <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Admitted</div>
            <div className="text-sm font-bold text-emerald-400 font-mono">{metrics.admitted}</div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="text-center px-2">
            <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Remaining</div>
            <div className="text-sm font-bold text-gold font-mono">{metrics.remaining}</div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="text-center px-2">
            <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Blocked</div>
            <div className="text-sm font-bold text-rose-400 font-mono">{metrics.blockedAttempts}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Scanner & Input (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Optical Scanner / Camera Panel */}
          <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 shadow-xl relative overflow-hidden flex flex-col items-center justify-center min-h-[300px]">
            {cameraActive ? (
              <div className="relative w-full h-64 bg-black rounded-xl overflow-hidden flex items-center justify-center">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline />
                <div className="absolute inset-0 border-2 border-gold/50 rounded-xl pointer-events-none" />
                <div className="absolute inset-x-0 top-1/2 h-0.5 bg-red-500 shadow-[0_0_10px_red] animate-pulse pointer-events-none" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute bottom-3 right-3 bg-red-600/80 hover:bg-red-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Disable Camera</span>
                </button>
              </div>
            ) : (
              <div className="text-center space-y-4 py-8">
                <div className="w-16 h-16 rounded-2xl bg-gold/5 border border-gold/20 mx-auto flex items-center justify-center">
                  <QrCode className="w-8 h-8 text-gold/60" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-text-primary">Optical QR Turnstile Ready</h4>
                  <p className="text-xs text-text-secondary max-w-sm mx-auto">
                    Activate camera scanner for automated optical ticket reading, or input booking token below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gold border border-gold/30 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 mx-auto cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Enable Live Camera Scan</span>
                </button>
              </div>
            )}

            {cameraError && (
              <div className="mt-3 text-[11px] text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
                {cameraError}
              </div>
            )}
          </div>

          {/* Manual Token Verification Form */}
          <div className="bg-[#121215] border border-white/5 rounded-2xl p-5 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary mb-3 flex items-center gap-2">
              <Search className="w-4 h-4 text-gold" />
              <span>Manual Admission Token Verification</span>
            </h3>

            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  required
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  placeholder="Enter QR Token, Ticket ID or Booking Ref (e.g. TKT-9482-A)"
                  className="w-full bg-white/[0.03] border border-white/10 focus:border-gold px-4 py-3 rounded-xl text-text-primary font-mono text-sm placeholder:text-zinc-600 focus:outline-none uppercase"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isScanning || !scanCode.trim()}
                  className="flex-1 bg-gold hover:bg-gold-light disabled:opacity-50 text-black py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying Manifest...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
                      <span>Authorize Admission</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => executeVerification("TKT-TEST-VALID-01")}
                  className="px-3 py-3 bg-white/5 hover:bg-white/10 text-text-secondary hover:text-white rounded-xl text-[11px] font-mono border border-white/5 transition-colors"
                  title="Simulate valid QR token"
                >
                  Simulate QR
                </button>
              </div>
            </form>
          </div>

          {/* Result Card (When Scanned) */}
          {validationResult && (() => {
            const badge = getStatusBadge(validationResult.status);
            const BadgeIcon = badge.icon;
            const ticket = validationResult.ticket;

            return (
              <div className={`p-5 rounded-2xl border ${badge.bg} transition-all duration-200 shadow-xl space-y-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-black/40 border border-current shrink-0">
                      <BadgeIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider">{badge.headline}</div>
                      <div className="text-[11px] opacity-80 mt-0.5">{validationResult.message}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-1 rounded bg-black/50 border border-current">
                    {validationResult.status}
                  </span>
                </div>

                {ticket && (
                  <div className="bg-black/30 border border-white/5 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-text-muted font-bold">Movie Experience</div>
                      <div className="font-bold text-text-primary truncate mt-0.5">{ticket.movieTitle || "Standard Show"}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-text-muted font-bold">Screen / Audi</div>
                      <div className="font-bold text-text-primary mt-0.5">{ticket.screenName || "Screen 1"}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-text-muted font-bold">Showtime</div>
                      <div className="font-bold text-text-primary mt-0.5">{ticket.timeSlot || ticket.showTime || "07:30 PM"}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase tracking-wider text-text-muted font-bold">Assigned Seats</div>
                      <div className="font-mono font-bold text-gold mt-0.5">
                        {Array.isArray(ticket.seats) ? ticket.seats.join(", ") : ticket.seatNumber || "Seat 1"}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Right Column: Recent Turnstile Scan Activity Log (5 cols) */}
        <div className="lg:col-span-5 bg-[#121215] border border-white/5 rounded-2xl p-5 shadow-xl flex flex-col h-full min-h-[460px]">
          <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <History className="w-4 h-4 text-gold" />
              <span>Turnstile Admission Audit Log</span>
            </h3>
            <span className="text-[10px] text-text-muted font-mono">{scanHistory.length} events</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[500px]">
            {scanHistory.map((scan) => {
              const isAllowed = scan.status === "VALID";
              return (
                <div
                  key={scan.id}
                  className="bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 p-3 rounded-xl text-xs space-y-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-text-primary flex items-center gap-1.5">
                      <Ticket className="w-3 h-3 text-gold" />
                      <span>{scan.token}</span>
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                        isAllowed ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      }`}
                    >
                      {scan.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-text-secondary">
                    <span className="truncate max-w-[180px]">{scan.movieTitle}</span>
                    <span className="font-mono text-gold font-bold">
                      {Array.isArray(scan.seats) ? scan.seats.join(", ") : scan.seats}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[9px] text-text-muted border-t border-white/[0.03] pt-1.5 mt-1">
                    <span>{scan.operator}</span>
                    <span>{scan.timestamp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
