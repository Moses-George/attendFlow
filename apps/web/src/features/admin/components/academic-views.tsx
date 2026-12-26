"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { AdminButton, AdminCard, AdminDialog, AdminMetricCard, AdminNotice, AdminPageHeader, AdminTable } from "./admin-ui";
import { adminAssignments, adminDepartments, adminFaculties, adminOfferings, adminUsers } from "../data/demo-data";

const fieldClass = "min-h-[42px] w-full rounded-lg border border-[#d4e2e3] bg-white px-3 text-xs text-[#36585e] outline-none focus:border-[#008577] focus:ring-2 focus:ring-[#008577]/10";
const labelClass = "grid gap-1.5 text-[11px] font-semibold text-[#173b3f]";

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
      <AdminPageHeader eyebrow="Institution setup" title="A well-structured academic year" description="Manage the academic structure that drives registration and access." action={<AdminButton className="sm:min-w-[284px]" onClick={() => openDialog("year")}><span aria-hidden="true">＋</span>Add academic year</AdminButton>} />
      {message ? <p aria-live="polite" className="mb-5 rounded-xl border border-[#d6e9e2] bg-[#edf7f3] px-4 py-3 text-xs font-medium text-[#176c5f]" role="status">{message} These changes are not saved to the server.</p> : null}
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.08fr_1.18fr]">
        <AdminCard title="Faculties">
          <div className="grid gap-2">
            {facultyNames.map((name) => (
              <button className={`flex min-h-[45px] items-center justify-between rounded-xl border px-4 text-left text-xs transition ${faculty === name ? "border-[#d5e8e5] bg-[#e3f3ef] font-semibold text-[#007f73]" : "border-[#d7e3e4] bg-white text-[#27494f] hover:bg-[#f6faf9]"}`} key={name} onClick={() => { const available = departmentsByFaculty[name] ?? []; setFaculty(name); setDepartment(available[0] ?? ""); }} type="button">
                {name}{faculty === name ? <ArrowRight aria-hidden="true" size={14} /> : null}
              </button>
            ))}
            <AdminButton variant="secondary" onClick={() => openDialog("faculty")}>+ Add faculty</AdminButton>
          </div>
        </AdminCard>
        <AdminCard title={`${faculty} / Departments`}>
          <div className="grid gap-1.5">
            {departments.map((name) => (
              <button className={`flex min-h-[36px] items-center justify-between px-1 text-left text-xs ${department === name ? "font-semibold text-[#008577]" : "text-[#607b80] hover:text-[#007f73]"}`} key={name} onClick={() => setDepartment(name)} type="button">
                {name}{department === name ? <ArrowRight aria-hidden="true" size={14} /> : null}
              </button>
            ))}
            <AdminButton className="mt-2" variant="secondary" onClick={() => openDialog("department")}>+ Add department</AdminButton>
          </div>
        </AdminCard>
        <AdminCard title="Current academic period">
          <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); setMessage("Demo preview: the academic period was not saved."); }}>
            <label className={labelClass}>Academic year<select className={fieldClass} onChange={(event) => setAcademicYear(event.target.value)} value={academicYear}>{academicYears.map((year) => <option key={year}>{year}</option>)}</select></label>
            <label className={labelClass}>Active semester<select className={fieldClass} defaultValue="Semester 1"><option>Semester 1</option><option>Semester 2</option></select></label>
            <label className={labelClass}>Teaching period<input className={fieldClass} defaultValue="12 Oct 2026 – 29 Jan 2027" /></label>
            <div className="rounded-2xl border border-[#d7eae5] bg-[#e3f3ef] p-4">
              <p className="m-0 flex items-center gap-2 text-xs font-semibold text-[#008577]"><span className="size-2 rounded-full bg-[#008577]" />Registration is open</p>
              <p className="mb-0 mt-1 text-xs leading-relaxed text-[#23464b]">Course offerings and lecturer access inherit this period.</p>
            </div>
            {message ? <p aria-live="polite" className="m-0 text-xs text-[#845812]">{message}</p> : null}
            <AdminButton className="w-full" type="submit">Save academic period</AdminButton>
          </form>
        </AdminCard>
      </div>
      <AdminNotice className="mt-6" title="Scoped by design">
        Department administrators can manage only their department. Institution administrators manage the full academic structure.
      </AdminNotice>
      <AdminDialog
        description="Add a structured item to this local preview. It will not be written to the institution database."
        onClose={() => setDialogType(null)}
        open={dialogType !== null}
        title={dialogType === "faculty" ? "Add a faculty" : dialogType === "department" ? `Add a department to ${faculty}` : "Add an academic year"}
      >
        <form className="grid gap-5" onSubmit={addAcademicItem}>
          {dialogType === "department" ? <label className={labelClass}>Faculty<input className={fieldClass} readOnly value={faculty} /></label> : null}
          <label className={labelClass}>
            {dialogType === "faculty" ? "Faculty name" : dialogType === "department" ? "Department name" : "Academic year"}
            <input autoFocus className={fieldClass} name="name" onChange={(event) => setItemName(event.target.value)} placeholder={dialogType === "year" ? "2028 / 2029" : dialogType === "faculty" ? "e.g. Health Sciences" : "e.g. Nursing Science"} required value={itemName} />
          </label>
          {dialogType === "year" ? <p className="-mt-3 mb-0 text-[11px] text-[#718186]">Use the academic year format YYYY / YYYY.</p> : null}
          {dialogError ? <p className="m-0 text-xs font-medium text-[#a43c3c]" role="alert">{dialogError}</p> : null}
          <div className="flex justify-end gap-2 border-t border-[#e9efed] pt-4">
            <AdminButton onClick={() => setDialogType(null)} variant="secondary">Cancel</AdminButton>
            <AdminButton type="submit">Add {dialogType === "year" ? "academic year" : dialogType}</AdminButton>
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
  const filtered = offerings.filter((course) =>
    `${course.code} ${course.title}`.toLowerCase().includes(search.toLowerCase())
    && (level === "All" || course.level.startsWith(level))
    && (status === "All" || course.status === status),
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
    setOfferings((current) => [{
      code,
      title,
      level: `${courseLevel} level · ${credits} units`,
      lecturer,
      registered: 0,
      status: lecturer === "Not assigned" ? "Needs lecturer" : "Active",
    }, ...current]);
    setCreationError("");
    setShowCreate(false);
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Academic / Offerings" title="Courses, ready for the semester" description={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <select aria-label="Department" className="border-0 bg-transparent p-0 text-xs text-[#607b80] outline-none"><option>Computer Science</option><option>Mathematics</option></select>
          <select aria-label="Academic year" className="border-0 bg-transparent p-0 text-xs text-[#607b80] outline-none"><option>2026/27</option><option>2025/26</option></select>
          <select aria-label="Semester" className="border-0 bg-transparent p-0 text-xs text-[#607b80] outline-none"><option>Semester 1</option><option>Semester 2</option></select>
        </span>
      } action={<AdminButton className="sm:min-w-[284px]" onClick={() => { setCreationError(""); setShowCreate(true); }}>+ Create offering</AdminButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminMetricCard label="Active offerings" value={String(30 + Math.max(0, offerings.length - adminOfferings.length))} note="Computer Science department" />
        <AdminMetricCard label="Registered students" value="480" note="Unique students in department" />
        <AdminMetricCard label="Unassigned offerings" value={String(2 + offerings.filter((course) => course.status === "Needs lecturer").length - adminOfferings.filter((course) => course.status === "Needs lecturer").length)} note="Lecturer assignment needed" />
      </div>
      <AdminCard title="Course offerings" className="mb-6">
        <AdminTable headers={["Course", "Level / credits", "Lecturer", "Registered", "Status"]} rows={filtered.map((course) => [
          `${course.code} · ${course.title}`,
          course.level,
          course.lecturer,
          course.registered,
          <Link className="font-medium text-[#008577] hover:underline" href="/admin/assignments" key={course.code}>{course.status === "Active" ? "Active · Manage" : "Needs lecturer"} <ArrowRight aria-hidden="true" className="inline" size={12} /></Link>,
        ])} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#698187]">
          <span>Showing {filtered.length} records · Demo dataset</span>
        </div>
      </AdminCard>
      <AdminCard>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#607b80]">
          <input aria-label="Search course offerings" className="min-h-8 min-w-48 flex-1 border-0 bg-transparent p-0 text-xs outline-none placeholder:text-[#607b80]" onChange={(event) => setSearch(event.target.value)} placeholder="Search by code or title…" value={search} />
          <label className="flex items-center gap-1">Level:<select aria-label="Filter by level" className="border-0 bg-transparent p-0 text-xs outline-none" onChange={(event) => setLevel(event.target.value)} value={level}><option>All</option><option>400</option><option>300</option></select></label>
          <label className="flex items-center gap-1">Status:<select aria-label="Filter by status" className="border-0 bg-transparent p-0 text-xs outline-none" onChange={(event) => setStatus(event.target.value)} value={status}><option>All</option><option>Active</option><option>Needs lecturer</option></select></label>
        </div>
        <p className="mb-0 mt-2 text-xs text-[#6f878c]">Each offering belongs to one academic year and semester. Existing attendance remains attached to its original offering.</p>
      </AdminCard>
      <AdminDialog description="Create an offering for the selected academic period. This preview is local and does not change registrations." onClose={() => setShowCreate(false)} open={showCreate} title="Create course offering">
        <form className="grid gap-4" key={showCreate ? "open" : "closed"} onSubmit={createOffering}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Course code<input autoFocus className={fieldClass} name="code" placeholder="e.g. CSC 409" required /></label>
            <label className={labelClass}>Course title<input className={fieldClass} name="title" placeholder="e.g. Distributed Systems" required /></label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Level<select className={fieldClass} defaultValue="400" name="level"><option value="100">100</option><option value="200">200</option><option value="300">300</option><option value="400">400</option><option value="500">500</option></select></label>
            <label className={labelClass}>Credit units<input className={fieldClass} defaultValue="3" min="1" max="12" name="credits" required type="number" /></label>
          </div>
          <label className={labelClass}>Lecturer<select className={fieldClass} defaultValue="Not assigned" name="lecturer"><option>Not assigned</option><option>Dr. Chidi Okafor</option><option>Dr. Ngozi Nnamdi</option></select></label>
          {creationError ? <p className="m-0 text-xs font-medium text-[#a43c3c]" role="alert">{creationError}</p> : null}
          <div className="flex justify-end gap-2 border-t border-[#e9efed] pt-4"><AdminButton onClick={() => setShowCreate(false)} variant="secondary">Cancel</AdminButton><AdminButton type="submit">Create offering</AdminButton></div>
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
    setAssignments((current) => [{
      lecturer: String(values.get("lecturer") ?? "").trim(),
      course: String(values.get("course") ?? ""),
      scope: String(values.get("role") ?? ""),
    }, ...current]);
    setSaved(true);
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Access / Teaching" title="Put the right people in the right courses" description="Assignments define lecturer access to rosters, reports, and review queues." action={<AdminButton onClick={() => setShowHistory(true)} variant="primary">View assignment history</AdminButton>} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.9fr)]">
        <AdminCard title="Current lecturer assignments">
          <AdminTable headers={["Lecturer", "Course", "Scope", "Action"]} rows={assignments.map((item, index) => [
            item.lecturer,
            item.course,
            item.scope,
            <button className="font-medium text-[#008577] hover:underline" key={`${item.course}-${index}`} onClick={() => setManagedAssignment(item)} type="button">Manage <ArrowRight aria-hidden="true" className="inline" size={12} /></button>,
          ])} />
          <TableFooter count={assignments.length} />
        </AdminCard>
        <AdminCard title="Assign a lecturer">
          <form className="grid gap-3" onSubmit={createAssignment}>
            <label className={labelClass}>Course offering *<select className={fieldClass} defaultValue="CSC 407 · 2026/27 S1" name="course"><option>CSC 407 · 2026/27 S1</option><option>CSC 401 · 2026/27 S1</option><option>CSC 403 · 2026/27 S1</option></select></label>
            <label className={labelClass}>Lecturer *<input className={fieldClass} name="lecturer" placeholder="Search lecturer by name…" required /></label>
            <label className={labelClass}>Assignment role<select className={fieldClass} defaultValue="Lead lecturer" name="role"><option>Lead lecturer</option><option>Co-lecturer</option><option>Teaching assistant</option></select></label>
            <label className={labelClass}>Reason *<input className={fieldClass} defaultValue="Semester teaching allocation" /></label>
            {saved ? <AdminNotice title="Local preview updated">The assignment appears in this table only; no server change was made.</AdminNotice> : null}
            <AdminButton className="w-full" type="submit">Create assignment</AdminButton>
            <p className="m-0 text-[11px] leading-relaxed text-[#6a8388]">Access is checked for every request. Removing an assignment revokes future course access without deleting the audit trail.</p>
          </form>
        </AdminCard>
      </div>
      <AdminDialog description="Review recent access changes for course rosters. These example events are local preview data." onClose={() => setShowHistory(false)} open={showHistory} title="Lecturer assignment history">
        <div className="grid gap-3">
          {assignments.slice(0, 5).map((item, index) => <div className="flex items-start justify-between gap-4 rounded-xl border border-[#e5ecea] bg-[#f8faf9] px-4 py-3" key={`${item.course}-${index}`}><div><p className="m-0 text-sm font-semibold text-[#24464b]">{item.course} · {item.scope}</p><p className="mb-0 mt-1 text-xs text-[#6d8084]">{item.lecturer} · {index === 0 && saved ? "Just now" : "7 Dec 2026"}</p></div><span className="rounded-full bg-[#e7f3ef] px-2.5 py-1 text-[10px] font-semibold text-[#167365]">Assigned</span></div>)}
          <p className="m-0 text-[11px] text-[#728489]">Demo history only. Production changes are recorded by the server audit trail.</p>
        </div>
      </AdminDialog>
      <AdminDialog description="Assignment access applies only to the selected course and role." onClose={() => setManagedAssignment(null)} open={managedAssignment !== null} title="Manage course assignment">
        {managedAssignment ? <div className="grid gap-4"><div className="grid gap-3 rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><DetailField label="Lecturer" value={managedAssignment.lecturer} /><DetailField label="Course offering" value={managedAssignment.course} /><DetailField label="Assignment role" value={managedAssignment.scope} /></div><AdminNotice tone="amber" title="Local preview">Revoking this entry only removes it from the preview table. It does not change lecturer access on the server.</AdminNotice><div className="flex justify-end gap-2"><AdminButton onClick={() => setManagedAssignment(null)} variant="secondary">Keep assignment</AdminButton><AdminButton onClick={() => { setAssignments((current) => current.filter((item) => item !== managedAssignment)); setManagedAssignment(null); }} variant="secondary">Remove from preview</AdminButton></div></div> : null}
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
  const users = useMemo(() => directory.filter((user) =>
    `${user.user} ${user.identifier}`.toLowerCase().includes(search.toLowerCase())
    && (role === "All" || user.role === role),
  ).filter((user) => department === "All departments" || user.scope.toLowerCase().includes(department.toLowerCase())), [department, directory, role, search]);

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
    setDirectory((current) => current.map((user) => user.identifier === selected.identifier ? updated : user));
    setSelected(updated);
    setSaved(true);
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Administration / Access" title="People and permissions" description="Search accounts, review scope, and manage role access." action={<AdminButton onClick={() => { setInviteError(""); setShowInvite(true); }}>+ Invite user</AdminButton>} />
      <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-xl border border-[#d9e5e5] bg-white px-5 py-3">
        <input aria-label="Search users" className="min-h-6 min-w-[240px] flex-1 border-0 bg-transparent text-xs text-[#506d73] outline-none placeholder:text-[#607b80]" onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or matric number…" value={search} />
        <label className="flex items-center gap-1.5 text-xs text-[#637b80]">Role:<select aria-label="Filter by role" className="border-0 bg-transparent text-xs text-[#637b80] outline-none" onChange={(event) => setRole(event.target.value)} value={role}><option>All</option><option>Student</option><option>Lecturer</option><option>Department admin</option><option>IT / DPO</option></select></label>
        <label className="flex items-center gap-1.5 text-xs text-[#637b80]">Department:<select aria-label="Filter by department" className="border-0 bg-transparent text-xs text-[#637b80] outline-none" onChange={(event) => setDepartment(event.target.value)} value={department}><option>All departments</option><option>Computer Science</option><option>Privacy operations</option></select></label>
      </div>
      <AdminCard title="User directory" className="mb-6">
        <AdminTable headers={["User", "Identifier", "Account role", "Scope", "Action"]} rows={users.map((user) => [
          user.user,
          user.identifier,
          user.role,
          user.scope,
          <button className="text-xs font-medium text-[#008577] hover:underline" key={user.identifier} onClick={() => { setSelected(user); setDraftRole(user.role); setDraftScope(user.scope); setSaved(false); }} type="button">Manage <ArrowRight aria-hidden="true" className="inline" size={12} /></button>,
        ])} />
        <TableFooter count={users.length} />
      </AdminCard>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.9fr)]">
        <AdminNotice title="Least privilege, explicit scope">
          The institution provisions one account role per user. Department scope and lecturer assignments limit which records that account can view or change.
        </AdminNotice>
        <AdminCard title="Manage account scope">
          <form className="grid gap-3" onSubmit={saveUserScope}>
            <label className={labelClass}>Selected user<input className={fieldClass} readOnly value={selected.user} /></label>
            <label className={labelClass}>Account role<select className={fieldClass} onChange={(event) => setDraftRole(event.target.value)} value={draftRole}><option>Student</option><option>Lecturer</option><option>Department admin</option><option>IT / DPO</option></select></label>
            <label className={labelClass}>Access scope<input className={fieldClass} onChange={(event) => setDraftScope(event.target.value)} required value={draftScope} /></label>
            <label className={labelClass}>Reason *<input className={fieldClass} defaultValue="Department administration" required /></label>
            {saved ? <p aria-live="polite" className="m-0 text-xs text-[#89591b]" role="status">Local preview updated — no account permissions were changed on the server.</p> : null}
            <AdminButton className="w-full" type="submit">Save account scope</AdminButton>
          </form>
        </AdminCard>
      </div>
      <AdminDialog description="Invite a person to this local directory preview. This does not create an account or send an email." onClose={() => setShowInvite(false)} open={showInvite} title="Invite a user">
        <form className="grid gap-4" key={showInvite ? "open" : "closed"} onSubmit={inviteUser}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>Full name<input autoFocus className={fieldClass} name="name" placeholder="e.g. Amaka Okoye" required /></label>
            <label className={labelClass}>School email<input className={fieldClass} name="email" placeholder="name@university.edu.ng" required type="email" /></label>
          </div>
          <label className={labelClass}>Account role<select className={fieldClass} defaultValue="Student" name="role"><option>Student</option><option>Lecturer</option><option>Department admin</option><option>IT / DPO</option></select></label>
          <label className={labelClass}>Initial access scope<input className={fieldClass} name="scope" placeholder="e.g. Registered offerings" required /></label>
          {inviteError ? <p className="m-0 text-xs font-medium text-[#a43c3c]" role="alert">{inviteError}</p> : null}
          <div className="flex justify-end gap-2 border-t border-[#e9efed] pt-4"><AdminButton onClick={() => setShowInvite(false)} variant="secondary">Cancel</AdminButton><AdminButton type="submit">Add to preview</AdminButton></div>
        </form>
      </AdminDialog>
    </div>
  );
}

function TableFooter({ count }: { count: number }) {
  return <div className="mt-3 text-[10px] text-[#698187]">Showing {count} records · Demo dataset</div>;
}

function DetailField({ label, value }: { label: string; value: string }) {
  return <div><p className="m-0 text-[10px] font-semibold uppercase tracking-wide text-[#718186]">{label}</p><p className="mb-0 mt-1 text-sm font-medium text-[#24464b]">{value}</p></div>;
}
