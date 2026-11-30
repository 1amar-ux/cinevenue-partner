/**
 * CineVenue Partner App - LocalStorage to Database Migration Safety Utility
 * Safely backs up, validates, and idempotently migrates genuine business records.
 */
import { api } from "../services/api";

export interface MigrationSummary {
  screensMigrated: number;
  staffMigrated: number;
  keysBackedUp: string[];
  conflictsSkipped: number;
  errors: string[];
}

export async function runSafeDataMigration(theatreId: string | number): Promise<MigrationSummary> {
  const summary: MigrationSummary = {
    screensMigrated: 0,
    staffMigrated: 0,
    keysBackedUp: [],
    conflictsSkipped: 0,
    errors: []
  };

  if (typeof window === "undefined") return summary;

  const tId = String(theatreId).trim();
  const backupKey = `cine_backup_${tId}_${Date.now()}`;
  const backupData: Record<string, string> = {};

  try {
    // 1. Audit and Backup LocalStorage Keys
    const screenKey = `cine_screens_${tId}`;
    const staffKey = `cine_staff_${tId}`;

    const rawScreens = localStorage.getItem(screenKey);
    const rawStaff = localStorage.getItem(staffKey);

    if (rawScreens) {
      backupData[screenKey] = rawScreens;
      summary.keysBackedUp.push(screenKey);
    }
    if (rawStaff) {
      backupData[staffKey] = rawStaff;
      summary.keysBackedUp.push(staffKey);
    }

    if (summary.keysBackedUp.length > 0) {
      localStorage.setItem(backupKey, JSON.stringify(backupData));
    }

    // 2. Idempotent Migration of Screens
    if (rawScreens) {
      try {
        const screens = JSON.parse(rawScreens);
        if (Array.isArray(screens)) {
          // Fetch existing server screens to avoid duplicates
          const serverRes = await api.get(`/theatres/${tId}/screens`);
          const existingServerScreens: any[] = serverRes.ok && serverRes.data?.data?.screens
            ? serverRes.data.data.screens
            : [];
          const existingNames = new Set(existingServerScreens.map((s) => (s.name || "").toLowerCase().trim()));

          for (const scr of screens) {
            const cleanName = (scr.name || "").toLowerCase().trim();
            // Skip default template placeholders
            if (cleanName === "screen 1 atmos" || cleanName === "screen 2 gold luxe" || cleanName === "imax elite laser") {
              continue;
            }
            if (existingNames.has(cleanName)) {
              summary.conflictsSkipped++;
              continue;
            }

            const postRes = await api.post(`/theatres/${tId}/screens`, {
              name: scr.name,
              capacity: scr.totalCapacity || 100
            });

            if (postRes.ok) {
              summary.screensMigrated++;
              existingNames.add(cleanName);
            } else {
              summary.errors.push(`Screen '${scr.name}': ${postRes.data?.message || "Server error"}`);
            }
          }
        }
      } catch (err: any) {
        summary.errors.push(`Screen parse error: ${err?.message}`);
      }
    }

    // 3. Idempotent Migration of Staff
    if (rawStaff) {
      try {
        const staff = JSON.parse(rawStaff);
        if (Array.isArray(staff)) {
          const serverStaffRes = await api.get(`/theatres/${tId}/staff`);
          const existingServerStaff: any[] = serverStaffRes.ok && serverStaffRes.data?.data?.staff
            ? serverStaffRes.data.data.staff
            : [];
          const existingEmails = new Set(existingServerStaff.map((s) => (s.email || "").toLowerCase().trim()));

          for (const st of staff) {
            const cleanEmail = (st.email || "").toLowerCase().trim();
            if (existingEmails.has(cleanEmail)) {
              summary.conflictsSkipped++;
              continue;
            }

            const postRes = await api.post(`/theatres/${tId}/staff`, {
              name: st.name,
              email: cleanEmail,
              role: st.role,
              permissions: st.permissions
            });

            if (postRes.ok) {
              summary.staffMigrated++;
              existingEmails.add(cleanEmail);
            } else {
              summary.errors.push(`Staff '${cleanEmail}': ${postRes.data?.message || "Server error"}`);
            }
          }
        }
      } catch (err: any) {
        summary.errors.push(`Staff parse error: ${err?.message}`);
      }
    }
  } catch (globalErr: any) {
    summary.errors.push(`Global migration error: ${globalErr?.message}`);
  }

  return summary;
}
