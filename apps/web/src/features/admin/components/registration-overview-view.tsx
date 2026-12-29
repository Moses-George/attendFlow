"use client";

import { useEffect, useState } from "react";
import { BookOpen, Eye, GraduationCap, Search, UsersRound } from "lucide-react";
import { Select } from "@/components/ui/select";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import {
  AdminCard,
  AdminDialog,
  AdminMetricCard,
  AdminNotice,
  AdminPageHeader,
} from "./admin-ui";
import {
  useGetRegistrationOverviewQuery,
  useGetStudentRegistrationDetailsQuery,
  type RegistrationOverviewStudent,
} from "@/store/api/registration-api";
import {
  useGetAcademicYearsQuery,
  useGetCurrentAcademicPeriodQuery,
} from "@/store/api/reference-api";

const PAGE_SIZE = 10;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

export function RegistrationOverviewView() {
  const { data: years = [] } = useGetAcademicYearsQuery();
  const { data: currentPeriod } = useGetCurrentAcademicPeriodQuery();
  const [selectedYearId, setSelectedYearId] = useState("");
  const [semester, setSemester] = useState<"All" | "Semester 1" | "Semester 2">("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState<RegistrationOverviewStudent | null>(null);
  const yearId =
    selectedYearId ||
    currentPeriod?.academic_year_id ||
    years.find((year) => year.is_current)?.id ||
    years[0]?.id ||
    "";
  const selectedYear = years.find((year) => year.id === yearId);
  const {
    currentData: overview,
    isFetching,
    isError,
    error,
  } = useGetRegistrationOverviewQuery(
    {
      academic_year_id: yearId,
      semester,
      search: debouncedSearch,
      offset,
      limit: PAGE_SIZE,
    },
    { skip: !yearId },
  );
  const {
    currentData: details,
    isFetching: detailsLoading,
    isError: detailsFailed,
    error: detailsError,
  } = useGetStudentRegistrationDetailsQuery(
    {
      student_id: selectedStudent?.id ?? "",
      academic_year_id: yearId,
    },
    { skip: !selectedStudent || !yearId },
  );
  const pageCount = Math.max(1, Math.ceil((overview?.matching_students ?? 0) / PAGE_SIZE));
  const page = Math.floor(offset / PAGE_SIZE) + 1;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <div>
      <AdminPageHeader
        description="Search enrolled students, filter by semester, and review each student's course registrations and credits for an academic year."
        eyebrow="Access / Data"
        title="Student registrations"
      />

      <div className="grid gap-4">
        <AdminCard
          description="Choose the academic year and optional semester, then search by student name, matric number, or department."
          title="Find registrations"
        >
          <div className="grid gap-3 md:grid-cols-[minmax(180px,1fr)_minmax(180px,1fr)_minmax(220px,1.5fr)]">
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Academic year
              <Select
                ariaLabel="Academic year"
                onValueChange={(value) => {
                  setSelectedYearId(value);
                  setOffset(0);
                }}
                options={years.map((year) => ({
                  value: year.id,
                  label: `${year.label}${year.is_current ? " · Current" : ""}`,
                }))}
                placeholder="Select academic year"
                value={yearId}
              />
            </label>
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Semester
              <Select
                ariaLabel="Filter by semester"
                onValueChange={(value) => {
                  if (value === "All" || value === "Semester 1" || value === "Semester 2") {
                    setSemester(value);
                    setOffset(0);
                  }
                }}
                options={["All", "Semester 1", "Semester 2"]}
                value={semester}
              />
            </label>
            <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              Search students
              <span className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#78898c]"
                  size={15}
                />
                <input
                  className="h-10 w-full rounded-lg border border-[#d6dedd] bg-white pl-9 pr-3 text-[13px] font-normal text-[#0f2426] outline-none transition placeholder:text-[#9aa8aa] focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/15"
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setOffset(0);
                  }}
                  placeholder="Name, matric number, department"
                  type="search"
                  value={search}
                />
              </span>
            </label>
          </div>
        </AdminCard>

        {!yearId ? (
          <AdminNotice title="No academic year available" tone="amber">
            Create an academic year and teaching periods before reviewing student registrations.
          </AdminNotice>
        ) : isError ? (
          <AdminNotice title="Unable to load registrations" tone="red">
            {getApiErrorMessage(error, "Registration information could not be loaded.")}
          </AdminNotice>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <AdminMetricCard
                icon={<UsersRound aria-hidden="true" size={15} />}
                label="Registered students"
                note={`${overview?.matching_students ?? 0} matching this search`}
                value={isFetching ? "—" : String(overview?.registered_students ?? 0)}
              />
              <AdminMetricCard
                icon={<BookOpen aria-hidden="true" size={15} />}
                label="Course registrations"
                note={`${semester === "All" ? "Both semesters" : semester} · ${selectedYear?.label ?? ""}`}
                value={isFetching ? "—" : String(overview?.total_registrations ?? 0)}
              />
              <AdminMetricCard
                icon={<GraduationCap aria-hidden="true" size={15} />}
                label="Courses with registrations"
                note={`${overview?.active_courses ?? 0} active offerings in selected period`}
                value={
                  isFetching
                    ? "—"
                    : `${overview?.courses_with_registrations ?? 0} / ${overview?.active_courses ?? 0}`
                }
              />
            </div>

            <AdminCard
              description={`${overview?.matching_students ?? 0} students · ${selectedYear?.label ?? overview?.academic_year_label ?? ""} · ${semester}`}
              title="Registered students"
            >
              <div className="-mx-4 overflow-x-auto sm:-mx-5">
                <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-y border-[#e4e8e7] bg-[#f8faf9] text-[11px] font-medium text-[#5a6d70]">
                      {["Student", "Department", "Semester 1", "Semester 2", "Credits", ""].map((heading) => (
                        <th className="px-3 py-2.5 font-medium first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5" key={heading || "action"}>
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f0]">
                    {isFetching ? (
                      <tr>
                        <td className="px-4 py-8 text-center text-[12px] text-[#78898c]" colSpan={6}>
                          Loading student registrations…
                        </td>
                      </tr>
                    ) : overview?.students.length ? (
                      overview.students.map((student) => (
                        <tr className="text-[#1f3639] transition-colors hover:bg-[#f8faf9]" key={student.id}>
                          <td className="px-4 py-3 sm:pl-5">
                            <span className="block font-medium text-[#0f2426]">{student.student_name}</span>
                            <span className="font-mono text-[11px] text-[#78898c]">
                              {student.matric_number || "No matric number"}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-[12px] text-[#4f6366]">{student.department || "—"}</td>
                          <td className="px-3 py-3 tabular-nums text-[#4f6366]">{student.semester_1_registrations}</td>
                          <td className="px-3 py-3 tabular-nums text-[#4f6366]">{student.semester_2_registrations}</td>
                          <td className="px-3 py-3 tabular-nums text-[#4f6366]">{student.total_credits}</td>
                          <td className="px-4 py-3 text-right sm:pr-5">
                            <button
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#cde8df] bg-[#f2faf7] px-2.5 text-[11px] font-medium text-[#096559] transition hover:bg-[#e7f6f0]"
                              onClick={() => setSelectedStudent(student)}
                              type="button"
                            >
                              <Eye aria-hidden="true" size={13} />
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-9 text-center text-[12px] text-[#78898c]" colSpan={6}>
                          No student registrations match these filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1f0] pt-3">
                <span aria-live="polite" className="text-[11px] text-[#5a6d70]">
                  {overview?.matching_students
                    ? `Showing ${offset + 1}–${Math.min(offset + PAGE_SIZE, overview.matching_students)} of ${overview.matching_students} students`
                    : "No students"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    aria-label="Previous page"
                    className="h-8 rounded-lg border border-[#d6dedd] bg-white px-3 text-[11px] font-medium text-[#4f6366] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page <= 1 || isFetching}
                    onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}
                    type="button"
                  >
                    Previous
                  </button>
                  <span className="min-w-[5rem] text-center text-[11px] font-medium tabular-nums text-[#4f6366]">
                    Page {page} of {pageCount}
                  </span>
                  <button
                    aria-label="Next page"
                    className="h-8 rounded-lg border border-[#d6dedd] bg-white px-3 text-[11px] font-medium text-[#4f6366] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page >= pageCount || isFetching}
                    onClick={() => setOffset((value) => value + PAGE_SIZE)}
                    type="button"
                  >
                    Next
                  </button>
                </div>
              </div>
            </AdminCard>
          </>
        )}
      </div>

      <AdminDialog
        description={
          selectedStudent
            ? `${selectedStudent.student_name} · ${selectedStudent.matric_number || "No matric number"} · ${details?.academic_year_label ?? selectedYear?.label ?? ""}`
            : undefined
        }
        onClose={() => setSelectedStudent(null)}
        open={Boolean(selectedStudent)}
        size="lg"
        title="Course registration details"
      >
        {detailsLoading ? (
          <p className="m-0 py-8 text-center text-[12px] text-[#78898c]">Loading registration details…</p>
        ) : detailsFailed ? (
          <AdminNotice title="Unable to load student details" tone="red">
            {getApiErrorMessage(detailsError, "This student's course registrations could not be loaded.")}
          </AdminNotice>
        ) : details ? (
          <div className="grid gap-5">
            <div className="grid gap-3 rounded-xl border border-[#edf1f0] bg-[#f8faf9] p-3 sm:grid-cols-2">
              {[
                ["Department", details.department],
                ["Faculty", details.faculty],
                ["Programme", details.programme],
                ["Current level", details.level_in_selected_year],
                ["Entry session", details.entry_academic_session],
                ["Expected graduation", details.expected_graduation_session],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="m-0 text-[10px] font-medium uppercase tracking-wide text-[#78898c]">{label}</p>
                  <p className="m-0 mt-0.5 text-[12px] font-medium text-[#0f2426]">{value || "—"}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                {
                  title: "Semester 1",
                  courses: details.semester_1_courses,
                  credits: details.semester_1_credits,
                },
                {
                  title: "Semester 2",
                  courses: details.semester_2_courses,
                  credits: details.semester_2_credits,
                },
              ].map(({ title, courses, credits }) => (
                <section className="min-w-0 rounded-xl border border-[#e4e8e7] p-3" key={title}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="m-0 text-[13px] font-semibold text-[#0f2426]">{title}</h3>
                    <span className="rounded-full bg-[#ebf6f3] px-2 py-1 text-[10px] font-medium text-[#096559]">
                      {credits} credits
                    </span>
                  </div>
                  {courses.length ? (
                    <ul className="m-0 grid list-none gap-2 p-0">
                      {courses.map((course) => (
                        <li className="rounded-lg bg-[#f8faf9] px-2.5 py-2" key={`${course.code}-${course.title}`}>
                          <p className="m-0 text-[11px] font-medium text-[#0f2426]">
                            <span className="mr-1.5 font-mono text-[#0d7c6e]">{course.code}</span>
                            {course.title}
                          </p>
                          <p className="m-0 mt-1 text-[10px] text-[#78898c]">
                            {course.level} · {course.credit_units} credits · {course.department_name}
                            {course.registered_at ? ` · ${formatDate(course.registered_at)}` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 py-3 text-center text-[11px] text-[#78898c]">No registrations.</p>
                  )}
                </section>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[#edf1f0] pt-3 text-[12px]">
              <span className="text-[#5a6d70]">Total credits for the academic year</span>
              <span className="font-semibold tabular-nums text-[#0f2426]">{details.total_credits}</span>
            </div>
          </div>
        ) : null}
      </AdminDialog>
    </div>
  );
}
