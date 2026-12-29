"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Plus,
  Search,
  Trash2,
  UserCheck,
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
import { DatePicker } from "@/components/ui/date-picker";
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
  useGetAcademicPeriodsQuery,
  useCreateAcademicYearMutation,
  useCreateCourseOfferingMutation,
  useDeleteCourseOfferingMutation,
  useGetAcademicOverviewQuery,
  useGetCourseOfferingsQuery,
  useSaveAcademicPeriodMutation,
  useSaveCurrentAcademicPeriodMutation,
  useUpdateCourseOfferingMutation,
  type CourseOfferingItem,
} from "@/store/api/academic-api";
export { UsersRolesView } from "./users-roles-view";
export { LecturerAssignmentsView } from "./lecturer-assignments-view";

const fieldClass =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

const ASSIGNMENT_ROLES = [
  "Lead lecturer",
  "Co-lecturer",
  "Teaching assistant",
] as const;

type AssignmentRole = (typeof ASSIGNMENT_ROLES)[number];

function getNextAcademicYearLabel(years: { label: string }[]) {
  const latestStartYear = years.reduce((latest, year) => {
    const match = /^(\d{4})\/(\d{4})$/.exec(year.label);
    if (!match || Number(match[2]) !== Number(match[1]) + 1) return latest;
    return Math.max(latest, Number(match[1]));
  }, 0);

  if (!latestStartYear) return "";
  const nextStartYear = latestStartYear + 1;
  return `${nextStartYear}/${nextStartYear + 1}`;
}

export function AcademicSetupView() {
  const { data: user } = useGetSessionQuery();
  const { showError, showSuccess } = useToast();
  const isSchoolAdmin = user?.active_role === "school_admin";
  const isDeptAdmin = user?.active_role === "department_admin";

  const { data: overview, isLoading, isError } = useGetAcademicOverviewQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [createYear, { isLoading: creatingYear }] = useCreateAcademicYearMutation();
  const [savePeriod, { isLoading: savingPeriod }] = useSaveAcademicPeriodMutation();
  const [activatePeriod, { isLoading: activatingPeriod }] =
    useSaveCurrentAcademicPeriodMutation();

  const faculties = useMemo(() => overview?.faculties ?? [], [overview]);
  const years = useMemo(() => overview?.academic_years ?? [], [overview]);
  const currentPeriod = overview?.current_period ?? null;

  const [selectedFacultyId, setSelectedFacultyId] = useState<string>("");

  const [periodYearId, setPeriodYearId] = useState<string>("");
  const [semesterDraft, setSemesterDraft] = useState<"Semester 1" | "Semester 2" | null>(null);
  const [startDateDraft, setStartDateDraft] = useState<string | null>(null);
  const [endDateDraft, setEndDateDraft] = useState<string | null>(null);
  const [registrationOpenDraft, setRegistrationOpenDraft] = useState<boolean | null>(null);

  const [yearDialogOpen, setYearDialogOpen] = useState(false);
  const [newYearLabel, setNewYearLabel] = useState("");
  const [newYearCurrent, setNewYearCurrent] = useState(false);
  const [yearError, setYearError] = useState("");

  const activeFaculty = faculties.find((f) => f.id === selectedFacultyId) ?? faculties[0] ?? null;
  const departments = activeFaculty?.departments ?? [];

  const effectivePeriodYearId =
    periodYearId || currentPeriod?.academic_year_id || years[0]?.id || "";
  const semester: "Semester 1" | "Semester 2" =
    semesterDraft ??
    (currentPeriod?.academic_year_id === effectivePeriodYearId &&
    currentPeriod.semester === "Semester 2"
      ? "Semester 2"
      : "Semester 1");
  const { data: setupPeriods = [] } = useGetAcademicPeriodsQuery(
    effectivePeriodYearId ? { academic_year_id: effectivePeriodYearId } : undefined,
  );
  const selectedSetupPeriod = setupPeriods.find((period) => period.semester === semester);
  const startDate = startDateDraft ?? selectedSetupPeriod?.start_date ?? "";
  const endDate = endDateDraft ?? selectedSetupPeriod?.end_date ?? "";
  const registrationOpen =
    registrationOpenDraft ?? selectedSetupPeriod?.registration_open ?? true;

  function resetPeriodDrafts() {
    setStartDateDraft(null);
    setEndDateDraft(null);
    setRegistrationOpenDraft(null);
  }

  async function handleSavePeriod(makeCurrent = false) {
    if (!effectivePeriodYearId) {
      showError("Select an academic year before saving the period.");
      return;
    }
    if (!startDate || !endDate) {
      showError("Choose both the start and end dates for the teaching period.");
      return;
    }
    if (endDate < startDate) {
      showError("Teaching period end date must be on or after the start date.");
      return;
    }
    try {
      const payload = {
        academic_year_id: effectivePeriodYearId,
        semester,
        start_date: startDate,
        end_date: endDate,
        registration_open: registrationOpen,
      };
      if (makeCurrent) {
        await activatePeriod(payload).unwrap();
      } else {
        await savePeriod(payload).unwrap();
      }
      resetPeriodDrafts();
      showSuccess(
        makeCurrent
          ? `${semester} is now the current teaching period.`
          : `${semester} saved for ${
              years.find((year) => year.id === effectivePeriodYearId)?.label ??
              "the selected year"
            }.`,
      );
    } catch (error) {
      showError(
        getApiErrorMessage(
          error,
          makeCurrent
            ? "Could not activate the academic period."
            : "Could not save the academic period.",
        ),
      );
    }
  }

  async function handleCreateYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setYearError("");
    const label = newYearLabel.trim();
    if (!label) {
      setYearError("Enter an academic year label such as 2027/2028.");
      return;
    }
    try {
      const created = await createYear({
        label,
        is_current: newYearCurrent,
      }).unwrap();
      setPeriodYearId(created.id);
      setSemesterDraft("Semester 1");
      resetPeriodDrafts();
      setYearDialogOpen(false);
      setNewYearLabel("");
      showSuccess(`Academic year ${created.label} created.`);
    } catch (error) {
      setYearError(getApiErrorMessage(error, "Unable to create academic year."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        action={
          isSchoolAdmin ? (
            <AdminButton
              onClick={() => {
                setYearError("");
                setNewYearLabel(getNextAcademicYearLabel(years));
                setNewYearCurrent(false);
                setYearDialogOpen(true);
              }}
            >
              <Plus aria-hidden="true" size={14} />
              Add academic year
            </AdminButton>
          ) : (
            <StatusBadge tone="info">Department view</StatusBadge>
          )
        }
        description="Set up academic years and semester periods. Every course offering belongs to a specific year and semester."
        eyebrow="Institution setup"
        title="Academic structure"
      />

      {isError ? (
        <AdminNotice className="mb-5" title="Unable to load academic data" tone="red">
          Make sure the backend API is running and that you have run the latest migrations and seed scripts.
        </AdminNotice>
      ) : null}

      {/* <AdminNotice className="mb-5" title="How academic setup works">
        An academic year is the overall session (for example, 2026/2027). Semester 1 and
        Semester 2 are separate teaching periods inside that session, each with its own
        dates and registration window. Save a period to configure it; use “Save and set as
        current” only when that semester should become the institution’s active period.
        When a semester is first configured, active offerings from the same semester in the
        immediately previous session are copied. Lecturer assignments are made separately.
      </AdminNotice> */}

      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard
          label="Faculties"
          note="Active divisions"
          value={isLoading ? "…" : String(overview?.faculties_count ?? 0)}
        />
        <AdminMetricCard
          label="Departments"
          note={activeFaculty ? `${activeFaculty.departments.length} in ${activeFaculty.name}` : "Across institution"}
          value={isLoading ? "…" : String(overview?.departments_count ?? 0)}
        />
        <AdminMetricCard
          label="Academic years"
          note={currentPeriod ? `Current: ${currentPeriod.academic_year_label}` : "No active period yet"}
          value={isLoading ? "…" : String(overview?.academic_years_count ?? 0)}
        />
        <AdminMetricCard
          label="Active offerings"
          note={currentPeriod ? currentPeriod.semester : "Across all periods"}
          value={isLoading ? "…" : String(overview?.active_offerings_count ?? 0)}
        />
      </div>

      {isDeptAdmin ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <AdminCard
            description="Your assigned faculty and department"
            title="Department scope"
          >
            {isLoading ? (
              <p className="m-0 py-6 text-center text-[12px] text-[#78898c]">Loading department…</p>
            ) : !activeFaculty ? (
              <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-4 text-center text-[12px] text-[#78898c]">
                No department linked to this account yet.
              </p>
            ) : (
              <div className="grid gap-3">
                <div className="rounded-xl border border-[#edf1f0] bg-[#f8faf9] p-4">
                  <p className="m-0 text-[11px] font-medium text-[#78898c]">Faculty</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="m-0 truncate text-[15px] font-semibold text-[#0f2426]">
                      {activeFaculty.name}
                    </p>
                    <span className="shrink-0 rounded border border-[#e4e8e7] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4f6366]">
                      {activeFaculty.code}
                    </span>
                  </div>
                </div>

                {departments.map((dept) => (
                  <div
                    className="rounded-xl border border-[#cde8df] bg-[#ecf8f3]/70 p-4"
                    key={dept.id}
                  >
                    <p className="m-0 text-[11px] font-medium text-[#0e6f56]">Department</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="m-0 truncate text-[15px] font-semibold text-[#0f2426]">
                        {dept.name}
                      </p>
                      <span className="shrink-0 rounded border border-[#cde8df] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#096559]">
                        {dept.code}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          <AdminCard
            description="Active term set by your school administrator"
            title="Current academic period"
          >
            <form className="grid gap-3.5" onSubmit={(event) => event.preventDefault()}>
              <div className={labelClass}>
                <span>Academic year</span>
                <Select
                  ariaLabel="Academic year"
                  disabled
                  onValueChange={setPeriodYearId}
                  options={years.map((y) => ({
                    value: y.id,
                    label: y.label,
                  }))}
                  placeholder={years.length === 0 ? "No academic years yet" : "Select year"}
                  value={effectivePeriodYearId}
                />
              </div>

              <div className={labelClass}>
                <span>Active semester</span>
                <Select
                  ariaLabel="Semester to configure"
                  disabled
                  onValueChange={(value) =>
                    setSemesterDraft(value === "Semester 2" ? "Semester 2" : "Semester 1")
                  }
                  options={["Semester 1", "Semester 2"]}
                  value={semester}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className={labelClass}>
                  <span>Teaching period from</span>
                  <DatePicker
                    ariaLabel="Teaching period start date"
                    disabled
                    onChange={setStartDateDraft}
                    placeholder="Start date"
                    value={startDate}
                  />
                </div>
                <div className={labelClass}>
                  <span>Teaching period to</span>
                  <DatePicker
                    ariaLabel="Teaching period end date"
                    disabled
                    onChange={setEndDateDraft}
                    placeholder="End date"
                    value={endDate}
                  />
                </div>
              </div>

              <div
                className={`rounded-xl border p-3.5 ${
                  registrationOpen
                    ? "border-[#cde8df] bg-[#ecf8f3]"
                    : "border-[#e4e8e7] bg-[#f8faf9]"
                }`}
              >
                <p
                  className={`m-0 text-[12px] font-semibold ${
                    registrationOpen ? "text-[#0e6f56]" : "text-[#4f6366]"
                  }`}
                >
                  {registrationOpen ? "Registration is open" : "Registration is closed"}
                </p>
                <p className="mb-0 mt-0.5 text-[11px] leading-relaxed text-[#3a5054]">
                  The school administrator sets the current period. Course offerings can be
                  managed for any configured session and semester.
                </p>
              </div>
            </form>
          </AdminCard>
        </div>
      ) : (
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)_minmax(0,1.2fr)]">
        <AdminCard
          description="Select a faculty"
          title="Faculties"
        >
          {isLoading ? (
            <p className="m-0 py-6 text-center text-[12px] text-[#78898c]">Loading faculties…</p>
          ) : faculties.length === 0 ? (
            <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-4 text-center text-[12px] text-[#78898c]">
              No faculties available.
            </p>
          ) : (
            <div className="grid gap-1">
              {faculties.map((fac) => {
                const selected = fac.id === activeFaculty?.id;
                return (
                  <button
                    className={`flex h-10 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-[13px] transition ${
                      selected
                        ? "bg-[#ebf6f3] font-semibold text-[#096559]"
                        : "text-[#3a5054] hover:bg-[#f8faf9] hover:text-[#0f2426]"
                    }`}
                    key={fac.id}
                    onClick={() => setSelectedFacultyId(fac.id)}
                    type="button"
                  >
                    <span className="min-w-0 flex-1 truncate">{fac.name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                          selected
                            ? "bg-white text-[#096559]"
                            : "bg-[#f2f5f4] text-[#5a6d70]"
                        }`}
                      >
                        {fac.department_count}
                      </span>
                      {selected ? <ArrowRight aria-hidden="true" size={13} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </AdminCard>

        <AdminCard
          description={`${departments.length} department${departments.length === 1 ? "" : "s"}`}
          title={activeFaculty ? activeFaculty.name : "Departments"}
        >
          {departments.length === 0 ? (
            <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-4 text-center text-[12px] text-[#78898c]">
              No departments found.
            </p>
          ) : (
            <ul className="m-0 divide-y divide-[#edf1f0] list-none p-0">
              {departments.map((dept) => (
                <li
                  className="flex min-h-10 items-center justify-between gap-3 py-2 text-[13px]"
                  key={dept.id}
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-[#0f2426]">
                    {dept.name}
                  </span>
                  <span className="shrink-0 rounded border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4f6366]">
                    {dept.code}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard
          description={
            isSchoolAdmin
              ? "Configure a semester’s dates, then set it as current when it should be active"
              : "Active term set by your school administrator"
          }
          title={isSchoolAdmin ? "Teaching period setup" : "Current academic period"}
        >
          <form
            className="grid gap-3.5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSavePeriod();
            }}
          >
            <div className={labelClass}>
              <span>Academic year</span>
              <Select
                ariaLabel="Academic year"
                disabled={!isSchoolAdmin || years.length === 0}
                onValueChange={(value) => {
                  setPeriodYearId(value);
                  setSemesterDraft(null);
                  resetPeriodDrafts();
                }}
                options={years.map((y) => ({
                  value: y.id,
                  label: y.label,
                  description: y.is_current ? "Current year" : undefined,
                }))}
                placeholder={years.length === 0 ? "No academic years yet" : "Select year"}
                value={effectivePeriodYearId}
              />
            </div>

            <div className={labelClass}>
              <span>Semester to configure</span>
              <Select
                ariaLabel="Semester to configure"
                disabled={!isSchoolAdmin}
                onValueChange={(value) => {
                  setSemesterDraft(value === "Semester 2" ? "Semester 2" : "Semester 1");
                  resetPeriodDrafts();
                }}
                options={["Semester 1", "Semester 2"]}
                value={semester}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className={labelClass}>
                <span>Teaching period from</span>
                <DatePicker
                  ariaLabel="Teaching period start date"
                  disabled={!isSchoolAdmin}
                  maxDate={endDate || undefined}
                  onChange={setStartDateDraft}
                  placeholder="Start date"
                  value={startDate}
                />
              </div>
              <div className={labelClass}>
                <span>Teaching period to</span>
                <DatePicker
                  ariaLabel="Teaching period end date"
                  disabled={!isSchoolAdmin}
                  minDate={startDate || undefined}
                  onChange={setEndDateDraft}
                  placeholder="End date"
                  value={endDate}
                />
              </div>
            </div>

            <label
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 transition ${
                registrationOpen
                  ? "border-[#cde8df] bg-[#ecf8f3]"
                  : "border-[#e4e8e7] bg-[#f8faf9]"
              } ${isSchoolAdmin ? "cursor-pointer" : "cursor-default"}`}
            >
              <input
                checked={registrationOpen}
                className="mt-0.5 size-4 accent-[#0d7c6e]"
                disabled={!isSchoolAdmin}
                onChange={(event) => setRegistrationOpenDraft(event.target.checked)}
                type="checkbox"
              />
              <div>
                <p
                  className={`m-0 text-[12px] font-semibold ${
                    registrationOpen ? "text-[#0e6f56]" : "text-[#4f6366]"
                  }`}
                >
                  {registrationOpen ? "Registration is open" : "Registration is closed"}
                </p>
                <p className="mb-0 mt-0.5 text-[11px] leading-relaxed text-[#3a5054]">
                  Registration is controlled for this semester. Offerings are attached to a
                  selected semester, and lecturer assignments are managed separately.
                </p>
              </div>
            </label>

            {isSchoolAdmin ? (
              <div className="grid gap-2">
                <AdminButton
                  className="w-full"
                  disabled={
                    savingPeriod ||
                    activatingPeriod ||
                    !effectivePeriodYearId ||
                    !startDate ||
                    !endDate
                  }
                  type="submit"
                  variant="secondary"
                >
                  <Calendar aria-hidden="true" size={14} />
                  {savingPeriod ? "Saving…" : "Save teaching period"}
                </AdminButton>
                <AdminButton
                  className="w-full"
                  disabled={
                    savingPeriod ||
                    activatingPeriod ||
                    !effectivePeriodYearId ||
                    !startDate ||
                    !endDate
                  }
                  onClick={() => void handleSavePeriod(true)}
                  type="button"
                >
                  <Check aria-hidden="true" size={14} />
                  {activatingPeriod ? "Activating…" : "Save and set as current"}
                </AdminButton>
                <p className="m-0 text-[11px] leading-relaxed text-[#78898c]">
                  Saving stores this semester’s dates. Setting it as current also makes it
                  the active period across AttendFlow.
                </p>
              </div>
            ) : (
              <p className="m-0 text-[11px] text-[#78898c]">
                Only school administrators can modify the active academic period.
              </p>
            )}
          </form>
        </AdminCard>
      </div>
      )}

      <AdminNotice className="mt-5" title="Scoped by design">
        Department administrators see only their own department. School administrators manage academic years, active teaching periods, and all departments.
      </AdminNotice>

      <AdminDialog
        description="The next academic year is prefilled from the latest year. Configure semester dates separately after creating it."
        onClose={() => setYearDialogOpen(false)}
        open={yearDialogOpen}
        title="Add an academic year"
      >
        <form className="grid gap-4" onSubmit={handleCreateYear}>
          <label className={labelClass}>
            Next academic year *
            <input
              autoFocus
              className={fieldClass}
              onChange={(event) => setNewYearLabel(event.target.value)}
              placeholder={years.length ? "Next academic year" : "e.g. 2026/2027"}
              required
              value={newYearLabel}
            />
          </label>
          <label className="flex items-center gap-2 text-[12px] font-medium text-[#0f2426]">
            <input
              checked={newYearCurrent}
              className="size-4 accent-[#0d7c6e]"
              onChange={(event) => setNewYearCurrent(event.target.checked)}
              type="checkbox"
            />
            Set as current academic year
          </label>
          {yearError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {yearError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setYearDialogOpen(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton disabled={creatingYear} type="submit">
              {creatingYear ? "Creating…" : "Create academic year"}
            </AdminButton>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}

export function CourseOfferingsView() {
  const { data: user } = useGetSessionQuery();
  const { showError, showSuccess } = useToast();
  const isDeptAdmin = user?.active_role === "department_admin";

  const { data: years = [] } = useGetAcademicYearsQuery();
  const { data: currentPeriod } = useGetCurrentAcademicPeriodQuery();
  const { data: departments = [] } = useGetDepartmentsQuery();
  const { data: lecturers = [] } = useGetLecturersQuery();

  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("All");
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>("");
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");

  const effectiveYearFilter =
    selectedYearFilter || currentPeriod?.academic_year_id || years[0]?.id || "";
  const effectiveSemesterFilter =
    selectedSemesterFilter ||
    (currentPeriod?.academic_year_id === effectiveYearFilter
      ? currentPeriod.semester
      : "Semester 1");

  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (!isDeptAdmin && selectedDeptFilter !== "All") {
      params.department_id = selectedDeptFilter;
    }
    if (effectiveYearFilter) {
      params.academic_year_id = effectiveYearFilter;
    }
    if (effectiveSemesterFilter !== "All") {
      params.semester = effectiveSemesterFilter;
    }
    if (levelFilter !== "All") params.level = levelFilter;
    if (statusFilter !== "All") params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    return Object.keys(params).length ? params : undefined;
  }, [
    effectiveSemesterFilter,
    effectiveYearFilter,
    isDeptAdmin,
    levelFilter,
    search,
    selectedDeptFilter,
    statusFilter,
  ]);

  const { data: offerings = [], isLoading } = useGetCourseOfferingsQuery(queryParams, {
    refetchOnMountOrArgChange: true,
  });
  const [createOffering, { isLoading: creating }] = useCreateCourseOfferingMutation();
  const [updateOffering, { isLoading: updating }] = useUpdateCourseOfferingMutation();
  const [deleteOffering, { isLoading: deleting }] = useDeleteCourseOfferingMutation();

  const [showCreate, setShowCreate] = useState(false);
  const [createDeptId, setCreateDeptId] = useState<string>("");
  const [createAcademicYearId, setCreateAcademicYearId] = useState("");
  const [createSemester, setCreateSemester] = useState<"Semester 1" | "Semester 2">(
    "Semester 1",
  );
  const [createCode, setCreateCode] = useState("");
  const [createTitle, setCreateTitle] = useState("");
  const [createLevel, setCreateLevel] = useState("400");
  const [createCredits, setCreateCredits] = useState("3");
  const [createLecturerAssignments, setCreateLecturerAssignments] = useState<
    { lecturer_id: string; role: AssignmentRole }[]
  >([]);
  const [createError, setCreateError] = useState("");

  const [editing, setEditing] = useState<CourseOfferingItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editLevel, setEditLevel] = useState("400");
  const [editCredits, setEditCredits] = useState("3");
  const [editStatus, setEditStatus] = useState<"active" | "archived">("active");

  const effectiveCreateYearId = createAcademicYearId || effectiveYearFilter;
  const { data: createPeriods = [] } = useGetAcademicPeriodsQuery(
    effectiveCreateYearId
      ? { academic_year_id: effectiveCreateYearId }
      : undefined,
  );
  const targetPeriod = createPeriods.find(
    (period) => period.semester === createSemester,
  );
  const createYearLabel =
    years.find((year) => year.id === effectiveCreateYearId)?.label ?? "";

  const ownDeptId = user?.admin_profile?.department_id ?? "";
  const ownDeptName = user?.admin_profile?.department ?? "Your department";

  const unassignedCount = offerings.filter((o) => o.assignments.length === 0).length;

  const modalLecturers = useMemo(() => {
    const targetDeptId = isDeptAdmin ? ownDeptId : createDeptId;
    if (!targetDeptId) return lecturers;
    const sameDept = lecturers.filter((l) => l.department_id === targetDeptId);
    return sameDept.length ? sameDept : lecturers;
  }, [createDeptId, isDeptAdmin, lecturers, ownDeptId]);

  function openCreateModal() {
    setCreateError("");
    setCreateCode("");
    setCreateTitle("");
    setCreateLevel("400");
    setCreateCredits("3");
    setCreateLecturerAssignments([]);
    setCreateAcademicYearId(effectiveYearFilter);
    if (effectiveSemesterFilter === "All") {
      setCreateSemester(
        currentPeriod?.academic_year_id === effectiveYearFilter &&
          currentPeriod.semester === "Semester 2"
          ? "Semester 2"
          : "Semester 1",
      );
    } else {
      setCreateSemester(
        effectiveSemesterFilter === "Semester 2" ? "Semester 2" : "Semester 1",
      );
    }
    setCreateDeptId(isDeptAdmin ? ownDeptId : departments[0]?.id ?? "");
    setShowCreate(true);
  }

  function toggleCreateLecturer(lecturerId: string, checked: boolean) {
    setCreateLecturerAssignments((current) => {
      if (!checked) {
        return current.filter((assignment) => assignment.lecturer_id !== lecturerId);
      }
      if (current.some((assignment) => assignment.lecturer_id === lecturerId)) {
        return current;
      }
      return [
        ...current,
        {
          lecturer_id: lecturerId,
          role: current.length === 0 ? "Lead lecturer" : "Co-lecturer",
        },
      ];
    });
  }

  function setCreateLecturerRole(lecturerId: string, role: AssignmentRole) {
    setCreateLecturerAssignments((current) =>
      current.map((assignment) =>
        assignment.lecturer_id === lecturerId ? { ...assignment, role } : assignment,
      ),
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError("");
    if (!targetPeriod) {
      setCreateError("Configure this semester in Academic Setup before adding offerings.");
      return;
    }
    try {
      await createOffering({
        department_id: isDeptAdmin ? undefined : createDeptId || undefined,
        academic_period_id: targetPeriod.id,
        code: createCode,
        title: createTitle,
        level: createLevel,
        credit_units: Number(createCredits) || 3,
        lecturer_assignments: createLecturerAssignments,
      }).unwrap();
      setShowCreate(false);
      showSuccess(
        `Course offering created for ${createYearLabel} · ${createSemester}.`,
      );
    } catch (error) {
      setCreateError(getApiErrorMessage(error, "Could not create course offering."));
    }
  }

  function openEditModal(offering: CourseOfferingItem) {
    setEditing(offering);
    setEditTitle(offering.title);
    setEditLevel(offering.level);
    setEditCredits(String(offering.credit_units));
    setEditStatus(offering.status);
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    try {
      await updateOffering({
        id: editing.id,
        title: editTitle,
        level: editLevel,
        credit_units: Number(editCredits) || 3,
        status: editStatus,
      }).unwrap();
      setEditing(null);
      showSuccess("Course offering updated.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Could not update offering."));
    }
  }

  async function handleDelete() {
    if (!editing) return;
    try {
      await deleteOffering(editing.id).unwrap();
      setEditing(null);
      showSuccess("Course offering removed.");
    } catch (error) {
      showError(getApiErrorMessage(error, "Could not delete offering."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={openCreateModal}>
            <Plus aria-hidden="true" size={14} />
            Create offering
          </AdminButton>
        }
        description={
          <span className="flex flex-wrap items-center gap-2 text-[12px] text-[#5a6d70]">
            {isDeptAdmin ? (
              <StatusBadge tone="info">{ownDeptName}</StatusBadge>
            ) : (
              <Select
                ariaLabel="Department"
                className="w-[180px]"
                onValueChange={setSelectedDeptFilter}
                options={[
                  { value: "All", label: "All departments" },
                  ...departments.map((d) => ({ value: d.id, label: `${d.code} · ${d.name}` })),
                ]}
                size="sm"
                value={selectedDeptFilter}
              />
            )}
            <Select
              ariaLabel="Academic year"
              className="w-[130px]"
              onValueChange={(value) => {
                setSelectedYearFilter(value);
                setSelectedSemesterFilter("");
              }}
              options={years.map((y) => ({
                value: y.id,
                label: y.label,
              }))}
              placeholder="Academic year"
              size="sm"
              value={effectiveYearFilter}
            />
            <Select
              ariaLabel="Semester"
              className="w-[145px]"
              onValueChange={setSelectedSemesterFilter}
              options={[
                { value: "All", label: "All semesters" },
                { value: "Semester 1", label: "Semester 1" },
                { value: "Semester 2", label: "Semester 2" },
              ]}
              size="sm"
              value={effectiveSemesterFilter}
            />
            {currentPeriod?.academic_year_id === effectiveYearFilter &&
            currentPeriod.semester === effectiveSemesterFilter ? (
              <StatusBadge tone="success">Current period</StatusBadge>
            ) : null}
          </span>
        }
        eyebrow="Academic / Offerings"
        title="Course offerings"
      />

      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard
          icon={<BookOpen size={15} />}
          label="Offerings listed"
          note={isDeptAdmin ? ownDeptName : "Filtered scope"}
          value={isLoading ? "…" : String(offerings.length)}
        />
        <AdminMetricCard
          icon={<UserCheck size={15} />}
          label="Assigned offerings"
          note="At least one lecturer assigned"
          value={isLoading ? "…" : String(offerings.length - unassignedCount)}
        />
        <AdminMetricCard
          icon={<Users size={15} />}
          label="Needs lecturer"
          note="Assign in Lecturer assignments"
          value={isLoading ? "…" : String(unassignedCount)}
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e4e8e7] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(12,36,38,0.03)]">
        <div className="flex min-w-[200px] flex-1 items-center gap-2">
          <Search aria-hidden="true" className="text-[#78898c]" size={15} />
          <input
            aria-label="Search course offerings"
            className="h-7 w-full border-0 bg-transparent p-0 text-[13px] text-[#0f2426] outline-none placeholder:text-[#8c9c9e]"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by code or title…"
            value={search}
          />
        </div>
        <div className="flex items-center gap-2.5 border-l border-[#edf1f0] pl-3 text-[12px] text-[#5a6d70]">
          <div className="flex items-center gap-1.5">
            <span>Level</span>
            <Select
              align="end"
              ariaLabel="Filter by level"
              className="w-[88px]"
              onValueChange={setLevelFilter}
              options={["All", "100", "200", "300", "400", "500"]}
              size="sm"
              value={levelFilter}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span>Status</span>
            <Select
              align="end"
              ariaLabel="Filter by status"
              className="w-[144px]"
              onValueChange={setStatusFilter}
              options={["All", "Active", "Needs lecturer", "Archived"]}
              size="sm"
              value={statusFilter}
            />
          </div>
        </div>
      </div>

      <AdminCard
        description={`Showing ${years.find((year) => year.id === effectiveYearFilter)?.label ?? "all sessions"} · ${
          effectiveSemesterFilter === "All"
            ? "all semesters"
            : effectiveSemesterFilter
        }. Each offering belongs to one semester.`}
        title="Offerings"
      >
        {isLoading ? (
          <p className="m-0 py-8 text-center text-[12px] text-[#78898c]">Loading course offerings…</p>
        ) : offerings.length === 0 ? (
          <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-6 text-center text-[13px] text-[#5a6d70]">
            No course offerings match your filters yet. Click <strong>Create offering</strong> to add one.
          </p>
        ) : (
          <AdminTable
            headers={[
              "Course",
              "Department",
              "Session / semester",
              "Level / units",
              "Lecturer",
              "Status",
              "Action",
            ]}
            rows={offerings.map((course) => {
              const assignedLecturers = course.assignments;
              const hasLecturers = assignedLecturers.length > 0;
              return [
                <span className="font-medium text-[#0f2426]" key="course">
                  <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                    {course.code}
                  </span>
                  {course.title}
                </span>,
                <span className="text-[12px] text-[#4f6366]" key="dept">
                  {course.department_code} · {course.department_name}
                </span>,
                <span className="text-[12px] text-[#4f6366]" key="period">
                  {course.academic_year_label} · {course.semester}
                </span>,
                <span className="text-[12px] text-[#5a6d70] tabular-nums" key="level">
                  {course.level} · {course.credit_units} units
                </span>,
                <div className="grid gap-1 text-[12px] text-[#0f2426]" key="lec">
                  {hasLecturers ? (
                    assignedLecturers.map((assignment) => (
                      <span key={assignment.id}>
                        {assignment.lecturer_name}
                        <span className="ml-1 text-[10px] text-[#78898c]">
                          · {assignment.role}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-[#849598]">Not assigned</span>
                  )}
                </div>,
                <StatusBadge
                  key="st"
                  tone={
                    course.status === "archived"
                      ? "neutral"
                      : hasLecturers
                        ? "success"
                        : "warning"
                  }
                >
                  {course.status === "archived"
                    ? "Archived"
                    : hasLecturers
                      ? "Active"
                      : "Needs lecturer"}
                </StatusBadge>,
                <button
                  className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
                  key="edit"
                  onClick={() => openEditModal(course)}
                  type="button"
                >
                  Manage <ArrowRight aria-hidden="true" size={12} />
                </button>,
              ];
            })}
          />
        )}
        <TableFooter count={offerings.length} label="live records" />
      </AdminCard>

      {/* Create Offering Modal */}
      <AdminDialog
        description={
          targetPeriod
            ? `Creates an offering for ${createYearLabel} · ${createSemester}.`
            : `Configure ${createSemester} for ${
                createYearLabel || "the selected academic year"
              } in Academic Setup before adding offerings.`
        }
        onClose={() => setShowCreate(false)}
        open={showCreate}
        title="Create course offering"
      >
        <form className="grid gap-4" onSubmit={handleCreate}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Academic year
              <input
                aria-label="Offering academic year"
                className={`${fieldClass} bg-[#f8faf9]`}
                readOnly
                value={createYearLabel}
              />
            </label>
            <label className={labelClass}>
              Semester
              <input
                aria-label="Offering semester"
                className={`${fieldClass} bg-[#f8faf9]`}
                readOnly
                value={createSemester}
              />
            </label>
          </div>
          {!targetPeriod ? (
            <p className="m-0 rounded-lg border border-[#f1dfb6] bg-[#fff9eb] p-3 text-[12px] text-[#755a1b]">
              This teaching period is not configured yet. Configure its dates in Academic
              Setup first.
            </p>
          ) : null}

          {isDeptAdmin ? (
            <label className={labelClass}>
              Department
              <input className={`${fieldClass} bg-[#f8faf9]`} readOnly value={ownDeptName} />
            </label>
          ) : (
            <div className={labelClass}>
              <span>Department *</span>
              <Select
                ariaLabel="Department"
                onValueChange={setCreateDeptId}
                options={departments.map((d) => ({
                  value: d.id,
                  label: `${d.code} · ${d.name}`,
                  description: d.faculty_name ?? undefined,
                }))}
                value={createDeptId}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Course code *
              <input
                autoFocus
                className={fieldClass}
                onChange={(event) => setCreateCode(event.target.value)}
                placeholder="e.g. CSC 409"
                required
                value={createCode}
              />
            </label>
            <label className={labelClass}>
              Course title *
              <input
                className={fieldClass}
                onChange={(event) => setCreateTitle(event.target.value)}
                placeholder="e.g. Distributed Systems"
                required
                value={createTitle}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={labelClass}>
              <span>Level</span>
              <Select
                ariaLabel="Level"
                onValueChange={setCreateLevel}
                options={["100", "200", "300", "400", "500"]}
                value={createLevel}
              />
            </div>
            <label className={labelClass}>
              Credit units
              <input
                className={fieldClass}
                max={12}
                min={1}
                onChange={(event) => setCreateCredits(event.target.value)}
                required
                type="number"
                value={createCredits}
              />
            </label>
          </div>

          <div className={labelClass}>
            <span>Lecturers (optional)</span>
            {modalLecturers.length === 0 ? (
              <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-3 text-[12px] text-[#78898c]">
                No lecturers found for this department.
              </p>
            ) : (
              <div className="grid max-h-56 gap-2 overflow-y-auto rounded-lg border border-[#d6dedd] p-2">
                {modalLecturers.map((lecturer) => {
                  const assignment = createLecturerAssignments.find(
                    (item) => item.lecturer_id === lecturer.id,
                  );
                  const rolesUsedByOthers = new Set(
                    createLecturerAssignments
                      .filter((item) => item.lecturer_id !== lecturer.id)
                      .map((item) => item.role),
                  );
                  return (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#f8faf9] px-2.5 py-2"
                      key={lecturer.id}
                    >
                      <label className="flex min-w-0 flex-1 items-center gap-2 text-[12px] text-[#0f2426]">
                        <input
                          checked={Boolean(assignment)}
                          className="size-4 accent-[#0d7c6e]"
                          disabled={
                            !assignment &&
                            createLecturerAssignments.length >= ASSIGNMENT_ROLES.length
                          }
                          onChange={(event) =>
                            toggleCreateLecturer(lecturer.id, event.target.checked)
                          }
                          type="checkbox"
                        />
                        <span className="truncate">
                          {lecturer.full_name}
                          <span className="ml-1 text-[10px] text-[#78898c]">
                            · {lecturer.department ?? lecturer.email}
                          </span>
                        </span>
                      </label>
                      {assignment ? (
                        <Select
                          ariaLabel={`Assignment role for ${lecturer.full_name}`}
                          className="w-40"
                          onValueChange={(value) =>
                            setCreateLecturerRole(lecturer.id, value as AssignmentRole)
                          }
                          options={ASSIGNMENT_ROLES.filter(
                            (role) => !rolesUsedByOthers.has(role),
                          )}
                          size="sm"
                          value={assignment.role}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
            <span className="text-[11px] text-[#78898c]">
              Each role can be assigned to only one lecturer per course offering.
            </span>
          </div>

          {createError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {createError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setShowCreate(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton disabled={creating || !targetPeriod} type="submit">
              {creating ? "Creating…" : "Create offering"}
            </AdminButton>
          </div>
        </form>
      </AdminDialog>

      {/* Edit Offering Modal */}
      <AdminDialog
        description={editing ? `${editing.code} · ${editing.department_name} · ${editing.academic_year_label} ${editing.semester}` : ""}
        onClose={() => setEditing(null)}
        open={editing !== null}
        title="Manage course offering"
      >
        {editing ? (
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <label className={labelClass}>
              Course title
              <input
                className={fieldClass}
                onChange={(event) => setEditTitle(event.target.value)}
                required
                value={editTitle}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className={labelClass}>
                <span>Level</span>
                <Select
                  ariaLabel="Level"
                  onValueChange={setEditLevel}
                  options={["100", "200", "300", "400", "500"]}
                  value={editLevel}
                />
              </div>
              <label className={labelClass}>
                Credit units
                <input
                  className={fieldClass}
                  max={12}
                  min={1}
                  onChange={(event) => setEditCredits(event.target.value)}
                  required
                  type="number"
                  value={editCredits}
                />
              </label>
              <div className={labelClass}>
                <span>Status</span>
                <Select
                  ariaLabel="Status"
                  onValueChange={(value) => setEditStatus(value as "active" | "archived")}
                  options={[
                    { value: "active", label: "Active" },
                    { value: "archived", label: "Archived" },
                  ]}
                  value={editStatus}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f0] pt-4">
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#f2d0d4] bg-[#fdf0f2] px-3 text-[12px] font-medium text-[#b42334] transition hover:bg-[#fae2e5] disabled:opacity-60"
                disabled={deleting}
                onClick={handleDelete}
                type="button"
              >
                <Trash2 aria-hidden="true" size={13} />
                {deleting ? "Removing…" : "Delete"}
              </button>
              <div className="flex gap-2">
                <Link
                  className="inline-flex h-9 items-center rounded-lg border border-[#d6dedd] bg-white px-3 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
                  href={`/admin/assignments?offering=${editing.id}`}
                  onClick={() => setEditing(null)}
                >
                  Assignments
                </Link>
                <AdminButton disabled={updating} type="submit">
                  {updating ? "Saving…" : "Save changes"}
                </AdminButton>
              </div>
            </div>
          </form>
        ) : null}
      </AdminDialog>
    </div>
  );
}

function TableFooter({ count, label = "Demo dataset" }: { count: number; label?: string }) {
  return (
    <div className="mt-3 text-[11px] text-[#78898c]">
      Showing {count} {label}
    </div>
  );
}
