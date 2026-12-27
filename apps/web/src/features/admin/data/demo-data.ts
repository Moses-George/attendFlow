export const adminFaculties = ["Science", "Engineering", "Social Sciences", "Management Sciences", "Arts", "Education"];

export const adminDepartments = ["Computer Science", "Mathematics", "Physics", "Chemistry", "Biological Sciences"];

export const adminOfferings = [
  { code: "CSC 401", title: "Artificial Intelligence", level: "400 level · 3 units", lecturer: "Dr. Chidi Okafor", registered: 120, status: "Active" },
  { code: "CSC 403", title: "Computer Networks", level: "400 level · 3 units", lecturer: "Dr. Chidi Okafor", registered: 116, status: "Active" },
  { code: "CSC 405", title: "Machine Learning", level: "400 level · 3 units", lecturer: "Dr. Chidi Okafor", registered: 112, status: "Active" },
  { code: "CSC 407", title: "Compiler Construction", level: "400 level · 3 units", lecturer: "Not assigned", registered: 108, status: "Needs lecturer" },
];

export const adminAssignments = [
  { lecturer: "Dr. Chidi Okafor", course: "CSC 401", scope: "Lead lecturer" },
  { lecturer: "Dr. Chidi Okafor", course: "CSC 403", scope: "Lead lecturer" },
  { lecturer: "Dr. Chidi Okafor", course: "CSC 405", scope: "Lead lecturer" },
  { lecturer: "Dr. Ngozi Nnamdi", course: "CSC 301", scope: "Lead lecturer" },
];

export const adminUsers = [
  { user: "Tolu Adeyemi", identifier: "CSC/2023/0142", role: "Student", scope: "Registered offerings" },
  { user: "Dr. Chidi Okafor", identifier: "chidi@university.edu.ng", role: "Lecturer", scope: "3 assigned offerings" },
  { user: "Ifeoma Eze", identifier: "ifeoma@university.edu.ng", role: "Department admin", scope: "Computer Science" },
  { user: "Nora Ibrahim", identifier: "school-admin@university.edu.ng", role: "School admin", scope: "Entire institution" },
  { user: "Bola Adeola", identifier: "it-admin@university.edu.ng", role: "IT admin", scope: "Privacy & system operations" },
];

export const modelVersions = [
  { model: "Presence risk · risk-v1.3", status: "Active", metrics: "AUROC .91 · ECE .028", data: "sim-2026-11 · fs-v2" },
  { model: "Presence risk · risk-v1.4", status: "Shadow", metrics: "AUROC .93 · ECE .024", data: "sim-2026-12 · fs-v2" },
  { model: "Early warning · ew-v0.3", status: "Active", metrics: "AUROC .84 · ECE .041", data: "sim-trajectories · ew-fs1" },
  { model: "Collusion · graph-v1.2", status: "Active", metrics: "Precision@10 .80", data: "sim-rings-12 · graph-fs1" },
];

export const auditEvents = [
  { time: "7 Dec, 10:12:08", actor: "Dr. Chidi Okafor", action: "Attendance confirmed", target: "AF-021-104", detail: "Confirmed in person in LT 2" },
  { time: "7 Dec, 10:03:02", actor: "System · risk-v1.3", action: "Stage A decision", target: "AF-021-104", detail: "Needs evidence · Model + policy stored" },
  { time: "6 Dec, 14:20:19", actor: "Ifeoma Eze", action: "Registration import approved", target: "IMP-026", detail: "462 valid rows · 18 skipped" },
  { time: "5 Dec, 16:41:03", actor: "ML reviewer", action: "Shadow model approved", target: "risk-v1.4", detail: "Frozen-test review completed" },
];

export const systemServices = [
  { service: "Attendance API", status: "Healthy", latency: "p95 38 ms scoring", event: "No recent failures" },
  { service: "Verification workers", status: "Healthy", latency: "14 queued · 8 running", event: "Last heartbeat just now" },
  { service: "Analytics workers", status: "Healthy", latency: "2 jobs queued", event: "Nightly graph complete" },
  { service: "Live stream", status: "Connected", latency: "Polling fallback ready", event: "Snapshot synced 10:04" },
];

export const privacyRequests = [
  { id: "REQ-051", type: "Data export", subject: "Tolu Adeyemi", received: "7 Dec, 08:40", status: "Identity confirmed", action: "Prepare export" },
  { id: "REQ-050", type: "Consent withdrawal", subject: "Maryam Lawal", received: "6 Dec, 16:12", status: "Template deleted", action: "View receipt" },
  { id: "REQ-049", type: "Data export", subject: "Amina Bello", received: "6 Dec, 14:01", status: "Awaiting identity check", action: "Review" },
];

export const fairnessSlices = [
  { condition: "Low-end Android", attempts: "1,280", rate: "25%", gap: "+8 pp", action: "Review capture quality" },
  { condition: "Mid-range Android", attempts: "2,460", rate: "17%", gap: "Reference", action: "Within demo budget" },
  { condition: "Mobile carrier network", attempts: "1,840", rate: "20%", gap: "+2 pp", action: "Monitor" },
  { condition: "Dim lighting", attempts: "620", rate: "29%", gap: "+11 pp", action: "Review quality gate" },
];
