import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Plus,
  Shield,
  ShieldCheck,
  Mail,
  Phone,
  Trash2,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Search,
  Filter,
  Monitor,
  Key,
  Activity,
  UserCheck,
  Briefcase
} from "lucide-react";
import { theatreOperationsService } from "../../../../services/theatreOperationsService";

export interface StaffMember {
  id: string;
  theatreId?: string;
  employeeCode?: string;
  name: string;
  email: string;
  mobile?: string;
  role: "THEATRE_MANAGER" | "FLOOR_MANAGER" | "CASHIER" | "TICKET_CHECKER";
  designation?: string;
  department?: string;
  status: "ACTIVE" | "INACTIVE";
  assignedCounter?: string | null;
  assignedScreen?: string | null;
  shift?: "MORNING" | "MATINEE" | "EVENING" | "NIGHT";
  permissions?: {
    editSchedules?: boolean;
    concessions?: boolean;
    scanTickets?: boolean;
    financials?: boolean;
    manageStaff?: boolean;
  };
  joinedDate?: string;
  lastCheckIn?: string | null;
}

interface StaffProps {
  theatreId: number | string;
  mode?: "management" | "operations" | "all";
}

export default function Staff({ theatreId, mode = "all" }: StaffProps) {
  // Set default sub-tab according to mode
  const [activeSubTab, setActiveSubTab] = useState<string>(() => {
    if (mode === "operations") return "attendance";
    if (mode === "management") return "directory";
    return "directory";
  });

  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [shiftsList, setShiftsList] = useState<any[]>([]);
  const [activityList, setActivityList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formRole, setFormRole] = useState<"THEATRE_MANAGER" | "FLOOR_MANAGER" | "CASHIER" | "TICKET_CHECKER">("TICKET_CHECKER");
  const [formDesignation, setFormDesignation] = useState("Turnstile Usher");
  const [formDepartment, setFormDepartment] = useState("Operations");
  const [formShift, setFormShift] = useState<"MORNING" | "MATINEE" | "EVENING" | "NIGHT">("MORNING");
  const [formCounter, setFormCounter] = useState<string>("");
  const [formScreen, setFormScreen] = useState<string>("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [staffData, shiftsData, activityData] = await Promise.all([
        theatreOperationsService.getStaffRoster(theatreId),
        theatreOperationsService.getStaffShifts(theatreId),
        theatreOperationsService.getStaffActivity(theatreId)
      ]);
      setStaffList(staffData?.staff || []);
      setShiftsList(shiftsData?.shifts || []);
      setActivityList(activityData?.activity || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load workforce roster.");
    } finally {
      setLoading(false);
    }
  }, [theatreId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) return;

    setActionLoading(true);
    try {
      await theatreOperationsService.addStaffMember(theatreId, {
        name: formName.trim(),
        email: formEmail.trim(),
        mobile: formMobile.trim(),
        role: formRole,
        designation: formDesignation,
        department: formDepartment,
        shift: formShift,
        assignedCounter: formCounter || null,
        assignedScreen: formScreen || null
      });

      setIsAddModalOpen(false);
      setFormName("");
      setFormEmail("");
      setFormMobile("");
      fetchData();
    } catch (err: any) {
      alert(err?.message || "Failed to add employee.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (staff: StaffMember) => {
    setActionLoading(true);
    try {
      const nextStatus = staff.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await theatreOperationsService.updateStaffMember(theatreId, staff.id, {
        status: nextStatus
      });
      fetchData();
    } catch (err: any) {
      alert(err?.message || "Failed to update staff status.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAttendance = async (staff: StaffMember, type: "CHECK_IN" | "CHECK_OUT") => {
    setActionLoading(true);
    try {
      await theatreOperationsService.recordStaffAttendance(theatreId, staff.id, {
        type,
        counter: staff.assignedCounter || undefined,
        notes: `Duty station recorded via Staff Operations`
      });
      fetchData();
    } catch (err: any) {
      alert(err?.message || "Failed to record attendance.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateAssignment = async (staffId: string, counter: string, screen: string) => {
    setActionLoading(true);
    try {
      await theatreOperationsService.updateStaffMember(theatreId, staffId, {
        assignedCounter: counter || null,
        assignedScreen: screen || null
      });
      fetchData();
    } catch (err: any) {
      alert(err?.message || "Failed to update assignment.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.employeeCode && s.employeeCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.assignedCounter && s.assignedCounter.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.assignedScreen && s.assignedScreen.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = roleFilter === "ALL" || s.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const isManagement = mode === "management";
  const isOperations = mode === "operations";

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6 text-left select-none">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            {isManagement ? (
              <>
                <Users className="w-6 h-6 text-gold" />
                <span>Staff Management & Administration</span>
              </>
            ) : isOperations ? (
              <>
                <Briefcase className="w-6 h-6 text-gold" />
                <span>Staff Operations & Station Allocations</span>
              </>
            ) : (
              <>
                <Users className="w-6 h-6 text-gold" />
                <span>Staff Command Centre</span>
              </>
            )}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isManagement
              ? "Employee profiles, administrative roles, shift configuration, and system access levels."
              : isOperations
              ? "Daily duty assignments, counter allocation, operational attendance check-in/out, and live staff activity."
              : "Unified workforce management, attendance tracking, shift schedules, and cashier counter allocations."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-gold/30 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-gold" : ""}`} />
            Refresh
          </button>

          {isManagement && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gold hover:bg-gold/90 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-gold/10 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Appoint Employee
            </button>
          )}

          {!isManagement && !isOperations && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gold hover:bg-gold/90 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-gold/10 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Appoint Employee
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Pill Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {/* MANAGEMENT VIEW TABS */}
        {isManagement && (
          <>
            <button
              onClick={() => setActiveSubTab("directory")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "directory" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Employee Directory ({staffList.length})
            </button>
            <button
              onClick={() => setActiveSubTab("shifts")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "shifts" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Shift Configuration
            </button>
            <button
              onClick={() => setActiveSubTab("permissions")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "permissions" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Role & Permissions Matrix
            </button>
          </>
        )}

        {/* OPERATIONS VIEW TABS */}
        {isOperations && (
          <>
            <button
              onClick={() => setActiveSubTab("attendance")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "attendance" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Daily Attendance & Check-In ({staffList.filter(s => s.lastCheckIn).length} Clocked In)
            </button>
            <button
              onClick={() => setActiveSubTab("stations")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "stations" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Counter & Screen Station Allocations
            </button>
            <button
              onClick={() => setActiveSubTab("activity")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "activity" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Employee Activity Log
            </button>
          </>
        )}

        {/* ALL MODE TABS */}
        {!isManagement && !isOperations && (
          <>
            <button
              onClick={() => setActiveSubTab("directory")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "directory" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Staff Directory ({staffList.length})
            </button>
            <button
              onClick={() => setActiveSubTab("attendance")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "attendance" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Daily Attendance
            </button>
            <button
              onClick={() => setActiveSubTab("shifts")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "shifts" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Shift Assignments ({shiftsList.length})
            </button>
            <button
              onClick={() => setActiveSubTab("activity")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                activeSubTab === "activity" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              Audit Log
            </button>
          </>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* =========================================================================
          VIEW 1: STAFF DIRECTORY & PROFILES (Staff Management)
          ========================================================================= */}
      {activeSubTab === "directory" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name, employee code, email, or counter..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-gold/50"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-gold/50 cursor-pointer"
            >
              <option value="ALL">All Roles</option>
              <option value="THEATRE_MANAGER">General Manager</option>
              <option value="FLOOR_MANAGER">Floor Manager</option>
              <option value="CASHIER">Box Office Cashier</option>
              <option value="TICKET_CHECKER">Turnstile Usher</option>
            </select>
          </div>

          {/* Directory Table */}
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/60 text-zinc-400 uppercase tracking-wider font-semibold border-b border-zinc-800">
                  <tr>
                    <th className="py-3.5 px-4">Employee Profile</th>
                    <th className="py-3.5 px-4">Authorized Role</th>
                    <th className="py-3.5 px-4">Duty Station</th>
                    <th className="py-3.5 px-4">Shift</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Administrative Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-zinc-500">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-gold mb-2" />
                        Loading workforce roster...
                      </td>
                    </tr>
                  ) : filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-zinc-500">
                        No employees found matching filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((staff) => (
                      <tr key={staff.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gold/10 border border-gold/30 flex items-center justify-center font-bold text-gold text-xs shrink-0">
                              {staff.name.charAt(0)}
                            </div>
                            <div>
                              <div className="font-bold text-white flex items-center gap-1.5">
                                {staff.name}
                                {staff.employeeCode && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
                                    {staff.employeeCode}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                                <span>{staff.email}</span>
                                {staff.mobile && <span>· {staff.mobile}</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                staff.role === "THEATRE_MANAGER"
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                  : staff.role === "FLOOR_MANAGER"
                                  ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                                  : staff.role === "CASHIER"
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              }`}
                            >
                              {staff.role.replace("_", " ")}
                            </span>
                            <div className="text-[11px] text-zinc-400 mt-0.5">{staff.designation || staff.department}</div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {staff.assignedCounter ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-[11px]">
                              {staff.assignedCounter}
                            </span>
                          ) : staff.assignedScreen ? (
                            <span className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/30 text-blue-300 font-bold text-[11px]">
                              {staff.assignedScreen}
                            </span>
                          ) : (
                            <span className="text-zinc-500 text-[11px]">Floating / General</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[11px] text-zinc-300 font-medium">
                            {staff.shift || "MORNING"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleStatus(staff)}
                            disabled={actionLoading}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                              staff.status === "ACTIVE"
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                                : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700"
                            }`}
                          >
                            {staff.status}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleToggleStatus(staff)}
                            disabled={actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-semibold border border-zinc-700 cursor-pointer transition-colors"
                          >
                            {staff.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          </button>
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

      {/* =========================================================================
          VIEW 2: DAILY ATTENDANCE & CHECK-IN/OUT (Staff Operations)
          ========================================================================= */}
      {activeSubTab === "attendance" && (
        <div className="space-y-4">
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gold" />
                  <span>Real-Time Turnstile & Counter Attendance</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Record operational check-in / check-out timestamps for cashiers, ushers, and floor managers.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-900/60 text-zinc-400 uppercase tracking-wider font-semibold border-b border-zinc-800">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Duty Station</th>
                    <th className="py-3 px-4">Assigned Shift</th>
                    <th className="py-3 px-4">Duty Status</th>
                    <th className="py-3 px-4">Last Check-In Time</th>
                    <th className="py-3 px-4 text-right">Clock In / Out Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                  {staffList.map((staff) => {
                    const isClockedIn = Boolean(staff.lastCheckIn);
                    return (
                      <tr key={staff.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-white">
                          <div>{staff.name}</div>
                          <div className="text-[10px] text-zinc-400 font-mono">{staff.employeeCode}</div>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-300 font-medium">
                          {staff.role.replace("_", " ")}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-gold font-bold">
                            {staff.assignedCounter || staff.assignedScreen || "General"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-300 font-medium">{staff.shift || "MORNING"}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isClockedIn
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : "bg-zinc-800 text-zinc-400"
                            }`}
                          >
                            {isClockedIn ? "ON DUTY" : "CLOCKED OUT"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-400 font-mono">
                          {staff.lastCheckIn
                            ? new Date(staff.lastCheckIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : "—"}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleAttendance(staff, "CHECK_IN")}
                              disabled={actionLoading}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black font-bold text-[11px] border border-emerald-500/30 cursor-pointer transition-colors"
                            >
                              Check-In
                            </button>
                            <button
                              onClick={() => handleAttendance(staff, "CHECK_OUT")}
                              disabled={actionLoading}
                              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-amber-500 text-zinc-300 hover:text-black font-bold text-[11px] border border-zinc-700 cursor-pointer transition-colors"
                            >
                              Check-Out
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 3: SHIFT & STATION ALLOCATIONS (Management & Operations)
          ========================================================================= */}
      {(activeSubTab === "shifts" || activeSubTab === "stations") && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {["MORNING", "MATINEE", "EVENING", "NIGHT"].map((shiftName) => {
              const shiftStaff = staffList.filter((s) => s.shift === shiftName);
              return (
                <div key={shiftName} className="p-4 rounded-2xl bg-[#121215] border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gold uppercase tracking-wider">{shiftName} SHIFT</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
                      {shiftStaff.length} Rostered
                    </span>
                  </div>
                  <div className="space-y-2 pt-2">
                    {shiftStaff.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic py-4 text-center">No staff assigned</p>
                    ) : (
                      shiftStaff.map((st) => (
                        <div key={st.id} className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800/80 text-xs flex items-center justify-between">
                          <div>
                            <div className="font-bold text-white">{st.name}</div>
                            <div className="text-[10px] text-zinc-400">{st.designation}</div>
                          </div>
                          {st.assignedCounter && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold">
                              {st.assignedCounter}
                            </span>
                          )}
                          {st.assignedScreen && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/30 text-blue-300 font-bold">
                              {st.assignedScreen}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 4: ROLES & PERMISSIONS MATRIX (Staff Management)
          ========================================================================= */}
      {activeSubTab === "permissions" && (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-gold" />
              <span>Role-Based Operational Permission Matrix</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Strict access controls enforced across the CineVenue unified platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2 text-xs">
              <span className="font-bold text-purple-300 uppercase tracking-wider block text-[11px]">General Manager</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Operations oversight, show scheduling, staff management, and viewing authorized revenue totals. Blocked from owner bank payout configuration.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-2 text-xs">
              <span className="font-bold text-blue-300 uppercase tracking-wider block text-[11px]">Floor Manager</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Show supervision, screen health, seat layout inspections, turnstile ushers, incident reporting, and operational attendance. Blocked from finance.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-2 text-xs">
              <span className="font-bold text-amber-300 uppercase tracking-wider block text-[11px]">Box Office Cashier</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Assigned POS ticket counters, quick concession sales, customer assist, own transaction history, and live seat map availability.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2 text-xs">
              <span className="font-bold text-emerald-300 uppercase tracking-wider block text-[11px]">Turnstile Usher</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Optical QR scanner admission, manual ticket validation, duplicate scan prevention, and personal shift attendance check-in.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 5: ACTIVITY AUDIT LOG (Staff Operations)
          ========================================================================= */}
      {activeSubTab === "activity" && (
        <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-gold" />
            <span>Immutable Workforce Operational Audit Log</span>
          </h3>
          <div className="space-y-3">
            {activityList.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">No recent staff activity logged.</p>
            ) : (
              activityList.map((act) => (
                <div key={act.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800/60 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-gold">{act.staffName}</span>
                    <span className="text-zinc-300 ml-2">{act.action}</span>
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono">{new Date(act.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          ADD EMPLOYEE MODAL (Staff Management)
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-gold" />
                <span>Appoint New Theatre Employee</span>
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="ramesh@theatre.com"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Mobile Phone</label>
                  <input
                    type="tel"
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value)}
                    placeholder="+91 98480 12345"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Operational Role</label>
                  <select
                    value={formRole}
                    onChange={(e: any) => {
                      const r = e.target.value;
                      setFormRole(r);
                      if (r === "THEATRE_MANAGER") setFormDesignation("General Manager");
                      else if (r === "FLOOR_MANAGER") setFormDesignation("Floor Manager");
                      else if (r === "CASHIER") setFormDesignation("Box Office Cashier");
                      else setFormDesignation("Turnstile Usher");
                    }}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50 cursor-pointer"
                  >
                    <option value="THEATRE_MANAGER">General Manager</option>
                    <option value="FLOOR_MANAGER">Floor Manager</option>
                    <option value="CASHIER">Box Office Cashier</option>
                    <option value="TICKET_CHECKER">Turnstile Usher</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Designation</label>
                  <input
                    type="text"
                    value={formDesignation}
                    onChange={(e) => setFormDesignation(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Shift</label>
                  <select
                    value={formShift}
                    onChange={(e: any) => setFormShift(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50 cursor-pointer"
                  >
                    <option value="MORNING">Morning</option>
                    <option value="MATINEE">Matinee</option>
                    <option value="EVENING">Evening</option>
                    <option value="NIGHT">Night</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Counter</label>
                  <select
                    value={formCounter}
                    onChange={(e) => setFormCounter(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50 cursor-pointer"
                  >
                    <option value="">None</option>
                    <option value="Counter 1">Counter 1</option>
                    <option value="Counter 2">Counter 2</option>
                    <option value="Counter 3">Counter 3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Screen</label>
                  <input
                    type="text"
                    value={formScreen}
                    onChange={(e) => setFormScreen(e.target.value)}
                    placeholder="Audi 1"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 font-bold hover:bg-zinc-700 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-gold text-zinc-950 font-bold hover:bg-gold/90 cursor-pointer shadow-lg shadow-gold/10 transition-colors"
                >
                  {actionLoading ? "Appointing..." : "Confirm Appointment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
