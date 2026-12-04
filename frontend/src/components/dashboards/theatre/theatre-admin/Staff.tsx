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
  role: "THEATRE_OWNER" | "THEATRE_MANAGER" | "SCREEN_MANAGER" | "FLOOR_MANAGER" | "CASHIER" | "TICKET_CHECKER";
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
  const [screensList, setScreensList] = useState<Array<{ id: string; name: string }>>([]);
  const [secCodes, setSecCodes] = useState<any[]>([]);
  const [secLogs, setSecLogs] = useState<any[]>([]);
  const [secManagerId, setSecManagerId] = useState('');
  const [secShift, setSecShift] = useState('MORNING');
  const [secHours, setSecHours] = useState(8);
  const [newPlainCode, setNewPlainCode] = useState<string | null>(null);

  // Form Fields
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formRole, setFormRole] = useState<string>("BOOKING_EXECUTIVE");
  const [formDesignation, setFormDesignation] = useState("Booking Counter Executive");
  const [formDepartment, setFormDepartment] = useState("Operations");
  const [formShift, setFormShift] = useState<"MORNING" | "MATINEE" | "EVENING" | "NIGHT">("MORNING");
  const [formWorkingHours, setFormWorkingHours] = useState("09:30 - 18:30");
  const [formCounter, setFormCounter] = useState<string>("");
  const [formScreen, setFormScreen] = useState<string>("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [staffData, shiftsData, activityData, screensRes, secRes] = await Promise.all([
        theatreOperationsService.getStaffRoster(theatreId),
        theatreOperationsService.getStaffShifts(theatreId),
        theatreOperationsService.getStaffActivity(theatreId),
        theatreOperationsService.getTheatreScreens(theatreId).catch(() => ({ screens: [] })),
        theatreOperationsService.getSecurityCodes(theatreId).catch(() => ({ codes: [], logs: [] }))
      ]);
      setStaffList(staffData?.staff || []);
      setShiftsList(shiftsData?.shifts || []);
      setActivityList(activityData?.activity || []);
      setScreensList(screensRes?.screens || []);
      setSecCodes(secRes?.codes || []);
      setSecLogs(secRes?.logs || []);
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
        employeeId: formEmployeeId.trim() || undefined,
        name: formName.trim(),
        email: formEmail.trim(),
        mobile: formMobile.trim(),
        role: formRole,
        designation: formDesignation,
        department: formDepartment,
        shift: formShift,
        workingHours: formWorkingHours,
        assignedCounter: formCounter || null,
        assignedScreen: formScreen || null,
        assignedScreens: formScreen ? [formScreen] : ["ALL"]
      });

      setIsAddModalOpen(false);
      setFormEmployeeId("");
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
            <button
              onClick={() => setActiveSubTab("security")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeSubTab === "security" ? "bg-gold text-zinc-950 shadow-md shadow-gold/20" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              Security Codes ({secCodes.length})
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

          {/* Directory: Mobile Cards + Desktop Table */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="py-8 text-center text-zinc-500 text-xs">Loading workforce roster...</div>
            ) : filteredStaff.length === 0 ? (
              <div className="py-8 text-center text-zinc-500 text-xs">No employees found matching filter.</div>
            ) : (
              filteredStaff.map((staff) => (
                <div key={staff.id} className="bg-[#121215] border border-zinc-800 rounded-2xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{staff.name}</div>
                      <div className="text-[11px] text-zinc-400 truncate">{staff.email}</div>
                    </div>
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      disabled={actionLoading}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        staff.status === "ACTIVE"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-400 border-zinc-700"
                      }`}
                    >
                      {staff.status}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] text-zinc-300 border-t border-zinc-800/80 pt-2">
                    <span className="px-2 py-0.5 rounded bg-gold/10 text-gold font-bold">{staff.role.replace("_", " ")}</span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                      {staff.assignedCounter || staff.assignedScreen || "General Duty"}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-400 font-mono">
                      {staff.shift || "MORNING"}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleStatus(staff)}
                    disabled={actionLoading}
                    className="w-full py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700 cursor-pointer"
                  >
                    {staff.status === "ACTIVE" ? "Deactivate Account" : "Activate Account"}
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block bg-[#121215] border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-gold/10 border border-gold/30 space-y-2 text-xs">
              <span className="font-bold text-gold uppercase tracking-wider block text-[11px]">Theatre Owner</span>
              <p className="text-zinc-300 text-[11px] leading-relaxed">
                Full administrative authority across all screens, bank accounts, financial settlements, staff appointments, and global multi-screen configurations.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2 text-xs">
              <span className="font-bold text-purple-300 uppercase tracking-wider block text-[11px]">Theatre Manager</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Operations oversight across all assigned screens, show scheduling, staff rosters, and viewing authorized revenue totals. Blocked from owner bank payout configuration.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/20 space-y-2 text-xs">
              <span className="font-bold text-cyan-300 uppercase tracking-wider block text-[11px]">Screen Manager</span>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Dedicated auditorium manager restricted strictly to assigned screen. Can view relevant show schedules and manage screen layout/maintenance only.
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
                    <span className="font-bold text-gold">{act.actor || act.staffName}</span>
                    <span className="text-zinc-300 ml-2">{act.action}</span>
                    {act.details && <p className="text-[11px] text-zinc-400 mt-0.5">{act.details}</p>}
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono">{new Date(act.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 6: SECURITY CODE ALLOCATION & VERIFICATION AUDIT
          ========================================================================= */}
      {activeSubTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 space-y-4 text-xs h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-zinc-800 pb-2">
              <Key className="w-4 h-4 text-gold" />
              Issue Shift Security Code
            </h3>
            <div className="space-y-1">
              <label className="text-zinc-400 font-semibold block">Target Manager</label>
              <select
                value={secManagerId}
                onChange={(e) => setSecManagerId(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
              >
                <option value="">-- Select Manager --</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-zinc-400 font-semibold block mb-1">Shift</label>
                <select
                  value={secShift}
                  onChange={(e) => setSecShift(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
                >
                  <option value="MORNING">Morning</option>
                  <option value="AFTERNOON">Afternoon</option>
                  <option value="EVENING">Evening</option>
                  <option value="NIGHT">Night</option>
                </select>
              </div>
              <div>
                <label className="text-zinc-400 font-semibold block mb-1">Valid Hours</label>
                <input
                  type="number"
                  min={1}
                  max={72}
                  value={secHours}
                  onChange={(e) => setSecHours(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!secManagerId) return alert("Select a manager first");
                const mgr = staffList.find((m) => m.id === secManagerId);
                try {
                  const data = await theatreOperationsService.allocateSecurityCode(theatreId, {
                    managerId: secManagerId,
                    managerName: mgr?.name,
                    managerEmail: mgr?.email,
                    employeeId: mgr?.employeeCode,
                    shift: secShift,
                    expiresInHours: secHours,
                    singleUse: true
                  });
                  setNewPlainCode(data.securityCode);
                  fetchData();
                } catch (err: any) {
                  alert(err.message);
                }
              }}
              className="w-full py-2.5 bg-gold hover:bg-gold/90 text-black font-bold rounded-xl cursor-pointer"
            >
              Generate One-Time Security Code
            </button>
            {newPlainCode && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-1">
                <div className="text-[10px] font-bold text-amber-300 uppercase">Copy Now (Shown Once Only)</div>
                <div className="font-mono text-base font-bold text-gold tracking-widest">{newPlainCode}</div>
              </div>
            )}
          </div>

          <div className="bg-[#121215] border border-zinc-800 rounded-2xl p-5 lg:col-span-2 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white border-b border-zinc-800 pb-2">
              Allocated Shift Security Codes &amp; Verification Logs
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {secCodes.map((c) => (
                <div key={c.id} className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">
                      {c.managerName} <span className="font-mono text-gold ml-1">{c.codeHint}</span>
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-emerald-400">{c.status}</span>
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Shift: {c.shift} • Expires: {new Date(c.expiresAt).toLocaleString()}
                    </div>
                  </div>
                  {c.status === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await theatreOperationsService.revokeSecurityCode(theatreId, c.id, "Revoked by Theatre Owner");
                        fetchData();
                      }}
                      className="px-2.5 py-1 bg-red-500/10 text-red-400 rounded font-bold text-[10px] cursor-pointer"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
              {secCodes.length === 0 && <p className="text-zinc-500 py-4 text-center">No security codes issued yet.</p>}
            </div>

            {secLogs.length > 0 && (
              <div className="border-t border-zinc-800 pt-3 space-y-1.5 max-h-40 overflow-y-auto">
                <div className="text-[10px] font-bold uppercase text-zinc-400">Recent Verification Logs</div>
                {secLogs.map((l) => (
                  <div key={l.id} className="text-[11px] bg-zinc-950 px-3 py-1.5 rounded-lg flex justify-between">
                    <span>
                      <strong className={l.result === "SUCCESS" ? "text-emerald-400" : "text-red-400"}>[{l.result}]</strong> {l.operation} — {l.details}
                    </span>
                    <span className="text-zinc-500 font-mono">{new Date(l.timestamp).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          ADD EMPLOYEE MODAL (Staff Management)
          ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-zinc-800 rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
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
              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={formEmployeeId}
                    onChange={(e) => setFormEmployeeId(e.target.value)}
                    placeholder="e.g. EMP-104"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  />
                </div>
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
                      if (r === "THEATRE_MANAGER") setFormDesignation("Theatre Manager");
                      else if (r === "ASSISTANT_MANAGER") setFormDesignation("Assistant Manager");
                      else if (r === "BOOKING_EXECUTIVE") setFormDesignation("Booking Counter Executive");
                      else if (r === "CASHIER") setFormDesignation("Cashier");
                      else if (r === "FLOOR_SUPERVISOR") setFormDesignation("Floor Supervisor");
                      else if (r === "SECURITY_SUPERVISOR") setFormDesignation("Security Supervisor");
                      else if (r === "SCREEN_MANAGER") setFormDesignation("Screen Manager");
                      else setFormDesignation(r);
                    }}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50 cursor-pointer"
                  >
                    <option value="THEATRE_MANAGER">Theatre Manager</option>
                    <option value="ASSISTANT_MANAGER">Assistant Manager</option>
                    <option value="BOOKING_EXECUTIVE">Booking Counter Executive</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="FLOOR_SUPERVISOR">Floor Supervisor</option>
                    <option value="SECURITY_SUPERVISOR">Security Supervisor</option>
                    <option value="SCREEN_MANAGER">Screen Manager</option>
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
                  <label className="block text-zinc-400 font-semibold mb-1">Assigned Screen</label>
                  <select
                    value={formScreen}
                    onChange={(e) => setFormScreen(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                  >
                    <option value="">All Screens</option>
                    {screensList.map((sc) => (
                      <option key={sc.id} value={sc.id}>{sc.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Working Hours</label>
                <input
                  type="text"
                  value={formWorkingHours}
                  onChange={(e) => setFormWorkingHours(e.target.value)}
                  placeholder="09:30 - 18:30"
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-gold/50"
                />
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
