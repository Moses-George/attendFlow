"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Copy,
  History,
  Plus,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  AdminButton,
  AdminCard,
  AdminDialog,
  AdminMetricCard,
  AdminPageHeader,
  AdminTable,
} from "./admin-ui";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/toast-provider";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import {
  useGetAcademicYearsQuery,
  useGetCurrentAcademicPeriodQuery,
  useGetDepartmentsQuery,
  useGetLecturersQuery,
} from "@/store/api/reference-api";
import {
  useCarryForwardLecturerAssignmentsMutation,
  useCreateLecturerAssignmentMutation,
  useGetCourseOfferingsQuery,
  useGetLecturerAssignmentsQuery,
  useRevokeLecturerAssignmentMutation,
  useUpdateLecturerAssignmentMutation,
  type LecturerAssignmentItem,
} from "@/store/api/academic-api";

const fieldClass =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

const ASSIGNMENT_ROLES = [
  "Lead lecturer",
  "Co-lecturer",
  "Teaching assistant",
] as const;

type AssignmentRole = (typeof ASSIGNMENT_ROLES)[number];

function initialsOf(name: string) {
  const clean = name.replace(/^(dr\.?|prof\.?|mr\.?|mrs\.?|ms\.?)\s+/i, "").trim();
  return (
    clean
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "LC"
  );
}

function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sortHistoryNewestFirst(items: LecturerAssignmentItem[]) {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.revoked_at ?? a.updated_at ?? a.created_at ?? 0).getTime();
    const bTime = new Date(b.revoked_at ?? b.updated_at ?? b.created_at ?? 0).getTime();
    if (bTime !== aTime) return bTime - aTime;
    return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
  });
}

function getPreviousAcademicYearLabel(label: string) {
  const match = /^(\d{4})\/(\d{4})$/.exec(label);
  if (!match) return null;
  return `${Number(match[1]) - 1}/${Number(match[2]) - 1}`;
}

export function LecturerAssignmentsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const offeringParam = searchParams.get("offering") ?? "";

  const { data: user } = useGetSessionQuery();
  const { showError, showSuccess } = useToast();
  const isDeptAdmin = user?.active_role === "department_admin";

  const { data: years = [] } = useGetAcademicYearsQuery();
  const { data: currentPeriod } = useGetCurrentAcademicPeriodQuery();
  const currentAcademicYearId =
    currentPeriod?.academic_year_id || years.find((year) => year.is_current)?.id || "";
  const currentAcademicYearLabel =
    currentPeriod?.academic_year_label ||
    years.find((year) => year.id === currentAcademicYearId)?.label ||
    "";
  const previousAcademicYearLabel = getPreviousAcademicYearLabel(currentAcademicYearLabel);
  const hasPreviousAcademicYear =
    !!previousAcademicYearLabel &&
    years.some((year) => year.label === previousAcademicYearLabel);
  const { data: departments = [] } = useGetDepartmentsQuery();
  const {
    data: offerings = [],
    isLoading: offeringsLoading,
  } = useGetCourseOfferingsQuery(
    currentAcademicYearId
      ? { academic_year_id: currentAcademicYearId, status: "active" }
      : undefined,
    {
      skip: !currentAcademicYearId,
      refetchOnMountOrArgChange: true,
    },
  );
  const { data: lecturers = [] } = useGetLecturersQuery(
    isDeptAdmin && user?.admin_profile?.department_id
      ? { department_id: user.admin_profile.department_id }
      : undefined,
    { refetchOnMountOrArgChange: true },
  );

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [roleFilter, setRoleFilter] = useState("All");

  const queryParams = useMemo(() => {
    const params: {
      course_offering_id?: string;
      department_id?: string;
      academic_year_id?: string;
      role?: string;
      search?: string;
    } = {};
    if (offeringParam) params.course_offering_id = offeringParam;
    if (!isDeptAdmin && deptFilter !== "All") params.department_id = deptFilter;
    if (currentAcademicYearId) params.academic_year_id = currentAcademicYearId;
    if (roleFilter !== "All") params.role = roleFilter;
    if (search.trim()) params.search = search.trim();
    return Object.keys(params).length ? params : undefined;
  }, [
    currentAcademicYearId,
    deptFilter,
    isDeptAdmin,
    offeringParam,
    roleFilter,
    search,
  ]);

  const { data: assignments = [], isLoading } = useGetLecturerAssignmentsQuery(queryParams, {
    skip: !currentAcademicYearId,
    refetchOnMountOrArgChange: true,
  });
  const {
    data: allActiveAssignments = [],
    isLoading: activeAssignmentsLoading,
  } = useGetLecturerAssignmentsQuery(
    currentAcademicYearId
      ? { academic_year_id: currentAcademicYearId }
      : undefined,
    {
      skip: !currentAcademicYearId,
      refetchOnMountOrArgChange: true,
    },
  );

  const [showHistory, setShowHistory] = useState(false);
  const { data: rawHistory = [] } = useGetLecturerAssignmentsQuery(
    { include_history: true, academic_year_id: currentAcademicYearId },
    { skip: !showHistory || !currentAcademicYearId, refetchOnMountOrArgChange: true },
  );
  const history = useMemo(() => sortHistoryNewestFirst(rawHistory), [rawHistory]);

  const [createAssignment, { isLoading: creating }] = useCreateLecturerAssignmentMutation();
  const [
    carryForwardAssignments,
    { isLoading: carryingForward },
  ] = useCarryForwardLecturerAssignmentsMutation();
  const [updateAssignment, { isLoading: updating }] = useUpdateLecturerAssignmentMutation();
  const [revokeAssignment, { isLoading: revoking }] = useRevokeLecturerAssignmentMutation();
  const [carryForwardAllOpen, setCarryForwardAllOpen] = useState(false);

  // Assign modal (opens only when user clicks "Assign lecturer")
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const isAssignOpen = assignModalOpen;

  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [selectedLecturerId, setSelectedLecturerId] = useState("");
  const [role, setRole] = useState<AssignmentRole>("Lead lecturer");
  const [reason, setReason] = useState("Semester teaching allocation");

  const effectiveOfferingId =
    selectedOfferingId || offeringParam || offerings[0]?.id || "";
  const effectiveOfferingObj = offerings.find((o) => o.id === effectiveOfferingId);
  const offeringAssignments = allActiveAssignments.filter(
    (assignment) => assignment.course_offering_id === effectiveOfferingId,
  );
  const assignedLecturerIds = new Set(offeringAssignments.map((assignment) => assignment.lecturer_id));
  const assignedRoles = new Set(offeringAssignments.map((assignment) => assignment.role));

  const sameDeptLecturers = effectiveOfferingObj
    ? lecturers.filter((lecturer) => lecturer.department_id === effectiveOfferingObj.department_id)
    : [];
  const candidateLecturers = (sameDeptLecturers.length ? sameDeptLecturers : lecturers).filter(
    (lecturer) => !assignedLecturerIds.has(lecturer.id),
  );

  const availableAssignRoles = ASSIGNMENT_ROLES.filter((item) => !assignedRoles.has(item));
  const effectiveRole = availableAssignRoles.includes(role)
    ? role
    : availableAssignRoles[0];

  const effectiveLecturerId =
    candidateLecturers.some((l) => l.id === selectedLecturerId)
      ? selectedLecturerId
      : candidateLecturers[0]?.id ?? "";

  // Manage modal
  const [managed, setManaged] = useState<LecturerAssignmentItem | null>(null);
  const [editLecturerId, setEditLecturerId] = useState("");
  const [editRole, setEditRole] = useState<AssignmentRole>("Lead lecturer");
  const [editReason, setEditReason] = useState("");
  const [addLecturerId, setAddLecturerId] = useState("");
  const [addRole, setAddRole] = useState<AssignmentRole>("Co-lecturer");
  const [addReason, setAddReason] = useState("Semester teaching allocation");

  const manageLecturers = useMemo(() => {
    if (!managed) return lecturers;
    const sameDept = lecturers.filter((l) => l.department_id === managed.department_id);
    return sameDept.length ? sameDept : lecturers;
  }, [lecturers, managed]);
  const managedOfferingAssignments = allActiveAssignments.filter(
    (assignment) => assignment.course_offering_id === managed?.course_offering_id,
  );
  const otherManagedAssignments = managedOfferingAssignments.filter(
    (assignment) => assignment.id !== managed?.id,
  );
  const managedAssignedLecturerIds = new Set(
    managedOfferingAssignments.map((assignment) => assignment.lecturer_id),
  );
  const manageReplacementLecturers = manageLecturers.filter(
    (lecturer) =>
      lecturer.id === managed?.lecturer_id ||
      !managedAssignedLecturerIds.has(lecturer.id),
  );
  const availableManageRoles = ASSIGNMENT_ROLES.filter(
    (item) => !managedOfferingAssignments.some((assignment) => assignment.role === item),
  );
  const editableManageRoles = ASSIGNMENT_ROLES.filter(
    (item) =>
      item === editRole ||
      !otherManagedAssignments.some((assignment) => assignment.role === item),
  );
  const editRoleConflicts = otherManagedAssignments.some(
    (assignment) => assignment.role === editRole,
  );
  const effectiveAddRole = availableManageRoles.includes(addRole)
    ? addRole
    : availableManageRoles[0];

  const filteredOfferingObj = offeringParam
    ? offerings.find((o) => o.id === offeringParam)
    : undefined;

  const activeOfferingIds = useMemo(
    () => new Set(allActiveAssignments.map((assignment) => assignment.course_offering_id)),
    [allActiveAssignments],
  );
  const unassignedOfferings = useMemo(
    () => offerings.filter((offering) => !activeOfferingIds.has(offering.id)),
    [activeOfferingIds, offerings],
  );
  const coveredOfferingsCount = useMemo(
    () => activeOfferingIds.size,
    [activeOfferingIds],
  );
  const unassignedCount = Math.max(0, offerings.length - coveredOfferingsCount);

  function closeAssignModal() {
    setAssignModalOpen(false);
  }

  function openAssignModal(courseOfferingId?: string) {
    setSelectedOfferingId(courseOfferingId || offeringParam || offerings[0]?.id || "");
    setSelectedLecturerId("");
    setRole("Lead lecturer");
    setReason("Semester teaching allocation");
    setAssignModalOpen(true);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!effectiveOfferingId || !effectiveLecturerId) {
      showError("Choose both a course offering and a lecturer.");
      return;
    }
    if (!effectiveRole) {
      showError("All assignment roles are already filled for this course offering.");
      return;
    }
    try {
      await createAssignment({
        course_offering_id: effectiveOfferingId,
        lecturer_id: effectiveLecturerId,
        role: effectiveRole,
        reason: reason.trim() || undefined,
      }).unwrap();
      closeAssignModal();
      showSuccess("Lecturer assigned to course offering.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to create assignment."));
    }
  }

  function openManage(item: LecturerAssignmentItem) {
    setManaged(item);
    setEditLecturerId(item.lecturer_id);
    const rolesUsedByOthers = allActiveAssignments
      .filter(
        (assignment) =>
          assignment.course_offering_id === item.course_offering_id &&
          assignment.id !== item.id,
      )
      .map((assignment) => assignment.role);
    const availableRole = ASSIGNMENT_ROLES.find(
      (assignmentRole) => !rolesUsedByOthers.includes(assignmentRole),
    );
    setEditRole(
      rolesUsedByOthers.includes(item.role) && availableRole
        ? availableRole
        : item.role,
    );
    setEditReason(item.reason ?? "");
    setAddLecturerId("");
    setAddRole("Co-lecturer");
    setAddReason("Semester teaching allocation");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!managed) return;
    try {
      await updateAssignment({
        id: managed.id,
        lecturer_id: editLecturerId !== managed.lecturer_id ? editLecturerId : undefined,
        role: editRole,
        reason: editReason.trim() || undefined,
      }).unwrap();
      setManaged(null);
      showSuccess("Assignment updated.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to update assignment."));
    }
  }

  async function handleAddToManagedOffering(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!managed || !addLecturerId || !effectiveAddRole) return;
    try {
      await createAssignment({
        course_offering_id: managed.course_offering_id,
        lecturer_id: addLecturerId,
        role: effectiveAddRole,
        reason: addReason.trim() || undefined,
      }).unwrap();
      setManaged(null);
      showSuccess("Lecturer added to this course offering.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to add lecturer to this offering."));
    }
  }

  async function handleRevoke() {
    if (!managed) return;
    try {
      await revokeAssignment(managed.id).unwrap();
      setManaged(null);
      showSuccess("Assignment revoked and recorded in history.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to revoke assignment."));
    }
  }

  async function handleCarryForward(courseOfferingId?: string) {
    try {
      const result = await carryForwardAssignments(
        courseOfferingId ? { course_offering_id: courseOfferingId } : undefined,
      ).unwrap();
      if (result.skipped.length > 0) {
        const firstSkipped = result.skipped[0];
        showError(
          `${result.copied_offerings} offering(s) copied; ${result.skipped.length} skipped. ` +
            `${firstSkipped.course_code}: ${firstSkipped.reason}`,
        );
      } else if (result.copied_offerings === 0) {
        showError("No previous-session lecturer assignments were available to copy.");
      } else {
        showSuccess(
          `Copied ${result.copied_assignments} lecturer assignment(s) to ${result.copied_offerings} offering(s).`,
        );
      }
      setCarryForwardAllOpen(false);
    } catch (error) {
      showError(
        getApiErrorMessage(error, "Unable to carry forward previous-session lecturers."),
      );
    }
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <div className="flex flex-wrap items-center gap-2">
            {hasPreviousAcademicYear ? (
              <AdminButton
                disabled={
                  carryingForward ||
                  activeAssignmentsLoading ||
                  offeringsLoading ||
                  unassignedOfferings.length === 0 ||
                  !currentAcademicYearId
                }
                onClick={() => setCarryForwardAllOpen(true)}
                variant="secondary"
              >
                <Copy aria-hidden="true" size={14} />
                Use previous lecturers for all
              </AdminButton>
            ) : null}
            <AdminButton onClick={() => setShowHistory(true)} variant="secondary">
              <History aria-hidden="true" size={14} />
              View history
            </AdminButton>
            <AdminButton onClick={() => openAssignModal()}>
              <Plus aria-hidden="true" size={14} />
              Assign lecturer
            </AdminButton>
          </div>
        }
        description={
          `${isDeptAdmin
            ? `Manage lecturer access for courses in ${user?.admin_profile?.department ?? "your department"}.`
            : "Assignments define lecturer access to rosters, reports, and review queues."
          } Current academic year: ${currentAcademicYearLabel || "not set"}.`
        }
        eyebrow="Access / Teaching"
        title="Lecturer assignments"
      />

      {/* KPI Strip */}
      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard
          icon={<UserCheck size={15} />}
          label="Active assignments"
          note={isDeptAdmin ? "In your department" : "Across all departments"}
          value={isLoading ? "…" : String(allActiveAssignments.length)}
        />
        <AdminMetricCard
          icon={<BookOpen size={15} />}
          label="Courses covered"
          note={`Of ${offerings.length} course offerings`}
          value={isLoading ? "…" : String(coveredOfferingsCount)}
        />
        <AdminMetricCard
          icon={<Users size={15} />}
          label="Unassigned offerings"
          note="Ready for lecturer assignment"
          value={isLoading ? "…" : String(unassignedCount)}
        />
      </div>

      {/* Search & Filters Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e4e8e7] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(12,36,38,0.03)]">
        <div className="flex min-w-[200px] flex-1 items-center gap-2">
          <Search aria-hidden="true" className="text-[#78898c]" size={15} />
          <input
            aria-label="Search lecturer assignments"
            className="h-7 w-full border-0 bg-transparent p-0 text-[13px] text-[#0f2426] outline-none placeholder:text-[#8c9c9e]"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search lecturer, email, course code or title…"
            value={search}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-l border-[#edf1f0] pl-3 text-[12px] text-[#5a6d70]">
          {!isDeptAdmin ? (
            <div className="flex items-center gap-1.5">
              <span>Dept</span>
              <Select
                align="end"
                ariaLabel="Filter by department"
                className="w-[178px]"
                onValueChange={setDeptFilter}
                options={[
                  { value: "All", label: "All departments" },
                  ...departments.map((d) => ({ value: d.id, label: `${d.code} · ${d.name}` })),
                ]}
                size="sm"
                value={deptFilter}
              />
            </div>
          ) : null}
          <div className="flex items-center gap-1.5">
            <span>Role</span>
            <Select
              align="end"
              ariaLabel="Filter by assignment role"
              className="w-[154px]"
              onValueChange={setRoleFilter}
              options={[
                { value: "All", label: "All roles" },
                ...ASSIGNMENT_ROLES.map((r) => ({ value: r, label: r })),
              ]}
              size="sm"
              value={roleFilter}
            />
          </div>
        </div>
      </div>

      {/* Active Course Offering Filter Chip */}
      {offeringParam ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cde8df] bg-[#ecf8f3] px-3.5 py-2.5 text-[12px] text-[#0e6f56]">
          <span>
            Showing assignments for{" "}
            <strong className="font-semibold">
              {filteredOfferingObj
                ? `${filteredOfferingObj.code} · ${filteredOfferingObj.title}`
                : "selected course offering"}
            </strong>
          </span>
          <button
            className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-[#096559] transition hover:bg-[#e1f2ec]"
            onClick={() => router.replace("/admin/assignments")}
            type="button"
          >
            <X aria-hidden="true" size={12} />
            Show all offerings
          </button>
        </div>
      ) : null}

      <AdminCard
        className="mb-5"
        description="Use lecturers assigned to the matching course in the same semester of the previous academic year. Existing assignments are never replaced."
        title={`Unassigned offerings · ${unassignedOfferings.length}`}
      >
        {offeringsLoading || activeAssignmentsLoading ? (
          <p className="m-0 py-6 text-center text-[12px] text-[#78898c]">
            Loading current-year offerings…
          </p>
        ) : !currentAcademicYearId ? (
          <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-5 text-center text-[12px] text-[#78898c]">
            Set a current academic year and teaching period in Academic Setup first.
          </p>
        ) : unassignedOfferings.length === 0 ? (
          <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-5 text-center text-[12px] text-[#78898c]">
            Every active course offering in {currentAcademicYearLabel} already has a lecturer.
          </p>
        ) : (
          <>
            {!hasPreviousAcademicYear ? (
              <p className="mb-3 mt-0 text-[12px] text-[#78898c]">
                No previous academic year is available. Assign lecturers manually.
              </p>
            ) : null}
            <AdminTable
              headers={["Course offering", "Department", "Semester", "Action"]}
              rows={unassignedOfferings.map((offering) => [
                <span className="font-medium text-[#0f2426]" key="course">
                  <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                    {offering.code}
                  </span>
                  {offering.title}
                </span>,
                <span className="text-[12px] text-[#4f6366]" key="department">
                  {offering.department_name}
                </span>,
                <span className="text-[12px] text-[#4f6366]" key="semester">
                  {offering.semester}
                </span>,
                <div className="flex flex-wrap gap-1" key="actions">
                  <button
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#0d7c6e] transition hover:bg-[#ebf6f3]"
                    onClick={() => openAssignModal(offering.id)}
                    type="button"
                  >
                    <Plus aria-hidden="true" size={13} />
                    Assign lecturer
                  </button>
                  {hasPreviousAcademicYear ? (
                    <button
                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#0d7c6e] transition hover:bg-[#ebf6f3] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={carryingForward || activeAssignmentsLoading}
                      onClick={() => void handleCarryForward(offering.id)}
                      type="button"
                    >
                      <Copy aria-hidden="true" size={13} />
                      Use previous lecturers
                    </button>
                  ) : null}
                </div>,
              ])}
            />
          </>
        )}
      </AdminCard>

      {/* Full-width Spacious Table */}
      <AdminCard
        description="Click Manage to reassign a lecturer, change role, or revoke access."
        title="Active lecturer assignments"
      >
        {isLoading ? (
          <p className="m-0 py-10 text-center text-[12px] text-[#78898c]">
            Loading assignments…
          </p>
        ) : assignments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#e4e8e7] p-8 text-center">
            <p className="m-0 text-[13px] font-medium text-[#0f2426]">
              No active lecturer assignments match your filters.
            </p>
            <p className="mb-4 mt-1 text-[12px] text-[#5a6d70]">
              Assign a lecturer to give them access to rosters, sessions, and reports.
            </p>
            <AdminButton onClick={() => openAssignModal()}>
              <Plus aria-hidden="true" size={14} />
              Assign lecturer
            </AdminButton>
          </div>
        ) : (
          <AdminTable
            headers={["Lecturer", "Course offering", "Department", "Role", "Assigned by", "Action"]}
            rows={assignments.map((item) => [
              <span className="flex items-center gap-3 py-0.5" key="lec">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-[#ebf6f3] text-[10px] font-semibold text-[#096559]"
                >
                  {initialsOf(item.lecturer_name)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-[#0f2426]">
                    {item.lecturer_name}
                  </span>
                  <span className="block truncate text-[11px] text-[#78898c]">
                    {item.lecturer_email}
                  </span>
                </span>
              </span>,
              <span className="flex flex-col gap-0.5" key="course">
                <span className="inline-flex items-center gap-2">
                  <span className="rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                    {item.course_code}
                  </span>
                  <span className="font-medium text-[#0f2426]">{item.course_title}</span>
                </span>
                <span className="text-[11px] text-[#78898c]">
                  {item.academic_year_label} · {item.semester}
                </span>
              </span>,
              <span className="text-[12px] text-[#4f6366]" key="dept">
                {item.department_name}
              </span>,
              <StatusBadge
                dot={false}
                key="role"
                tone={
                  item.role === "Lead lecturer"
                    ? "success"
                    : item.role === "Co-lecturer"
                      ? "info"
                      : "neutral"
                }
              >
                {item.role}
              </StatusBadge>,
              <span className="flex flex-col" key="by">
                <span className="text-[12px] text-[#0f2426]">
                  {item.assigned_by_name ?? "System seed"}
                </span>
                <span className="text-[11px] text-[#78898c]">
                  {formatDateTime(item.updated_at ?? item.created_at)}
                </span>
              </span>,
              <button
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12px] font-medium text-[#0d7c6e] transition hover:bg-[#ebf6f3]"
                key={item.id}
                onClick={() => openManage(item)}
                type="button"
              >
                Manage <ArrowRight aria-hidden="true" size={12} />
              </button>,
            ])}
          />
        )}
        <div className="mt-3 text-[11px] text-[#78898c]">
          Showing {assignments.length} live assignment{assignments.length === 1 ? "" : "s"}
        </div>
      </AdminCard>

      <AdminDialog
        description={`This will copy lecturer roles from matching courses in the previous session into unassigned offerings in ${currentAcademicYearLabel}.`}
        onClose={() => setCarryForwardAllOpen(false)}
        open={carryForwardAllOpen}
        title="Use previous-session lecturers?"
      >
        <div className="grid gap-4">
          <p className="m-0 text-[13px] leading-relaxed text-[#4f6366]">
            {unassignedOfferings.length} unassigned active offering(s) will be checked.
            Existing assignments are not replaced. Courses without a matching prior
            offering or active lecturer assignments will be reported as skipped.
          </p>
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton
              onClick={() => setCarryForwardAllOpen(false)}
              variant="secondary"
            >
              Cancel
            </AdminButton>
            <AdminButton
              disabled={carryingForward || unassignedOfferings.length === 0}
              onClick={() => void handleCarryForward()}
            >
              <Copy aria-hidden="true" size={14} />
              {carryingForward ? "Copying…" : "Apply to all unassigned"}
            </AdminButton>
          </div>
        </div>
      </AdminDialog>

      {/* Assign Lecturer Modal */}
      <AdminDialog
        description="Grant a lecturer access to a course offering in the current academic year."
        onClose={closeAssignModal}
        open={isAssignOpen}
        title="Assign a lecturer"
      >
        <form className="grid gap-4" onSubmit={handleCreate}>
          <div className={labelClass}>
            <span>Course offering *</span>
            <Select
              ariaLabel="Course offering"
              onValueChange={setSelectedOfferingId}
              options={offerings.map((o) => ({
                value: o.id,
                label: `${o.code} · ${o.title}`,
                description: `${o.department_name} · ${o.academic_year_label} ${o.semester}`,
              }))}
              placeholder={offerings.length === 0 ? "No offerings yet" : "Select offering"}
              value={effectiveOfferingId}
            />
          </div>

          <div className={labelClass}>
            <span>Lecturer *</span>
            <Select
              ariaLabel="Lecturer"
              onValueChange={setSelectedLecturerId}
              options={candidateLecturers.map((l) => ({
                value: l.id,
                label: l.full_name,
                description: l.department ?? l.email,
              }))}
              placeholder={
                candidateLecturers.length === 0
                  ? "No unassigned lecturers available"
                  : "Select lecturer"
              }
              value={effectiveLecturerId}
            />
          </div>

          <div className={labelClass}>
            <span>Assignment role</span>
            <Select
              ariaLabel="Assignment role"
              onValueChange={(value) => setRole(value as AssignmentRole)}
              disabled={availableAssignRoles.length === 0}
              options={availableAssignRoles}
              value={effectiveRole ?? ""}
            />
            {availableAssignRoles.length === 0 ? (
              <span className="text-[11px] text-[#b42334]">
                Every assignment role is already filled for this offering.
              </span>
            ) : null}
          </div>

          <label className={labelClass}>
            Reason
            <input
              className={fieldClass}
              onChange={(event) => setReason(event.target.value)}
              value={reason}
            />
          </label>

          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={closeAssignModal} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton
              disabled={
                creating ||
                !effectiveOfferingId ||
                !effectiveLecturerId ||
                !effectiveRole
              }
              type="submit"
            >
              {creating ? "Assigning…" : "Create assignment"}
            </AdminButton>
          </div>
        </form>
      </AdminDialog>

      {/* Assignment History Modal (Newest to Oldest, with actor name) */}
      <AdminDialog
        description="Sorted newest to oldest, including who performed each action."
        onClose={() => setShowHistory(false)}
        open={showHistory}
        size="lg"
        title="Lecturer assignment history"
      >
        <div className="grid gap-2.5">
          {history.length === 0 ? (
            <p className="m-0 py-6 text-center text-[12px] text-[#78898c]">
              No assignment history recorded yet.
            </p>
          ) : (
            history.map((item) => {
              const isRevoked = !item.is_active;
              const eventTime = isRevoked
                ? item.revoked_at
                : item.updated_at ?? item.created_at;
              const actorName = isRevoked
                ? item.revoked_by_name ?? "System"
                : item.assigned_by_name ?? "System seed";
              return (
                <div
                  className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] px-4 py-3.5"
                  key={item.id}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[#e4e8e7] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                        {item.course_code}
                      </span>
                      <p className="m-0 text-[13px] font-semibold text-[#0f2426]">
                        {item.lecturer_name} · {item.role}
                      </p>
                    </div>
                    <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">
                      {item.course_title} · {item.department_name}
                    </p>
                    {item.reason ? (
                      <p className="mb-0 mt-1 text-[11px] text-[#4f6366]">{item.reason}</p>
                    ) : null}
                    <p className="mb-0 mt-1.5 text-[11px] text-[#78898c]">
                      {isRevoked ? "Revoked by" : "Action by"}{" "}
                      <strong className="font-semibold text-[#0f2426]">{actorName}</strong>
                      {" · "}
                      {formatDateTime(eventTime)}
                    </p>
                  </div>
                  <StatusBadge tone={item.is_active ? "success" : "neutral"}>
                    {item.is_active ? "Active" : "Revoked"}
                  </StatusBadge>
                </div>
              );
            })
          )}
        </div>
      </AdminDialog>

      {/* Manage Course Assignment Modal (with Change Lecturer support) */}
      <AdminDialog
        description={
          managed
            ? `${managed.course_code} · ${managed.course_title} (${managed.department_name})`
            : ""
        }
        onClose={() => setManaged(null)}
        open={managed !== null}
        title="Manage course assignment"
      >
        {managed ? (
          <div className="grid gap-4">
            <form className="grid gap-4" onSubmit={handleUpdate}>
              <div className={labelClass}>
                <span>Lecturer</span>
                <Select
                  ariaLabel="Lecturer"
                  onValueChange={setEditLecturerId}
                  options={manageReplacementLecturers.map((l) => ({
                    value: l.id,
                    label: l.full_name,
                    description: l.department ?? l.email,
                  }))}
                  value={editLecturerId}
                />
              </div>
              <div className={labelClass}>
                <span>Assignment role</span>
                <Select
                  ariaLabel="Assignment role"
                  onValueChange={(value) => setEditRole(value as AssignmentRole)}
                  options={editableManageRoles}
                  value={editRole}
                />
                {editRoleConflicts ? (
                  <span className="text-[11px] text-[#b42334]">
                    This role is already assigned on this offering. Select an unused role or revoke an assignment.
                  </span>
                ) : null}
              </div>
              <label className={labelClass}>
                Reason / note
                <input
                  className={fieldClass}
                  onChange={(event) => setEditReason(event.target.value)}
                  value={editReason}
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f0] pt-4">
                <button
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#f2d0d4] bg-[#fdf0f2] px-3 text-[12px] font-medium text-[#b42334] transition hover:bg-[#fae2e5] disabled:opacity-60"
                  disabled={revoking}
                  onClick={handleRevoke}
                  type="button"
                >
                  {revoking ? "Revoking…" : "Revoke assignment"}
                </button>
                <div className="flex gap-2">
                  <AdminButton onClick={() => setManaged(null)} variant="secondary">
                    Close
                  </AdminButton>
                  <AdminButton disabled={updating || editRoleConflicts} type="submit">
                    {updating ? "Saving…" : "Save changes"}
                  </AdminButton>
                </div>
              </div>
            </form>

            <section className="grid gap-3 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3.5">
              <div>
                <h3 className="m-0 text-[12px] font-semibold text-[#0f2426]">
                  Other lecturers on this offering
                </h3>
                {otherManagedAssignments.length > 0 ? (
                  <ul className="mb-0 mt-2 grid gap-1.5 pl-4 text-[11px] text-[#4f6366]">
                    {otherManagedAssignments.map((assignment) => (
                      <li key={assignment.id}>
                        {assignment.lecturer_name} · {assignment.role}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mb-0 mt-1 text-[11px] text-[#78898c]">
                    No other lecturers are assigned yet.
                  </p>
                )}
              </div>

              <form className="grid gap-3 border-t border-[#e4e8e7] pt-3" onSubmit={handleAddToManagedOffering}>
                <div className={labelClass}>
                  <span>Add lecturer</span>
                  <Select
                    ariaLabel="Add another lecturer"
                    onValueChange={setAddLecturerId}
                    options={manageLecturers
                      .filter((lecturer) => !managedAssignedLecturerIds.has(lecturer.id))
                      .map((lecturer) => ({
                        value: lecturer.id,
                        label: lecturer.full_name,
                        description: lecturer.department ?? lecturer.email,
                      }))}
                    placeholder={
                      manageLecturers.every((lecturer) =>
                        managedAssignedLecturerIds.has(lecturer.id),
                      )
                        ? "No unassigned lecturers available"
                        : "Select lecturer"
                    }
                    value={addLecturerId}
                  />
                </div>
                <div className={labelClass}>
                  <span>Available role</span>
                  <Select
                    ariaLabel="Available assignment role"
                    disabled={availableManageRoles.length === 0}
                    onValueChange={(value) => setAddRole(value as AssignmentRole)}
                    options={availableManageRoles}
                    value={effectiveAddRole ?? ""}
                  />
                  {availableManageRoles.length === 0 ? (
                    <span className="text-[11px] text-[#b42334]">
                      All assignment roles are filled. Change an existing role to make one available.
                    </span>
                  ) : null}
                </div>
                <label className={labelClass}>
                  Reason / note
                  <input
                    className={fieldClass}
                    onChange={(event) => setAddReason(event.target.value)}
                    value={addReason}
                  />
                </label>
                <div className="flex justify-end">
                  <AdminButton
                    disabled={
                      creating ||
                      !addLecturerId ||
                      !effectiveAddRole ||
                      manageLecturers.every((lecturer) =>
                        managedAssignedLecturerIds.has(lecturer.id),
                      )
                    }
                    type="submit"
                  >
                    {creating ? "Adding…" : "Add lecturer"}
                  </AdminButton>
                </div>
              </form>
            </section>
          </div>
        ) : null}
      </AdminDialog>
    </div>
  );
}
