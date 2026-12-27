"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Plus, Search, UserCheck, Users } from "lucide-react";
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
import {
  adminAssignments,
  adminDepartments,
  adminFaculties,
  adminOfferings,
  adminUsers,
} from "../data/demo-data";

const fieldClass =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

export function AcademicSetupView() {
  const [faculty, setFaculty] = useState("Science");
  const [department, setDepartment] = useState(adminDepartments[0]);
  const [facultyNames, setFacultyNames] = useState(adminFaculties);
  const [departmentsByFaculty, setDepartmentsByFaculty] = useState<Record<string, string[]>>({
    Science: adminDepartments,
    Engineering: ["Civil Engineering", "Electrical Engineering", "Mechanical Engineering"],
    "Social Sciences": ["Economics", "Political Science", "Sociology"],
    "Management Sciences": ["Accounting", "Business Administration", "Marketing"],
    Arts: ["English", "History", "Linguistics"],
    Education: ["Educational Management", "Guidance and Counselling"],
  });
  const [academicYears, setAcademicYears] = useState(["2026 / 2027", "2027 / 2028", "2025 / 2026"]);
  const [academicYear, setAcademicYear] = useState("2026 / 2027");
  const [dialogType, setDialogType] = useState<"year" | "faculty" | "department" | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [itemName, setItemName] = useState("");
  const [message, setMessage] = useState("");
  const departments = departmentsByFaculty[faculty] ?? [];

  function openDialog(type: "year" | "faculty" | "department") {
    setDialogError("");
    setItemName("");
    setDialogType(type);
  }

  function addAcademicItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = itemName.trim();
    if (!name || !dialogType) return;

    if (dialogType === "faculty") {
      if (facultyNames.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
        setDialogError("A faculty with this name already exists.");
        return;
      }
      setFacultyNames((current) => [...current, name]);
      setDepartmentsByFaculty((current) => ({ ...current, [name]: [] }));
      setFaculty(name);
      setDepartment("");
      setMessage(`${name} was added to this local preview.`);
    } else if (dialogType === "department") {
      const existing = departmentsByFaculty[faculty] ?? [];
      if (existing.some((item) => item.toLowerCase() === name.toLowerCase())) {
        setDialogError("A department with this name already exists in this faculty.");
        return;
      }
      setDepartmentsByFaculty((current) => ({ ...current, [faculty]: [...existing, name] }));
      setDepartment(name);
      setMessage(`${name} was added to ${faculty} in this local preview.`);
    } else {
      if (academicYears.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
        setDialogError("This academic year already exists.");
        return;
      }
      setAcademicYears((current) => [name, ...current]);
      setAcademicYear(name);
      setMessage(`${name} was added to this local preview.`);
    }
    setDialogType(null);
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={() => openDialog("year")}>
            <Plus aria-hidden="true" size={14} />
            Add academic year
          </AdminButton>
        }
        description="Manage faculties, departments, and the active semester driving registration and access."
        eyebrow="Institution setup"
        title="Academic structure"
      />
      {message ? (
        <p
          aria-live="polite"
          className="mb-5 rounded-xl border border-[#cde8df] bg-[#ecf8f3] px-4 py-2.5 text-[12px] font-medium text-[#0e6f56]"
          role="status"
        >
          {message} These changes are not saved to the server.
        </p>
      ) : null}

      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard label="Faculties" note="Active academic divisions" value={String(facultyNames.length)} />
        <AdminMetricCard
          label="Departments"
          note={`In ${faculty}`}
          value={String(departments.length)}
        />
        <AdminMetricCard label="Active period" note="Registration open" value={academicYear.replace(/\s+/g, "")} />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_1.08fr_1.18fr]">
        <AdminCard
          action={
            <button
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e4e8e7] bg-white px-2 text-[11px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
              onClick={() => openDialog("faculty")}
              type="button"
            >
              <Plus aria-hidden="true" size={12} />
              Add
            </button>
          }
          description="Select a faculty to manage departments"
          title="Faculties"
        >
          <div className="grid gap-1">
            {facultyNames.map((name) => {
              const selected = faculty === name;
              return (
                <button
                  className={`flex h-9 items-center justify-between rounded-lg px-3 text-left text-[13px] transition ${
                    selected
                      ? "bg-[#ebf6f3] font-medium text-[#096559]"
                      : "text-[#3a5054] hover:bg-[#f8faf9] hover:text-[#0f2426]"
                  }`}
                  key={name}
                  onClick={() => {
                    const available = departmentsByFaculty[name] ?? [];
                    setFaculty(name);
                    setDepartment(available[0] ?? "");
                  }}
                  type="button"
                >
                  <span className="truncate">{name}</span>
                  <span className="flex items-center gap-1.5 text-[11px] tabular-nums">
                    <span className={selected ? "text-[#0d7c6e]" : "text-[#78898c]"}>
                      {(departmentsByFaculty[name] ?? []).length}
                    </span>
                    {selected ? <ArrowRight aria-hidden="true" size={13} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </AdminCard>

        <AdminCard
          action={
            <button
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e4e8e7] bg-white px-2 text-[11px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
              onClick={() => openDialog("department")}
              type="button"
            >
              <Plus aria-hidden="true" size={12} />
              Add
            </button>
          }
          description={`${departments.length} departments in ${faculty}`}
          title={`${faculty} departments`}
        >
          <div className="grid gap-1">
            {departments.length ? (
              departments.map((name) => (
                <button
                  className={`flex h-9 items-center justify-between rounded-lg px-3 text-left text-[13px] transition ${
                    department === name
                      ? "bg-[#f2f5f4] font-medium text-[#0f2426]"
                      : "text-[#5a6d70] hover:bg-[#f8faf9] hover:text-[#0f2426]"
                  }`}
                  key={name}
                  onClick={() => setDepartment(name)}
                  type="button"
                >
                  <span>{name}</span>
                  {department === name ? (
                    <span className="size-1.5 rounded-full bg-[#0d7c6e]" />
                  ) : null}
                </button>
              ))
            ) : (
              <p className="m-0 rounded-lg border border-dashed border-[#e4e8e7] p-4 text-center text-[12px] text-[#78898c]">
                No departments added yet.
              </p>
            )}
          </div>
        </AdminCard>

        <AdminCard description="Active term inherited by course offerings" title="Current academic period">
          <form
            className="grid gap-3.5"
            onSubmit={(event) => {
              event.preventDefault();
              setMessage("Demo preview: the academic period was not saved.");
            }}
          >
            <div className={labelClass}>
              <span>Academic year</span>
              <Select
                ariaLabel="Academic year"
                onValueChange={setAcademicYear}
                options={academicYears}
                value={academicYear}
              />
            </div>
            <div className={labelClass}>
              <span>Active semester</span>
              <Select
                ariaLabel="Active semester"
                defaultValue="Semester 1"
                options={["Semester 1", "Semester 2"]}
              />
            </div>
            <label className={labelClass}>
              Teaching period
              <input className={fieldClass} defaultValue="12 Oct 2026 – 29 Jan 2027" />
            </label>
            <div className="rounded-xl border border-[#cde8df] bg-[#ecf8f3] p-3.5">
              <div className="flex items-center justify-between">
                <p className="m-0 flex items-center gap-1.5 text-[12px] font-semibold text-[#0e6f56]">
                  <span className="size-1.5 rounded-full bg-[#16a37a]" />
                  Registration is open
                </p>
              </div>
              <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#2c524b]">
                Course offerings and lecturer access inherit this period.
              </p>
            </div>
            <AdminButton className="w-full" type="submit">
              Save academic period
            </AdminButton>
          </form>
        </AdminCard>
      </div>

      <AdminNotice className="mt-5" title="Scoped by design">
        Department administrators can manage only their department. Institution administrators manage the full academic structure.
      </AdminNotice>

      <AdminDialog
        description="Add a structured item to this local preview. It will not be written to the institution database."
        onClose={() => setDialogType(null)}
        open={dialogType !== null}
        title={
          dialogType === "faculty"
            ? "Add a faculty"
            : dialogType === "department"
              ? `Add a department to ${faculty}`
              : "Add an academic year"
        }
      >
        <form className="grid gap-4" onSubmit={addAcademicItem}>
          {dialogType === "department" ? (
            <label className={labelClass}>
              Faculty
              <input className={fieldClass} readOnly value={faculty} />
            </label>
          ) : null}
          <label className={labelClass}>
            {dialogType === "faculty"
              ? "Faculty name"
              : dialogType === "department"
                ? "Department name"
                : "Academic year"}
            <input
              autoFocus
              className={fieldClass}
              name="name"
              onChange={(event) => setItemName(event.target.value)}
              placeholder={
                dialogType === "year"
                  ? "2028 / 2029"
                  : dialogType === "faculty"
                    ? "e.g. Health Sciences"
                    : "e.g. Nursing Science"
              }
              required
              value={itemName}
            />
          </label>
          {dialogType === "year" ? (
            <p className="-mt-2 mb-0 text-[11px] text-[#78898c]">
              Use the academic year format YYYY / YYYY.
            </p>
          ) : null}
          {dialogError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {dialogError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setDialogType(null)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton type="submit">
              Add {dialogType === "year" ? "academic year" : dialogType}
            </AdminButton>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}

export function CourseOfferingsView() {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("All");
  const [status, setStatus] = useState("All");
  const [offerings, setOfferings] = useState(adminOfferings);
  const [showCreate, setShowCreate] = useState(false);
  const [creationError, setCreationError] = useState("");

  const filtered = offerings.filter(
    (course) =>
      `${course.code} ${course.title}`.toLowerCase().includes(search.toLowerCase()) &&
      (level === "All" || course.level.startsWith(level)) &&
      (status === "All" || course.status === status),
  );

  function createOffering(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const code = String(values.get("code") ?? "").trim().toUpperCase();
    const title = String(values.get("title") ?? "").trim();
    const courseLevel = String(values.get("level") ?? "");
    const credits = String(values.get("credits") ?? "");
    const lecturer = String(values.get("lecturer") ?? "Not assigned");
    if (offerings.some((course) => course.code.toLowerCase() === code.toLowerCase())) {
      setCreationError("An offering with this course code already exists.");
      return;
    }
    setOfferings((current) => [
      {
        code,
        title,
        level: `${courseLevel} level · ${credits} units`,
        lecturer,
        registered: 0,
        status: lecturer === "Not assigned" ? "Needs lecturer" : "Active",
      },
      ...current,
    ]);
    setCreationError("");
    setShowCreate(false);
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton
            onClick={() => {
              setCreationError("");
              setShowCreate(true);
            }}
          >
            <Plus aria-hidden="true" size={14} />
            Create offering
          </AdminButton>
        }
        description={
          <span className="flex flex-wrap items-center gap-2 text-[12px] text-[#5a6d70]">
            <Select
              ariaLabel="Department"
              className="w-[164px]"
              defaultValue="Computer Science"
              options={["Computer Science", "Mathematics"]}
              size="sm"
            />
            <Select
              ariaLabel="Academic year"
              className="w-[104px]"
              defaultValue="2026/27"
              options={["2026/27", "2025/26"]}
              size="sm"
            />
            <Select
              ariaLabel="Semester"
              className="w-[116px]"
              defaultValue="Semester 1"
              options={["Semester 1", "Semester 2"]}
              size="sm"
            />
          </span>
        }
        eyebrow="Academic / Offerings"
        title="Course offerings"
      />

      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard
          icon={<BookOpen size={15} />}
          label="Active offerings"
          note="Computer Science department"
          value={String(30 + Math.max(0, offerings.length - adminOfferings.length))}
        />
        <AdminMetricCard
          icon={<Users size={15} />}
          label="Registered students"
          note="Unique students in department"
          value="480"
        />
        <AdminMetricCard
          icon={<UserCheck size={15} />}
          label="Unassigned offerings"
          note="Lecturer assignment needed"
          value={String(
            2 +
              offerings.filter((course) => course.status === "Needs lecturer").length -
              adminOfferings.filter((course) => course.status === "Needs lecturer").length,
          )}
        />
      </div>

      {/* Filter Toolbar */}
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
              className="w-[84px]"
              onValueChange={setLevel}
              options={["All", "400", "300"]}
              size="sm"
              value={level}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span>Status</span>
            <Select
              align="end"
              ariaLabel="Filter by status"
              className="w-[140px]"
              onValueChange={setStatus}
              options={["All", "Active", "Needs lecturer"]}
              size="sm"
              value={status}
            />
          </div>
        </div>
      </div>

      <AdminCard
        description="Each offering belongs to one academic year and semester."
        title="Offerings"
      >
        <AdminTable
          headers={["Course", "Level / credits", "Lecturer", "Registered", "Status", "Action"]}
          rows={filtered.map((course) => [
            <span className="font-medium text-[#0f2426]" key="course">
              <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                {course.code}
              </span>
              {course.title}
            </span>,
            <span className="text-[12px] text-[#5a6d70]" key="level">{course.level}</span>,
            <span className="text-[12px] text-[#0f2426]" key="lec">{course.lecturer}</span>,
            <span className="font-medium tabular-nums" key="reg">{course.registered}</span>,
            <StatusBadge key="st" tone={course.status === "Active" ? "success" : "warning"}>
              {course.status}
            </StatusBadge>,
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/admin/assignments"
              key={course.code}
            >
              {course.status === "Active" ? "Manage" : "Assign"}
              <ArrowRight aria-hidden="true" size={12} />
            </Link>,
          ])}
        />
        <TableFooter count={filtered.length} />
      </AdminCard>

      <AdminDialog
        description="Create an offering for the selected academic period. This preview is local and does not change registrations."
        onClose={() => setShowCreate(false)}
        open={showCreate}
        title="Create course offering"
      >
        <form className="grid gap-4" key={showCreate ? "open" : "closed"} onSubmit={createOffering}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Course code
              <input autoFocus className={fieldClass} name="code" placeholder="e.g. CSC 409" required />
            </label>
            <label className={labelClass}>
              Course title
              <input className={fieldClass} name="title" placeholder="e.g. Distributed Systems" required />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={labelClass}>
              <span>Level</span>
              <Select
                ariaLabel="Level"
                defaultValue="400"
                name="level"
                options={["100", "200", "300", "400", "500"]}
              />
            </div>
            <label className={labelClass}>
              Credit units
              <input className={fieldClass} defaultValue="3" max="12" min="1" name="credits" required type="number" />
            </label>
          </div>
          <div className={labelClass}>
            <span>Lecturer</span>
            <Select
              ariaLabel="Lecturer"
              defaultValue="Not assigned"
              name="lecturer"
              options={["Not assigned", "Dr. Chidi Okafor", "Dr. Ngozi Nnamdi"]}
            />
          </div>
          {creationError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {creationError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setShowCreate(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton type="submit">Create offering</AdminButton>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}

export function LecturerAssignmentsView() {
  const [saved, setSaved] = useState(false);
  const [assignments, setAssignments] = useState(adminAssignments);
  const [showHistory, setShowHistory] = useState(false);
  const [managedAssignment, setManagedAssignment] = useState<(typeof adminAssignments)[number] | null>(null);

  function createAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setAssignments((current) => [
      {
        lecturer: String(values.get("lecturer") ?? "").trim(),
        course: String(values.get("course") ?? ""),
        scope: String(values.get("role") ?? ""),
      },
      ...current,
    ]);
    setSaved(true);
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={() => setShowHistory(true)} variant="secondary">
            View history
          </AdminButton>
        }
        description="Assignments define lecturer access to rosters, reports, and review queues."
        eyebrow="Access / Teaching"
        title="Lecturer assignments"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.9fr)]">
        <AdminCard title="Current lecturer assignments">
          <AdminTable
            headers={["Lecturer", "Course", "Scope", "Action"]}
            rows={assignments.map((item, index) => [
              <span className="font-medium text-[#0f2426]" key="lec">{item.lecturer}</span>,
              <span className="rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]" key="course">
                {item.course}
              </span>,
              <StatusBadge dot={false} key="scope" tone="neutral">{item.scope}</StatusBadge>,
              <button
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
                key={`${item.course}-${index}`}
                onClick={() => setManagedAssignment(item)}
                type="button"
              >
                Manage <ArrowRight aria-hidden="true" size={12} />
              </button>,
            ])}
          />
          <TableFooter count={assignments.length} />
        </AdminCard>

        <AdminCard description="Grant course access for the current semester" title="Assign a lecturer">
          <form className="grid gap-3.5" onSubmit={createAssignment}>
            <div className={labelClass}>
              <span>Course offering *</span>
              <Select
                ariaLabel="Course offering"
                defaultValue="CSC 407 · 2026/27 S1"
                name="course"
                options={[
                  "CSC 407 · 2026/27 S1",
                  "CSC 401 · 2026/27 S1",
                  "CSC 403 · 2026/27 S1",
                ]}
              />
            </div>
            <label className={labelClass}>
              Lecturer *
              <input className={fieldClass} name="lecturer" placeholder="Search lecturer by name…" required />
            </label>
            <div className={labelClass}>
              <span>Assignment role</span>
              <Select
                ariaLabel="Assignment role"
                defaultValue="Lead lecturer"
                name="role"
                options={["Lead lecturer", "Co-lecturer", "Teaching assistant"]}
              />
            </div>
            <label className={labelClass}>
              Reason *
              <input className={fieldClass} defaultValue="Semester teaching allocation" />
            </label>
            {saved ? (
              <AdminNotice title="Local preview updated">
                The assignment appears in this table only; no server change was made.
              </AdminNotice>
            ) : null}
            <AdminButton className="w-full" type="submit">
              Create assignment
            </AdminButton>
            <p className="m-0 text-[11px] leading-relaxed text-[#78898c]">
              Access is checked for every request. Removing an assignment revokes future course access without deleting the audit trail.
            </p>
          </form>
        </AdminCard>
      </div>

      <AdminDialog
        description="Review recent access changes for course rosters. These example events are local preview data."
        onClose={() => setShowHistory(false)}
        open={showHistory}
        title="Lecturer assignment history"
      >
        <div className="grid gap-2.5">
          {assignments.slice(0, 5).map((item, index) => (
            <div
              className="flex items-start justify-between gap-4 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] px-4 py-3"
              key={`${item.course}-${index}`}
            >
              <div>
                <p className="m-0 text-[13px] font-semibold text-[#0f2426]">
                  {item.course} · {item.scope}
                </p>
                <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                  {item.lecturer} · {index === 0 && saved ? "Just now" : "7 Dec 2026"}
                </p>
              </div>
              <StatusBadge tone="success">Assigned</StatusBadge>
            </div>
          ))}
          <p className="m-0 pt-1 text-[11px] text-[#78898c]">
            Demo history only. Production changes are recorded by the server audit trail.
          </p>
        </div>
      </AdminDialog>

      <AdminDialog
        description="Assignment access applies only to the selected course and role."
        onClose={() => setManagedAssignment(null)}
        open={managedAssignment !== null}
        title="Manage course assignment"
      >
        {managedAssignment ? (
          <div className="grid gap-4">
            <div className="grid gap-3 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-4">
              <DetailField label="Lecturer" value={managedAssignment.lecturer} />
              <DetailField label="Course offering" value={managedAssignment.course} />
              <DetailField label="Assignment role" value={managedAssignment.scope} />
            </div>
            <AdminNotice title="Local preview" tone="amber">
              Revoking this entry only removes it from the preview table. It does not change lecturer access on the server.
            </AdminNotice>
            <div className="flex justify-end gap-2">
              <AdminButton onClick={() => setManagedAssignment(null)} variant="secondary">
                Keep assignment
              </AdminButton>
              <AdminButton
                onClick={() => {
                  setAssignments((current) => current.filter((item) => item !== managedAssignment));
                  setManagedAssignment(null);
                }}
                variant="secondary"
              >
                Remove from preview
              </AdminButton>
            </div>
          </div>
        ) : null}
      </AdminDialog>
    </div>
  );
}

export function UsersRolesView() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("All");
  const [department, setDepartment] = useState("All departments");
  const [directory, setDirectory] = useState(adminUsers);
  const [selected, setSelected] = useState(adminUsers[2]);
  const [saved, setSaved] = useState(false);
  const [draftRole, setDraftRole] = useState(selected.role);
  const [draftScope, setDraftScope] = useState(selected.scope);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteError, setInviteError] = useState("");

  const users = useMemo(
    () =>
      directory
        .filter(
          (user) =>
            `${user.user} ${user.identifier}`.toLowerCase().includes(search.toLowerCase()) &&
            (role === "All" || user.role === role),
        )
        .filter(
          (user) =>
            department === "All departments" ||
            user.scope.toLowerCase().includes(department.toLowerCase()),
        ),
    [department, directory, role, search],
  );

  function inviteUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const newUser = {
      user: name,
      identifier: email,
      role: String(values.get("role") ?? "Student"),
      scope: String(values.get("scope") ?? "").trim(),
    };
    if (directory.some((user) => user.identifier.toLowerCase() === email.toLowerCase())) {
      setInviteError("An account with this email already exists in the directory.");
      return;
    }
    setDirectory((current) => [newUser, ...current]);
    setSelected(newUser);
    setDraftRole(newUser.role);
    setDraftScope(newUser.scope);
    setSaved(false);
    setShowInvite(false);
  }

  function saveUserScope(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updated = { ...selected, role: draftRole, scope: draftScope };
    setDirectory((current) =>
      current.map((user) => (user.identifier === selected.identifier ? updated : user)),
    );
    setSelected(updated);
    setSaved(true);
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton
            onClick={() => {
              setInviteError("");
              setShowInvite(true);
            }}
          >
            <Plus aria-hidden="true" size={14} />
            Invite user
          </AdminButton>
        }
        description="Search accounts, review access scope, and manage role permissions."
        eyebrow="Administration / Access"
        title="Users and roles"
      />

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e4e8e7] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(12,36,38,0.03)]">
        <div className="flex min-w-[200px] flex-1 items-center gap-2">
          <Search aria-hidden="true" className="text-[#78898c]" size={15} />
          <input
            aria-label="Search users"
            className="h-7 w-full border-0 bg-transparent text-[13px] text-[#0f2426] outline-none placeholder:text-[#8c9c9e]"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, or matric number…"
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
              onValueChange={setRole}
              options={[
                "All",
                "Student",
                "Lecturer",
                "Department admin",
                "School admin",
                "IT admin",
              ]}
              size="sm"
              value={role}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span>Department</span>
            <Select
              align="end"
              ariaLabel="Filter by department"
              className="w-[156px]"
              onValueChange={setDepartment}
              options={[
                "All departments",
                "Computer Science",
                "Entire institution",
                "Privacy & system operations",
              ]}
              size="sm"
              value={department}
            />
          </div>
        </div>
      </div>

      <AdminCard className="mb-5" title="User directory">
        <AdminTable
          headers={["User", "Identifier", "Account role", "Scope", "Action"]}
          rows={users.map((user) => [
            <span className="font-medium text-[#0f2426]" key="u">{user.user}</span>,
            <span className="font-mono text-[12px] text-[#5a6d70]" key="id">{user.identifier}</span>,
            <StatusBadge
              dot={false}
              key="role"
              tone={
                user.role === "School admin"
                  ? "info"
                  : user.role === "IT admin"
                    ? "danger"
                    : user.role === "Department admin"
                      ? "warning"
                      : user.role === "Lecturer"
                        ? "success"
                        : "neutral"
              }
            >
              {user.role}
            </StatusBadge>,
            <span className="text-[12px] text-[#4f6366]" key="scope">{user.scope}</span>,
            <button
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
              key={user.identifier}
              onClick={() => {
                setSelected(user);
                setDraftRole(user.role);
                setDraftScope(user.scope);
                setSaved(false);
              }}
              type="button"
            >
              Manage <ArrowRight aria-hidden="true" size={12} />
            </button>,
          ])}
        />
        <TableFooter count={users.length} />
      </AdminCard>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.9fr)]">
        <AdminNotice title="Least privilege, explicit scope">
          The institution provisions one account role per user. Department scope and lecturer assignments limit which records that account can view or change.
        </AdminNotice>
        <AdminCard title="Manage account scope">
          <form className="grid gap-3.5" onSubmit={saveUserScope}>
            <label className={labelClass}>
              Selected user
              <input className={`${fieldClass} bg-[#f8faf9]`} readOnly value={selected.user} />
            </label>
            <div className={labelClass}>
              <span>Account role</span>
              <Select
                ariaLabel="Account role"
                onValueChange={setDraftRole}
                options={[
                  { value: "Student", label: "Student", description: "Attend classes and view own history" },
                  { value: "Lecturer", label: "Lecturer", description: "Manage assigned courses and reviews" },
                  { value: "Department admin", label: "Department admin", description: "Manage only their department" },
                  { value: "School admin", label: "School admin", description: "Full dashboard & institution access" },
                  { value: "IT admin", label: "IT admin", description: "System health, privacy & models" },
                ]}
                value={draftRole}
              />
            </div>
            <label className={labelClass}>
              Access scope
              <input
                className={fieldClass}
                onChange={(event) => setDraftScope(event.target.value)}
                required
                value={draftScope}
              />
            </label>
            <label className={labelClass}>
              Reason *
              <input className={fieldClass} defaultValue="Department administration" required />
            </label>
            {saved ? (
              <p aria-live="polite" className="m-0 text-[12px] font-medium text-[#8c590c]" role="status">
                Local preview updated — no account permissions were changed on the server.
              </p>
            ) : null}
            <AdminButton className="w-full" type="submit">
              Save account scope
            </AdminButton>
          </form>
        </AdminCard>
      </div>

      <AdminDialog
        description="Invite a person to this local directory preview. This does not create an account or send an email."
        onClose={() => setShowInvite(false)}
        open={showInvite}
        title="Invite a user"
      >
        <form className="grid gap-4" key={showInvite ? "open" : "closed"} onSubmit={inviteUser}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Full name
              <input autoFocus className={fieldClass} name="name" placeholder="e.g. Amaka Okoye" required />
            </label>
            <label className={labelClass}>
              School email
              <input className={fieldClass} name="email" placeholder="name@university.edu.ng" required type="email" />
            </label>
          </div>
          <div className={labelClass}>
            <span>Account role</span>
            <Select
              ariaLabel="Account role"
              defaultValue="Student"
              name="role"
              options={[
                { value: "Student", label: "Student", description: "Attend classes and view own history" },
                { value: "Lecturer", label: "Lecturer", description: "Manage assigned courses and reviews" },
                { value: "Department admin", label: "Department admin", description: "Manage only their department" },
                { value: "School admin", label: "School admin", description: "Full dashboard & institution access" },
                { value: "IT admin", label: "IT admin", description: "System health, privacy & models" },
              ]}
            />
          </div>
          <label className={labelClass}>
            Initial access scope
            <input className={fieldClass} name="scope" placeholder="e.g. Registered offerings" required />
          </label>
          {inviteError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {inviteError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setShowInvite(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton type="submit">Add to preview</AdminButton>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}

function TableFooter({ count }: { count: number }) {
  return <div className="mt-3 text-[11px] text-[#78898c]">Showing {count} records · Demo dataset</div>;
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="m-0 text-[11px] font-medium text-[#78898c]">{label}</p>
      <p className="mb-0 mt-0.5 text-[13px] font-medium text-[#0f2426]">{value}</p>
    </div>
  );
}
