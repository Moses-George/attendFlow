"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
} from "lucide-react";
import {
  AdminButton,
  AdminCard,
  AdminDialog,
  AdminMetricCard,
  AdminNotice,
  AdminPageHeader,
  AdminTable,
} from "./admin-ui";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/toast-provider";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { isAdminRole, type AuthUser, type UserRole } from "@/features/auth/auth-types";
import { getStudentAcademicStanding } from "@/features/auth/student-academic-standing";
import {
  useGetCurrentAcademicPeriodQuery,
  useGetDepartmentsQuery,
  useGetFacultiesQuery,
} from "@/store/api/reference-api";
import {
  useCreateAdminUserMutation,
  useGetAdminUsersQuery,
  useUpdateAdminUserRolesMutation,
  useUpdateAdminUserStatusMutation,
} from "@/store/api/admin-api";

const fieldClass =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

const ALL_ROLES: { value: UserRole; label: string; description: string }[] = [
  { value: "student", label: "Student", description: "Attend classes and view own history" },
  { value: "lecturer", label: "Lecturer", description: "Run sessions and review exceptions" },
  { value: "department_admin", label: "Department admin", description: "Manage offerings for one department" },
  { value: "school_admin", label: "School admin", description: "Full institution & user management" },
  { value: "it_admin", label: "IT admin", description: "System health, privacy & models" },
];

const ROLE_BADGE_TONE: Record<UserRole, "neutral" | "success" | "warning" | "info" | "danger"> = {
  student: "neutral",
  lecturer: "success",
  department_admin: "warning",
  school_admin: "info",
  it_admin: "danger",
};

const ROLE_SHORT_LABEL: Record<UserRole, string> = {
  student: "Student",
  lecturer: "Lecturer",
  department_admin: "Department admin",
  school_admin: "School admin",
  it_admin: "IT admin",
};

function getDisplayName(user: AuthUser) {
  const parts = [user.first_name, user.middle_name, user.last_name].filter(Boolean);
  return parts.join(" ").trim() || user.email;
}

function getInitials(user: AuthUser) {
  const name = getDisplayName(user);
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getPrimaryIdentifier(user: AuthUser) {
  return (
    user.student_profile?.matric_number ||
    user.lecturer_profile?.staff_number ||
    user.admin_profile?.staff_number ||
    user.email
  );
}

function getPrimaryDepartment(user: AuthUser): {
  department: string | null;
  departmentId: string | null;
  facultyId: string | null;
} {
  const profiles = [user.admin_profile, user.lecturer_profile, user.student_profile];
  for (const p of profiles) {
    if (p && (p.department || p.department_id)) {
      return {
        department: p.department ?? null,
        departmentId: p.department_id ?? null,
        facultyId: p.faculty_id ?? null,
      };
    }
  }
  return { department: null, departmentId: null, facultyId: null };
}

function generateTempPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  let result = "Af#";
  for (let i = 0; i < 11; i += 1) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

function RoleCheckboxes({
  selected,
  onToggle,
  disabled = false,
}: {
  selected: UserRole[];
  onToggle: (role: UserRole) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {ALL_ROLES.map((item) => {
        const checked = selected.includes(item.value);
        return (
          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3 transition ${
              checked
                ? "border-[#0d7c6e]/40 bg-[#ebf6f3]/70"
                : "border-[#e4e8e7] bg-white hover:border-[#cfd8d6]"
            } ${disabled ? "cursor-not-allowed opacity-65" : "cursor-pointer"}`}
            key={item.value}
          >
            <input
              checked={checked}
              className="mt-0.5 size-4 accent-[#0d7c6e]"
              disabled={disabled}
              onChange={() => onToggle(item.value)}
              type="checkbox"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-semibold text-[#0f2426]">
                {item.label}
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug text-[#5a6d70]">
                {item.description}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function UsersRolesView() {
  const { data: currentUser } = useGetSessionQuery();
  const { showSuccess } = useToast();
  const isSchoolAdmin = currentUser?.active_role === "school_admin";
  const isDeptAdmin = currentUser?.active_role === "department_admin";

  const { data: faculties = [] } = useGetFacultiesQuery();
  const { data: allDepartments = [] } = useGetDepartmentsQuery();
  const { data: currentAcademicPeriod } = useGetCurrentAcademicPeriodQuery();

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "active" | "inactive">("All");

  const queryParams = useMemo(() => {
    const params: {
      search?: string;
      role?: string;
      department_id?: string;
      is_active?: boolean;
    } = {};
    if (search.trim()) params.search = search.trim();
    if (roleFilter !== "All") params.role = roleFilter;
    if (!isDeptAdmin && deptFilter !== "All") params.department_id = deptFilter;
    if (statusFilter === "active") params.is_active = true;
    if (statusFilter === "inactive") params.is_active = false;
    return Object.keys(params).length ? params : undefined;
  }, [deptFilter, isDeptAdmin, roleFilter, search, statusFilter]);

  const { data: users = [], isLoading, isError } = useGetAdminUsersQuery(queryParams, {
    refetchOnMountOrArgChange: true,
  });
  const { data: allUsersForStats = [] } = useGetAdminUsersQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const [createUser, { isLoading: creating }] = useCreateAdminUserMutation();
  const [updateRoles, { isLoading: savingRoles }] = useUpdateAdminUserRolesMutation();
  const [updateStatus, { isLoading: savingStatus }] = useUpdateAdminUserStatusMutation();

  // Stats
  const stats = useMemo(() => {
    const students = allUsersForStats.filter((u) => u.roles.includes("student")).length;
    const lecturers = allUsersForStats.filter((u) => u.roles.includes("lecturer")).length;
    const admins = allUsersForStats.filter((u) => u.roles.some((r) => isAdminRole(r))).length;
    return { total: allUsersForStats.length, students, lecturers, admins };
  }, [allUsersForStats]);

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invFirstName, setInvFirstName] = useState("");
  const [invMiddleName, setInvMiddleName] = useState("");
  const [invLastName, setInvLastName] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invPassword, setInvPassword] = useState("");
  const [invShowPassword, setInvShowPassword] = useState(false);
  const [invRoles, setInvRoles] = useState<UserRole[]>(["student"]);
  const [invFacultyId, setInvFacultyId] = useState("");
  const [invDeptId, setInvDeptId] = useState("");
  const [invMatric, setInvMatric] = useState("");
  const [invEntryAcademicSession, setInvEntryAcademicSession] = useState("");
  const [invProgrammeDuration, setInvProgrammeDuration] = useState("");
  const [invStaffNumber, setInvStaffNumber] = useState("");
  const [invAcademicTitle, setInvAcademicTitle] = useState("Dr.");
  const [invJobTitle, setInvJobTitle] = useState("Department Administrator");
  const [invError, setInvError] = useState("");

  // Manage modal state
  const [managedUser, setManagedUser] = useState<AuthUser | null>(null);
  const [editRoles, setEditRoles] = useState<UserRole[]>([]);
  const [editFacultyId, setEditFacultyId] = useState("");
  const [editDeptId, setEditDeptId] = useState("");
  const [editMatric, setEditMatric] = useState("");
  const [editEntryAcademicSession, setEditEntryAcademicSession] = useState("");
  const [editProgrammeDuration, setEditProgrammeDuration] = useState("");
  const [editStaffNumber, setEditStaffNumber] = useState("");
  const [editAcademicTitle, setEditAcademicTitle] = useState("");
  const [editJobTitle, setEditJobTitle] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editReason, setEditReason] = useState("");
  const [editError, setEditError] = useState("");

  const inviteDeptOptions = useMemo(() => {
    if (!invFacultyId) return allDepartments;
    return allDepartments.filter((d) => d.faculty_id === invFacultyId);
  }, [allDepartments, invFacultyId]);

  const editDeptOptions = useMemo(() => {
    if (!editFacultyId) return allDepartments;
    return allDepartments.filter((d) => d.faculty_id === editFacultyId);
  }, [allDepartments, editFacultyId]);

  function openInviteModal() {
    setInvError("");
    setInvFirstName("");
    setInvMiddleName("");
    setInvLastName("");
    setInvEmail("");
    setInvPassword(generateTempPassword());
    setInvShowPassword(true);
    setInvRoles(["student"]);
    const defaultFac = faculties[0];
    setInvFacultyId(defaultFac?.id ?? "");
    setInvDeptId(defaultFac?.departments[0]?.id ?? allDepartments[0]?.id ?? "");
    setInvMatric("");
    setInvEntryAcademicSession("");
    setInvProgrammeDuration("");
    setInvStaffNumber("");
    setInvAcademicTitle("Dr.");
    setInvJobTitle("Department Administrator");
    setInviteOpen(true);
  }

  function toggleInviteRole(role: UserRole) {
    setInvRoles((current) => {
      if (current.includes(role)) {
        if (current.length === 1) return current;
        return current.filter((r) => r !== role);
      }
      return [...current, role];
    });
  }

  function toggleEditRole(role: UserRole) {
    setEditRoles((current) => {
      if (current.includes(role)) {
        if (current.length === 1) return current;
        return current.filter((r) => r !== role);
      }
      return [...current, role];
    });
  }

  function needsOrg(roles: UserRole[]) {
    return (
      roles.includes("student") ||
      roles.includes("lecturer") ||
      roles.includes("department_admin")
    );
  }

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInvError("");

    if (!invFirstName.trim() || !invLastName.trim()) {
      setInvError("Enter both first name and last name.");
      return;
    }
    if (!invEmail.trim()) {
      setInvError("Enter a valid school email address.");
      return;
    }
    if (invPassword.length < 10) {
      setInvError("Temporary password must be at least 10 characters.");
      return;
    }
    if (needsOrg(invRoles) && !invDeptId) {
      setInvError("Select a department for student, lecturer, or department admin accounts.");
      return;
    }

    const hasAdmin = invRoles.some((r) => isAdminRole(r));
    const isDeptAdminRole = invRoles.includes("department_admin");

    try {
      await createUser({
        email: invEmail.trim().toLowerCase(),
        password: invPassword,
        first_name: invFirstName.trim(),
        middle_name: invMiddleName.trim() || undefined,
        last_name: invLastName.trim(),
        roles: invRoles,
        student_profile: invRoles.includes("student")
          ? {
              matric_number: invMatric.trim() || null,
              faculty_id: invFacultyId || null,
              department_id: invDeptId || null,
              entry_academic_session: invEntryAcademicSession.trim() || null,
              programme_duration_years: invProgrammeDuration
                ? Number(invProgrammeDuration)
                : null,
            }
          : undefined,
        lecturer_profile: invRoles.includes("lecturer")
          ? {
              staff_number: invStaffNumber.trim() || null,
              faculty_id: invFacultyId || null,
              department_id: invDeptId || null,
              academic_title: invAcademicTitle.trim() || null,
            }
          : undefined,
        admin_profile: hasAdmin
          ? {
              staff_number:
                !invRoles.includes("lecturer") ? invStaffNumber.trim() || null : null,
              faculty_id: isDeptAdminRole ? invFacultyId || null : null,
              department_id: isDeptAdminRole ? invDeptId || null : null,
              job_title:
                invJobTitle.trim() ||
                (invRoles.includes("school_admin")
                  ? "School Administrator"
                  : invRoles.includes("it_admin")
                    ? "IT Administrator"
                    : "Department Administrator"),
            }
          : undefined,
      }).unwrap();
      setInviteOpen(false);
      showSuccess(`Account created for ${invFirstName.trim()} ${invLastName.trim()}.`);
    } catch (error) {
      setInvError(getApiErrorMessage(error, "Unable to create this user account."));
    }
  }

  function openManageModal(target: AuthUser) {
    const org = getPrimaryDepartment(target);
    setManagedUser(target);
    setEditRoles([...target.roles]);
    setEditFacultyId(org.facultyId ?? faculties[0]?.id ?? "");
    setEditDeptId(org.departmentId ?? "");
    setEditMatric(target.student_profile?.matric_number ?? "");
    setEditEntryAcademicSession(target.student_profile?.entry_academic_session ?? "");
    setEditProgrammeDuration(
      target.student_profile?.programme_duration_years?.toString() ?? "",
    );
    setEditStaffNumber(
      target.lecturer_profile?.staff_number ?? target.admin_profile?.staff_number ?? "",
    );
    setEditAcademicTitle(target.lecturer_profile?.academic_title ?? "");
    setEditJobTitle(target.admin_profile?.job_title ?? "");
    setEditActive(target.is_active);
    setEditReason("");
    setEditError("");
  }

  async function handleSaveManagedUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!managedUser) return;
    setEditError("");

    if (!isSchoolAdmin) {
      setEditError("Only school administrators can modify roles or account status.");
      return;
    }
    if (editRoles.length === 0) {
      setEditError("Select at least one role for this account.");
      return;
    }
    if (needsOrg(editRoles) && !editDeptId) {
      setEditError("Select a department for student, lecturer, or department admin roles.");
      return;
    }

    const hasAdmin = editRoles.some((r) => isAdminRole(r));
    const isDeptAdminRole = editRoles.includes("department_admin");

    try {
      await updateRoles({
        id: managedUser.id,
        roles: editRoles,
        reason: editReason.trim() || undefined,
        student_profile: editRoles.includes("student")
          ? {
              matric_number: editMatric.trim() || null,
              faculty_id: editFacultyId || null,
              department_id: editDeptId || null,
              entry_academic_session: editEntryAcademicSession.trim() || null,
              programme_duration_years: editProgrammeDuration
                ? Number(editProgrammeDuration)
                : null,
            }
          : undefined,
        lecturer_profile: editRoles.includes("lecturer")
          ? {
              staff_number: editStaffNumber.trim() || null,
              faculty_id: editFacultyId || null,
              department_id: editDeptId || null,
              academic_title: editAcademicTitle.trim() || null,
            }
          : undefined,
        admin_profile: hasAdmin
          ? {
              staff_number:
                !editRoles.includes("lecturer") ? editStaffNumber.trim() || null : null,
              faculty_id: isDeptAdminRole ? editFacultyId || null : null,
              department_id: isDeptAdminRole ? editDeptId || null : null,
              job_title: editJobTitle.trim() || null,
            }
          : undefined,
      }).unwrap();

      if (editActive !== managedUser.is_active) {
        await updateStatus({
          id: managedUser.id,
          is_active: editActive,
          reason: editReason.trim() || undefined,
        }).unwrap();
      }

      showSuccess(`Updated permissions for ${getDisplayName(managedUser)}.`);
      setManagedUser(null);
    } catch (error) {
      setEditError(getApiErrorMessage(error, "Unable to update this account."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        action={
          isSchoolAdmin ? (
            <AdminButton onClick={openInviteModal}>
              <Plus aria-hidden="true" size={14} />
              Invite user
            </AdminButton>
          ) : (
            <StatusBadge tone="info">
              {isDeptAdmin ? "Department view" : "Read-only"}
            </StatusBadge>
          )
        }
        description={
          isDeptAdmin
            ? `Directory scoped to ${currentUser?.admin_profile?.department ?? "your department"}.`
            : "Search accounts, invite users, and manage multi-role access scopes."
        }
        eyebrow="Administration / Access"
        title="Users and roles"
      />

      {isError ? (
        <AdminNotice className="mb-5" title="Unable to load directory" tone="red">
          Check that the backend API is running and that you are signed in with an administrator account.
        </AdminNotice>
      ) : null}

      {/* KPI Strip */}
      <div className="mb-5 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <AdminMetricCard
          icon={<Users size={15} />}
          label="Total accounts"
          note={isDeptAdmin ? "In your department" : "Across institution"}
          value={isLoading ? "…" : String(stats.total)}
        />
        <AdminMetricCard
          icon={<UserRound size={15} />}
          label="Students"
          note="Enrolled accounts"
          value={isLoading ? "…" : String(stats.students)}
        />
        <AdminMetricCard
          icon={<UserCheck size={15} />}
          label="Lecturers"
          note="Teaching accounts"
          value={isLoading ? "…" : String(stats.lecturers)}
        />
        <AdminMetricCard
          icon={<ShieldCheck size={15} />}
          label="Administrators"
          note="School, dept & IT admins"
          value={isLoading ? "…" : String(stats.admins)}
        />
      </div>

      {/* Filter Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e4e8e7] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(12,36,38,0.03)]">
        <div className="flex min-w-[200px] flex-1 items-center gap-2">
          <Search aria-hidden="true" className="text-[#78898c]" size={15} />
          <input
            aria-label="Search users"
            className="h-7 w-full border-0 bg-transparent text-[13px] text-[#0f2426] outline-none placeholder:text-[#8c9c9e]"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, matric or staff number…"
            value={search}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-l border-[#edf1f0] pl-3 text-[12px] text-[#5a6d70]">
          <div className="flex items-center gap-1.5">
            <span>Role</span>
            <Select
              align="end"
              ariaLabel="Filter by role"
              className="w-[154px]"
              onValueChange={setRoleFilter}
              options={[
                { value: "All", label: "All roles" },
                ...ALL_ROLES.map((r) => ({ value: r.value, label: r.label })),
              ]}
              size="sm"
              value={roleFilter}
            />
          </div>
          {!isDeptAdmin ? (
            <div className="flex items-center gap-1.5">
              <span>Dept</span>
              <Select
                align="end"
                ariaLabel="Filter by department"
                className="w-[176px]"
                onValueChange={setDeptFilter}
                options={[
                  { value: "All", label: "All departments" },
                  ...allDepartments.map((d) => ({ value: d.id, label: `${d.code} · ${d.name}` })),
                ]}
                size="sm"
                value={deptFilter}
              />
            </div>
          ) : null}
          <div className="flex items-center gap-1.5">
            <span>Status</span>
            <Select
              align="end"
              ariaLabel="Filter by status"
              className="w-[116px]"
              onValueChange={(v) => setStatusFilter(v as "All" | "active" | "inactive")}
              options={[
                { value: "All", label: "All" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Suspended" },
              ]}
              size="sm"
              value={statusFilter}
            />
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <AdminCard className="mb-5" title="User directory">
        {isLoading ? (
          <p className="m-0 py-10 text-center text-[12px] text-[#78898c]">Loading users…</p>
        ) : users.length === 0 ? (
          <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-8 text-center text-[13px] text-[#5a6d70]">
            No accounts match your current filters.
          </p>
        ) : (
          <AdminTable
            headers={["User", "ID / Matric", "Roles", "Department / scope", "Status", "Action"]}
            rows={users.map((u) => {
              const org = getPrimaryDepartment(u);
              const scopeLabel =
                org.department ||
                (u.roles.includes("school_admin")
                  ? "Entire institution"
                  : u.roles.includes("it_admin")
                    ? "IT & privacy operations"
                    : "Unassigned");
              const standing = getStudentAcademicStanding(
                u.student_profile,
                currentAcademicPeriod?.academic_year_label,
              );
              return [
                <span className="flex items-center gap-2.5" key="user">
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ebf6f3] text-[10px] font-semibold text-[#096559]"
                  >
                    {getInitials(u)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-[#0f2426]">
                      {getDisplayName(u)}
                    </span>
                    <span className="block truncate text-[11px] text-[#78898c]">{u.email}</span>
                  </span>
                </span>,
                <span className="block text-[11px] text-[#4f6366]" key="id">
                  <span className="font-mono">{getPrimaryIdentifier(u)}</span>
                  {u.student_profile ? (
                    <span className="mt-1 block font-sans text-[10px] text-[#78898c]">
                      {u.student_profile.entry_academic_session
                        ? `Entry ${u.student_profile.entry_academic_session}`
                        : "Entry session not set"}
                      {standing?.currentLevel ? ` · ${standing.currentLevel}` : ""}
                      {standing?.expectedGraduationSession
                        ? ` · Graduation ${standing.expectedGraduationSession}`
                        : ""}
                    </span>
                  ) : null}
                </span>,
                <span className="flex flex-wrap gap-1" key="roles">
                  {u.roles.map((r) => (
                    <StatusBadge dot={false} key={r} tone={ROLE_BADGE_TONE[r]}>
                      {ROLE_SHORT_LABEL[r]}
                    </StatusBadge>
                  ))}
                </span>,
                <span className="text-[12px] text-[#4f6366]" key="scope">
                  {scopeLabel}
                </span>,
                <StatusBadge key="status" tone={u.is_active ? "success" : "danger"}>
                  {u.is_active ? "Active" : "Suspended"}
                </StatusBadge>,
                <button
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[12px] font-medium text-[#0d7c6e] transition hover:bg-[#ebf6f3]"
                  key="action"
                  onClick={() => openManageModal(u)}
                  type="button"
                >
                  {isSchoolAdmin ? "Manage" : "View"}
                  <ArrowRight aria-hidden="true" size={12} />
                </button>,
              ];
            })}
          />
        )}
        <div className="mt-3 text-[11px] text-[#78898c]">
          Showing {users.length} account{users.length === 1 ? "" : "s"}
        </div>
      </AdminCard>

      <AdminNotice title="Least privilege, explicit scope">
        {isSchoolAdmin
          ? "Click Manage on any user to update their roles, department assignment, identifiers, or account status. Changes immediately revoke old session tokens so permissions take effect on next request."
          : "Only school administrators can invite new accounts or change user roles. Department administrators can view accounts within their own department."}
      </AdminNotice>

      {/* Invite User Modal */}
      <AdminDialog
        description="Create a new school account with its assigned roles, department, and initial password."
        onClose={() => setInviteOpen(false)}
        open={inviteOpen}
        size="lg"
        title="Invite a user"
      >
        <form className="grid min-h-[min(62svh,33rem)] content-start gap-4" onSubmit={handleInviteSubmit}>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={labelClass}>
              First name *
              <input
                autoFocus
                className={fieldClass}
                onChange={(e) => setInvFirstName(e.target.value)}
                placeholder="e.g. Amaka"
                required
                value={invFirstName}
              />
            </label>
            <label className={labelClass}>
              Middle name
              <input
                className={fieldClass}
                onChange={(e) => setInvMiddleName(e.target.value)}
                placeholder="Optional"
                value={invMiddleName}
              />
            </label>
            <label className={labelClass}>
              Last name *
              <input
                className={fieldClass}
                onChange={(e) => setInvLastName(e.target.value)}
                placeholder="e.g. Okoye"
                required
                value={invLastName}
              />
            </label>
          </div>

          <label className={labelClass}>
            School email *
            <input
              className={fieldClass}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="name@university.edu.ng"
              required
              type="email"
              value={invEmail}
            />
          </label>

          <div className={labelClass}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound aria-hidden="true" className="text-[#0d7c6e]" size={13} />
                Temporary password *
              </span>
              <button
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0d7c6e] hover:underline"
                onClick={() => {
                  setInvPassword(generateTempPassword());
                  setInvShowPassword(true);
                }}
                type="button"
              >
                <RefreshCw aria-hidden="true" size={11} />
                Generate
              </button>
            </div>
            <div className="relative flex items-center">
              <input
                className={`${fieldClass} pr-10 font-mono text-[12px]`}
                minLength={10}
                onChange={(e) => setInvPassword(e.target.value)}
                placeholder="Minimum 10 characters"
                required
                type={invShowPassword ? "text" : "password"}
                value={invPassword}
              />
              <button
                aria-label={invShowPassword ? "Hide password" : "Show password"}
                className="absolute right-2 grid size-7 place-items-center rounded-md text-[#5a6d70] hover:bg-[#f2f5f4]"
                onClick={() => setInvShowPassword((v) => !v)}
                type="button"
              >
                {invShowPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <div className={labelClass}>
            <span>Account roles * (select one or more)</span>
            <RoleCheckboxes onToggle={toggleInviteRole} selected={invRoles} />
          </div>

          {needsOrg(invRoles) ? (
            <div className="grid gap-3 rounded-xl border border-[#edf1f0] bg-[#f8faf9] p-3.5 sm:grid-cols-2">
              <div className={labelClass}>
                <span className="inline-flex items-center gap-1">
                  <Building2 aria-hidden="true" size={12} />
                  Faculty
                </span>
                <Select
                  ariaLabel="Faculty"
                  onValueChange={(facId) => {
                    setInvFacultyId(facId);
                    const fac = faculties.find((f) => f.id === facId);
                    setInvDeptId(fac?.departments[0]?.id ?? "");
                  }}
                  options={faculties.map((f) => ({ value: f.id, label: f.name }))}
                  placeholder="Select faculty"
                  value={invFacultyId}
                />
              </div>
              <div className={labelClass}>
                <span>Department *</span>
                <Select
                  ariaLabel="Department"
                  onValueChange={setInvDeptId}
                  options={inviteDeptOptions.map((d) => ({
                    value: d.id,
                    label: `${d.code} · ${d.name}`,
                  }))}
                  placeholder="Select department"
                  value={invDeptId}
                />
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            {invRoles.includes("student") ? (
              <>
                <label className={labelClass}>
                  Matric number
                  <input
                    className={fieldClass}
                    onChange={(e) => setInvMatric(e.target.value)}
                    placeholder="e.g. CSC/2026/0042"
                    value={invMatric}
                  />
                </label>
                <label className={labelClass}>
                  Entry academic session
                  <input
                    className={fieldClass}
                    maxLength={9}
                    onChange={(e) => setInvEntryAcademicSession(e.target.value)}
                    placeholder="e.g. 2025/2026"
                    value={invEntryAcademicSession}
                  />
                </label>
                <label className={labelClass}>
                  Programme duration (years)
                  <input
                    className={fieldClass}
                    max={10}
                    min={1}
                    onChange={(e) => setInvProgrammeDuration(e.target.value)}
                    placeholder="e.g. 4"
                    type="number"
                    value={invProgrammeDuration}
                  />
                </label>
              </>
            ) : null}

            {(invRoles.includes("lecturer") || invRoles.some((r) => isAdminRole(r))) ? (
              <label className={labelClass}>
                Staff number
                <input
                  className={fieldClass}
                  onChange={(e) => setInvStaffNumber(e.target.value)}
                  placeholder="e.g. LEC-CSC-010"
                  value={invStaffNumber}
                />
              </label>
            ) : null}

            {invRoles.includes("lecturer") ? (
              <div className={labelClass}>
                <span>Academic title</span>
                <Select
                  ariaLabel="Academic title"
                  onValueChange={setInvAcademicTitle}
                  options={["Prof.", "Dr.", "Mr.", "Mrs.", "Ms."]}
                  value={invAcademicTitle}
                />
              </div>
            ) : null}

            {invRoles.some((r) => isAdminRole(r)) ? (
              <label className={labelClass}>
                Admin job title
                <input
                  className={fieldClass}
                  onChange={(e) => setInvJobTitle(e.target.value)}
                  placeholder="e.g. Department Administrator"
                  value={invJobTitle}
                />
              </label>
            ) : null}
          </div>

          {invError ? (
            <p className="m-0 rounded-lg border border-[#f2d0d4] bg-[#fdf0f2] px-3 py-2 text-[12px] font-medium text-[#b42334]" role="alert">
              {invError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setInviteOpen(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton disabled={creating} type="submit">
              {creating ? "Creating…" : "Create account"}
            </AdminButton>
          </div>
        </form>
      </AdminDialog>

      {/* Manage Account Scope Modal */}
      <AdminDialog
        description={
          managedUser
            ? `${getDisplayName(managedUser)} · ${managedUser.email}`
            : ""
        }
        onClose={() => setManagedUser(null)}
        open={managedUser !== null}
        size="lg"
        title={isSchoolAdmin ? "Manage account scope" : "Account details"}
      >
        {managedUser ? (
          <form className="grid min-h-[min(62svh,33rem)] content-start gap-4" onSubmit={handleSaveManagedUser}>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#edf1f0] bg-[#f8faf9] p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#0d7c6e] text-[12px] font-semibold text-white">
                  {getInitials(managedUser)}
                </span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-[14px] font-semibold text-[#0f2426]">
                    {getDisplayName(managedUser)}
                  </p>
                  <p className="m-0 truncate text-[12px] text-[#5a6d70]">
                    {managedUser.email}
                  </p>
                </div>
              </div>
              <StatusBadge tone={editActive ? "success" : "danger"}>
                {editActive ? "Active" : "Suspended"}
              </StatusBadge>
            </div>

            <div className={labelClass}>
              <span>Assigned roles</span>
              <RoleCheckboxes
                disabled={!isSchoolAdmin}
                onToggle={toggleEditRole}
                selected={editRoles}
              />
            </div>

            {needsOrg(editRoles) ? (
              <div className="grid gap-3 rounded-xl border border-[#edf1f0] bg-[#f8faf9] p-3.5 sm:grid-cols-2">
                <div className={labelClass}>
                  <span>Faculty</span>
                  <Select
                    ariaLabel="Faculty"
                    disabled={!isSchoolAdmin}
                    onValueChange={(facId) => {
                      setEditFacultyId(facId);
                      const fac = faculties.find((f) => f.id === facId);
                      setEditDeptId(fac?.departments[0]?.id ?? "");
                    }}
                    options={faculties.map((f) => ({ value: f.id, label: f.name }))}
                    placeholder="Select faculty"
                    value={editFacultyId}
                  />
                </div>
                <div className={labelClass}>
                  <span>Department *</span>
                  <Select
                    ariaLabel="Department"
                    disabled={!isSchoolAdmin}
                    onValueChange={setEditDeptId}
                    options={editDeptOptions.map((d) => ({
                      value: d.id,
                      label: `${d.code} · ${d.name}`,
                    }))}
                    placeholder="Select department"
                    value={editDeptId}
                  />
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              {editRoles.includes("student") ? (
                <>
                  <label className={labelClass}>
                    Matric number
                    <input
                      className={fieldClass}
                      disabled={!isSchoolAdmin}
                      onChange={(e) => setEditMatric(e.target.value)}
                      value={editMatric}
                    />
                  </label>
                  <label className={labelClass}>
                    Entry academic session
                    <input
                      className={fieldClass}
                      disabled={!isSchoolAdmin}
                      maxLength={9}
                      onChange={(e) => setEditEntryAcademicSession(e.target.value)}
                      placeholder="e.g. 2025/2026"
                      value={editEntryAcademicSession}
                    />
                  </label>
                  <label className={labelClass}>
                    Programme duration (years)
                    <input
                      className={fieldClass}
                      disabled={!isSchoolAdmin}
                      max={10}
                      min={1}
                      onChange={(e) => setEditProgrammeDuration(e.target.value)}
                      placeholder="e.g. 4"
                      type="number"
                      value={editProgrammeDuration}
                    />
                  </label>
                </>
              ) : null}
              {(editRoles.includes("lecturer") || editRoles.some((r) => isAdminRole(r))) ? (
                <label className={labelClass}>
                  Staff number
                  <input
                    className={fieldClass}
                    disabled={!isSchoolAdmin}
                    onChange={(e) => setEditStaffNumber(e.target.value)}
                    value={editStaffNumber}
                  />
                </label>
              ) : null}
              {editRoles.includes("lecturer") ? (
                <label className={labelClass}>
                  Academic title
                  <input
                    className={fieldClass}
                    disabled={!isSchoolAdmin}
                    onChange={(e) => setEditAcademicTitle(e.target.value)}
                    placeholder="e.g. Dr. / Prof."
                    value={editAcademicTitle}
                  />
                </label>
              ) : null}
              {editRoles.some((r) => isAdminRole(r)) ? (
                <label className={labelClass}>
                  Admin job title
                  <input
                    className={fieldClass}
                    disabled={!isSchoolAdmin}
                    onChange={(e) => setEditJobTitle(e.target.value)}
                    value={editJobTitle}
                  />
                </label>
              ) : null}
            </div>

            {isSchoolAdmin ? (
              <>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e4e8e7] bg-white p-3.5">
                  <div>
                    <p className="m-0 text-[12px] font-semibold text-[#0f2426]">
                      Account active
                    </p>
                    <p className="m-0 text-[11px] text-[#5a6d70]">
                      Suspending immediately signs the user out and blocks access.
                    </p>
                  </div>
                  <input
                    checked={editActive}
                    className="size-4 accent-[#0d7c6e]"
                    disabled={managedUser.id === currentUser?.id}
                    onChange={(e) => setEditActive(e.target.checked)}
                    type="checkbox"
                  />
                </label>

                <label className={labelClass}>
                  Reason for change
                  <input
                    className={fieldClass}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="e.g. Semester promotion or department transfer"
                    value={editReason}
                  />
                </label>
              </>
            ) : null}

            {editError ? (
              <p className="m-0 rounded-lg border border-[#f2d0d4] bg-[#fdf0f2] px-3 py-2 text-[12px] font-medium text-[#b42334]" role="alert">
                {editError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
              <AdminButton onClick={() => setManagedUser(null)} variant="secondary">
                {isSchoolAdmin ? "Cancel" : "Close"}
              </AdminButton>
              {isSchoolAdmin ? (
                <AdminButton disabled={savingRoles || savingStatus} type="submit">
                  {savingRoles || savingStatus ? "Saving…" : "Save changes"}
                </AdminButton>
              ) : null}
            </div>
          </form>
        ) : null}
      </AdminDialog>
    </div>
  );
}
