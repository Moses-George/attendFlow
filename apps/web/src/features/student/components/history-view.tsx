"use client";

import Link from "next/link";
import { useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { StatusBadge } from "@/components/workspace-ui";
import { useGetStudentAttendanceHistoryQuery } from "@/store/api/attendance-api";
import { PageHeading, Panel } from "./student-ui";

type AttendanceFilter = "All" | "Present" | "Absent";
const filters: AttendanceFilter[] = ["All", "Present", "Absent"];
const pageSize = 20;

export function HistoryView() {
  const [filter, setFilter] = useState<AttendanceFilter>("All");
  const [courseCode, setCourseCode] = useState("");
  const [offset, setOffset] = useState(0);
  const {
    currentData: history,
    isLoading,
    isError,
  } = useGetStudentAttendanceHistoryQuery({
    offset,
    limit: pageSize,
    status: filter === "All" ? undefined : filter.toLowerCase() as "present" | "absent",
    course_code: courseCode.trim() || undefined,
  });

  function resetFilters() {
    setFilter("All");
    setCourseCode("");
    setOffset(0);
  }

  return (
    <>
      <PageHeading
        description="Attendance records from your finalised sessions."
        eyebrow="My attendance"
        title="Attendance history"
      />
      <Panel className="mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div aria-label="Filter by attendance status" className="flex flex-wrap items-center gap-1 rounded-lg bg-[#f2f5f4] p-1">
          {filters.map((item) => (
            <button
              aria-pressed={filter === item}
              className={`h-8 rounded-md px-3 text-[12px] font-medium transition ${filter === item ? "bg-white text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.08)]" : "text-[#5a6d70] hover:text-[#0f2426]"}`}
              key={item}
              onClick={() => {
                setFilter(item);
                setOffset(0);
              }}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        <label className="flex h-9 items-center gap-2 rounded-lg border border-[#d6dedd] bg-white px-3 text-[#78898c] focus-within:border-[#0d7c6e]">
          <Search aria-hidden="true" size={14} />
          <input
            aria-label="Search by course code"
            className="min-w-0 bg-transparent text-[12px] text-[#0f2426] outline-none placeholder:text-[#9aa8aa]"
            onChange={(event) => {
              setCourseCode(event.target.value);
              setOffset(0);
            }}
            placeholder="Search course code"
            value={courseCode}
          />
        </label>
      </Panel>

      {isError ? (
        <Panel><p className="m-0 text-[13px] text-[#b42334]">Could not load attendance history. Refresh and try again.</p></Panel>
      ) : isLoading && !history ? (
        <Panel><p className="m-0 text-[13px] text-[#5a6d70]">Loading attendance history…</p></Panel>
      ) : history?.records.length ? (
        <Panel className="overflow-hidden p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e4e8e7] bg-[#f8faf9] text-[11px] font-medium text-[#5a6d70]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Course &amp; session</th>
                  <th className="px-3 py-2.5 font-medium">Recorded</th>
                  <th className="px-3 py-2.5 font-medium">Academic period</th>
                  <th className="py-2.5 pl-3 pr-5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f0]">
                {history.records.map((record) => (
                  <tr className="transition-colors hover:bg-[#f8faf9]" key={record.id}>
                    <td className="py-3.5 pl-5 pr-3">
                      <p className="m-0 font-medium text-[#0f2426]">
                        <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold">{record.course_code}</span>
                        {record.course_title}
                      </p>
                      <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">{record.session_title}</p>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-[12px] text-[#4f6366]">
                      {new Date(record.checked_in_at ?? record.recorded_at ?? "").toLocaleString()}
                    </td>
                    <td className="px-3 py-3.5 text-[12px] text-[#4f6366]">
                      {record.semester} · {record.academic_year_label}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <StatusBadge tone={record.status === "present" ? "success" : "warning"}>{record.status}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1f0] bg-[#f8faf9] px-5 py-3 text-[11px] text-[#5a6d70]">
            <span>Showing {offset + 1}–{Math.min(offset + history.records.length, history.total)} of {history.total}</span>
            <div className="flex gap-2">
              <button className="rounded-md border border-[#d6dedd] bg-white px-3 py-1.5 disabled:opacity-40" disabled={offset === 0} onClick={() => setOffset(Math.max(offset - pageSize, 0))} type="button">Previous</button>
              <button className="rounded-md border border-[#d6dedd] bg-white px-3 py-1.5 disabled:opacity-40" disabled={offset + pageSize >= history.total} onClick={() => setOffset(offset + pageSize)} type="button">Next</button>
            </div>
          </div>
        </Panel>
      ) : (
        <Panel className="flex flex-col items-center justify-center py-12 text-center">
          <p className="m-0 text-[15px] font-semibold text-[#0f2426]">No attendance records</p>
          <p className="mb-4 mt-1 max-w-sm text-[13px] text-[#5a6d70]">
            Finalised session records will appear here. Check in while a session is open to be marked present.
          </p>
          <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]" onClick={resetFilters} type="button">
            <RotateCcw aria-hidden="true" size={13} /> Clear filters
          </button>
          <Link className="mt-3 text-[12px] font-medium text-[#0d7c6e] hover:underline" href="/student">Back to dashboard</Link>
        </Panel>
      )}
    </>
  );
}
