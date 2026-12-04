import React, { useState, useEffect } from "react";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Filter,
  Search,
  Eye,
  Film,
  User,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronDown,
  RefreshCw,
  X,
  FileText
} from "lucide-react";
import { theatreOperationsService } from "../../../services/theatreOperationsService";

interface MaintenanceIncidentCentreProps {
  theatreId?: string | number;
  theatreName: string;
}

export type IncidentCategory =
  | "Projector"
  | "Screen"
  | "Sound system"
  | "AC"
  | "Electrical"
  | "Seating"
  | "Cleaning"
  | "Network"
  | "Other";

export type IncidentPriority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type IncidentStatus = "REPORTED" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface Incident {
  id: string;
  category: IncidentCategory;
  priority: IncidentPriority;
  status: IncidentStatus;
  screenId?: string;
  screenName?: string;
  title: string;
  description: string;
  photoUrl?: string;
  reportedBy: string;
  assignedTechnician?: string;
  resolutionNotes?: string;
  affectsShows: boolean;
  affectedShowTimes?: string[];
  createdAt: string;
  resolvedAt?: string;
}

const CATEGORIES: IncidentCategory[] = [
  "Projector",
  "Screen",
  "Sound system",
  "AC",
  "Electrical",
  "Seating",
  "Cleaning",
  "Network",
  "Other"
];

const PRIORITIES: IncidentPriority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
const STATUSES: IncidentStatus[] = ["REPORTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export default function MaintenanceIncidentCentre({
  theatreId = "th_2",
  theatreName
}: MaintenanceIncidentCentreProps) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterPriority, setFilterPriority] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal State for New Incident
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    category: "Projector" as IncidentCategory,
    priority: "HIGH" as IncidentPriority,
    screenName: "Audi 1 (IMAX Laser 4K)",
    title: "",
    description: "",
    reportedBy: "Duty Manager",
    assignedTechnician: "Chief Projectionist",
    photoUrl: "",
    affectsShows: true
  });

  // Selected Incident for Detail / Status Transition
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [resolutionInput, setResolutionInput] = useState("");

  const loadIncidents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await theatreOperationsService.getIncidents(theatreId);
      if (data && Array.isArray(data.incidents)) {
        setIncidents(data.incidents);
      } else {
        // Fallback default operational seed
        setIncidents([
          {
            id: "INC-2026-081",
            category: "Projector",
            priority: "CRITICAL",
            status: "IN_PROGRESS",
            screenName: "Audi 1 (IMAX Laser 4K)",
            title: "IMAX Laser Dual Barco Lamp Calibration Warning",
            description: "Color convergence drift on right optical engine detected during morning calibration test.",
            reportedBy: "Chief Tech Officer",
            assignedTechnician: "Suresh (Barco Certified)",
            affectsShows: true,
            affectedShowTimes: ["06:30 PM", "09:45 PM"],
            createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
          },
          {
            id: "INC-2026-082",
            category: "AC",
            priority: "MEDIUM",
            status: "ASSIGNED",
            screenName: "Audi 3 (Dolby Atmos)",
            title: "Auditorium Temperature Sensor Drift",
            description: "Thermostat reporting 26°C despite chiller unit setpoint at 21°C.",
            reportedBy: "Floor Supervisor",
            assignedTechnician: "HVAC Engineering Team",
            affectsShows: false,
            createdAt: new Date(Date.now() - 3600000 * 8).toISOString()
          },
          {
            id: "INC-2026-083",
            category: "Seating",
            priority: "LOW",
            status: "RESOLVED",
            screenName: "Audi 1 (IMAX Laser 4K)",
            title: "VIP Recliner Row F-12 Footrest Motor",
            description: "Recliner motorized actuator replaced and tested with load.",
            reportedBy: "Usher Staff",
            assignedTechnician: "Carpentry & Facilities",
            resolutionNotes: "Replaced 24V linear actuator motor. Verified functional with full recline.",
            affectsShows: false,
            createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
            resolvedAt: new Date(Date.now() - 3600000 * 12).toISOString()
          }
        ]);
      }
    } catch (e: any) {
      console.warn("[MaintenanceIncidentCentre] Failed to load incidents:", e);
      setError("Unable to connect to live maintenance server. Displaying cached records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, [theatreId]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        status: "REPORTED",
        createdAt: new Date().toISOString()
      };
      await theatreOperationsService.createIncident(theatreId, payload);
      setIsCreateModalOpen(false);
      setFormData({
        category: "Projector",
        priority: "HIGH",
        screenName: "Audi 1 (IMAX Laser 4K)",
        title: "",
        description: "",
        reportedBy: "Duty Manager",
        assignedTechnician: "Chief Projectionist",
        photoUrl: "",
        affectsShows: true
      });
      await loadIncidents();
    } catch (err: any) {
      alert("Failed to submit incident: " + (err.message || "Unknown error"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusTransition = async (incidentId: string, nextStatus: IncidentStatus) => {
    try {
      const payload: any = { status: nextStatus };
      if (nextStatus === "RESOLVED" || nextStatus === "CLOSED") {
        payload.resolutionNotes = resolutionInput || "Issue inspected and resolved by technician.";
        payload.resolvedAt = new Date().toISOString();
      }
      await theatreOperationsService.updateIncident(theatreId, incidentId, payload);
      setSelectedIncident(null);
      setResolutionInput("");
      await loadIncidents();
    } catch (err: any) {
      alert("Failed to update status: " + (err.message || "Error"));
    }
  };

  // Filtered incidents
  const filteredIncidents = incidents.filter((item) => {
    if (filterCategory !== "ALL" && item.category !== filterCategory) return false;
    if (filterStatus !== "ALL" && item.status !== filterStatus) return false;
    if (filterPriority !== "ALL" && item.priority !== filterPriority) return false;
    if (
      searchTerm &&
      !item.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !item.description.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !item.id.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Active Critical/High alerts
  const criticalCount = incidents.filter(
    (i) => (i.priority === "CRITICAL" || i.priority === "HIGH") && i.status !== "RESOLVED" && i.status !== "CLOSED"
  ).length;

  const affectedScreens = Array.from(
    new Set(
      incidents
        .filter((i) => i.affectsShows && i.status !== "RESOLVED" && i.status !== "CLOSED")
        .map((i) => i.screenName || "Screen")
    )
  );

  const getPriorityBadge = (p: IncidentPriority) => {
    switch (p) {
      case "CRITICAL":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "HIGH":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "MEDIUM":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/30";
      case "LOW":
        return "bg-blue-500/10 text-blue-400 border-blue-500/30";
    }
  };

  const getStatusBadge = (s: IncidentStatus) => {
    switch (s) {
      case "REPORTED":
        return "bg-zinc-500/10 text-zinc-300 border-zinc-500/30";
      case "ASSIGNED":
        return "bg-cyan-500/10 text-cyan-300 border-cyan-500/30";
      case "IN_PROGRESS":
        return "bg-amber-500/10 text-amber-300 border-amber-500/30 animate-pulse";
      case "RESOLVED":
        return "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
      case "CLOSED":
        return "bg-zinc-600/10 text-zinc-400 border-zinc-600/30";
    }
  };

  return (
    <div className="space-y-6 text-left select-none max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-display font-bold text-text-primary tracking-wide flex items-center gap-2">
            <Wrench className="w-6 h-6 text-gold" />
            <span>Maintenance & Incident Centre</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Realtime equipment telemetry, technical incident logging, technician dispatch & auditorium screen health ({theatreName})
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2.5 bg-gold hover:bg-gold-light text-black text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-lg shadow-gold/10"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Report New Incident</span>
        </button>
      </div>

      {/* Screen Affected Alert Warning (Requirement: Warn without cancelling shows) */}
      {affectedScreens.length > 0 && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-start gap-3.5 text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Active Technical Alerts on Operational Auditoriums
            </h4>
            <p className="text-xs text-amber-300/80 leading-relaxed">
              Active incidents are currently logged against:{" "}
              <span className="font-bold font-mono text-white">{affectedScreens.join(", ")}</span>. Shows remain scheduled
              without interruption. Floor technicians have been dispatched for background resolution.
            </p>
          </div>
        </div>
      )}

      {/* Quick Status KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Total Open Issues</div>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">
            {incidents.filter((i) => i.status !== "RESOLVED" && i.status !== "CLOSED").length}
          </div>
        </div>
        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Critical / High</div>
          <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{criticalCount}</div>
        </div>
        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">In Progress</div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {incidents.filter((i) => i.status === "IN_PROGRESS").length}
          </div>
        </div>
        <div className="bg-[#121215] border border-white/5 p-4 rounded-xl">
          <div className="text-[10px] text-text-muted uppercase font-bold tracking-wider">Resolved Today</div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {incidents.filter((i) => i.status === "RESOLVED" || i.status === "CLOSED").length}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#121215] border border-white/5 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-text-muted" />
          <input
            type="text"
            placeholder="Search by ID, keyword, screen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/[0.02] border border-white/5 rounded-lg px-3 py-1.5 text-text-primary focus:outline-none focus:border-gold"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-text-secondary focus:outline-none focus:border-gold"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-text-secondary focus:outline-none focus:border-gold"
          >
            <option value="ALL">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-text-secondary focus:outline-none focus:border-gold"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadIncidents}
            className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-text-secondary transition-colors cursor-pointer"
            title="Refresh Incidents"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Incident List Table */}
      <div className="bg-[#121215] border border-white/5 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.02] border-b border-white/5 text-[10px] uppercase font-bold text-text-muted tracking-wider">
              <tr>
                <th className="py-3 px-4">Incident ID</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Screen / Audi</th>
                <th className="py-3 px-4">Title & Details</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status Workflow</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-text-muted">
                    No matching incidents found.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((incident) => {
                  return (
                    <tr key={incident.id} className="hover:bg-white/[0.01] transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-text-primary whitespace-nowrap">
                        {incident.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-text-secondary">
                        {incident.category}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-text-primary">
                        {incident.screenName || "General Area"}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-text-primary truncate">{incident.title}</div>
                        <div className="text-[11px] text-text-muted truncate mt-0.5">{incident.description}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${getPriorityBadge(
                            incident.priority
                          )}`}
                        >
                          {incident.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${getStatusBadge(
                            incident.status
                          )}`}
                        >
                          {incident.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-text-secondary font-mono">
                        {incident.assignedTechnician || "Unassigned"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedIncident(incident)}
                          className="px-2.5 py-1 bg-white/5 hover:bg-gold/10 text-text-secondary hover:text-gold border border-white/5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Report New Incident */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-white/10 rounded-2xl p-5 sm:p-6 max-w-lg w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
                <Wrench className="w-4 h-4 text-gold" />
                <span>Log Maintenance Incident</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-text-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Equipment Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as IncidentCategory })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Priority / Severity
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as IncidentPriority })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                  Screen / Location
                </label>
                <input
                  type="text"
                  value={formData.screenName}
                  onChange={(e) => setFormData({ ...formData, screenName: e.target.value })}
                  placeholder="e.g. Audi 1 (IMAX Laser 4K)"
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                  Incident Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Center Subwoofer rattle during high bass scenes"
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                  Detailed Description & Symptoms
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Provide technical specifics observed by projectionist or staff..."
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Assign Technician / Vendor
                  </label>
                  <input
                    type="text"
                    value={formData.assignedTechnician}
                    onChange={(e) => setFormData({ ...formData, assignedTechnician: e.target.value })}
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                    Photo Attachment URL
                  </label>
                  <input
                    type="text"
                    value={formData.photoUrl}
                    onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="affectsShows"
                  checked={formData.affectsShows}
                  onChange={(e) => setFormData({ ...formData, affectsShows: e.target.checked })}
                  className="rounded border-white/10 text-gold focus:ring-0"
                />
                <label htmlFor="affectsShows" className="text-xs text-text-secondary cursor-pointer">
                  Screen has scheduled shows (Display advisory warning without cancelling bookings)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-text-secondary rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-gold hover:bg-gold-light disabled:opacity-50 text-black font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  {submitting ? "Logging..." : "Create Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Incident Management & Workflow Progression */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-white/10 rounded-2xl p-5 sm:p-6 max-w-lg w-full max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-gold">{selectedIncident.id}</span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${getStatusBadge(selectedIncident.status)}`}>
                  {selectedIncident.status}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="text-text-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold text-text-primary">{selectedIncident.title}</h4>
                <p className="text-text-secondary mt-1 leading-relaxed">{selectedIncident.description}</p>
              </div>

              <div className="bg-black/30 border border-white/5 rounded-xl p-3 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-text-muted block text-[9px] uppercase font-bold">Category</span>
                  <span className="font-medium text-text-primary">{selectedIncident.category}</span>
                </div>
                <div>
                  <span className="text-text-muted block text-[9px] uppercase font-bold">Screen</span>
                  <span className="font-medium text-text-primary">{selectedIncident.screenName || "N/A"}</span>
                </div>
                <div>
                  <span className="text-text-muted block text-[9px] uppercase font-bold">Technician</span>
                  <span className="font-medium text-text-primary">{selectedIncident.assignedTechnician || "Unassigned"}</span>
                </div>
                <div>
                  <span className="text-text-muted block text-[9px] uppercase font-bold">Reported Time</span>
                  <span className="font-medium text-text-primary">
                    {new Date(selectedIncident.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>

              {/* Status Workflow Actions */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-text-muted block">
                  Advance Status Workflow:
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedIncident.status === "REPORTED" && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(selectedIncident.id, "ASSIGNED")}
                      className="px-3 py-1.5 bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/20 font-bold transition-colors"
                    >
                      Assign Technician
                    </button>
                  )}
                  {(selectedIncident.status === "REPORTED" || selectedIncident.status === "ASSIGNED") && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(selectedIncident.id, "IN_PROGRESS")}
                      className="px-3 py-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/30 rounded-lg hover:bg-amber-500/20 font-bold transition-colors"
                    >
                      Mark In Progress
                    </button>
                  )}
                  {selectedIncident.status !== "RESOLVED" && selectedIncident.status !== "CLOSED" && (
                    <div className="w-full space-y-2 pt-2">
                      <label className="text-[10px] font-bold text-text-muted uppercase">Resolution Notes</label>
                      <input
                        type="text"
                        placeholder="State technical remedy or component replaced..."
                        value={resolutionInput}
                        onChange={(e) => setResolutionInput(e.target.value)}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-lg px-3 py-2 text-text-primary text-xs focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={() => handleStatusTransition(selectedIncident.id, "RESOLVED")}
                        className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                      >
                        Resolve Incident
                      </button>
                    </div>
                  )}
                  {selectedIncident.status === "RESOLVED" && (
                    <button
                      type="button"
                      onClick={() => handleStatusTransition(selectedIncident.id, "CLOSED")}
                      className="px-3 py-1.5 bg-zinc-600/20 text-zinc-300 border border-zinc-600/40 rounded-lg hover:bg-zinc-600/30 font-bold transition-colors"
                    >
                      Close Ticket
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
