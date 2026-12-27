"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Filter, RotateCcw } from "lucide-react";
import { demoAttendance } from "../data/demo-data";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { DemoNotice, PageHeading, Panel } from "./student-ui";

type AttendanceFilter = "All" | "Present" | "Absent" | "Pending";

const filters: AttendanceFilter[] = ["All", "Present", "Absent", "Pending"];

export function HistoryView() {
  const [filter, setFilter] = useState<AttendanceFilter>("All");
  const [courseCode, setCourseCode] = useState("All courses");

  const records = useMemo(
    () =>
      demoAttendance.filter(
        (record) =>
          (filter === "All" || record.status === filter) &&
          (courseCode === "All courses" || record.courseCode === courseCode),
      ),
    [courseCode, filter],
  );

  return (
    <>
      <PageHeading
        description="Every session, verification status, and correction request in one place."
        eyebrow="My attendance"
        title="Attendance history"
      />
      <div className="mb-5">
        <DemoNotice />
      </div>

      {/* Inline filter bar */}
      <Panel className="mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div
          aria-label="Filter by attendance status"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#f2f5f4] p-1"
        >
          {filters.map((item) => (
            <button
              aria-pressed={filter === item}
              className={`h-8 rounded-md px-3 text-[12px] font-medium transition ${
                filter === item
                  ? "bg-white text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.08)]"
                  : "text-[#5a6d70] hover:text-[#0f2426]"
              }`}
              key={item}
              onClick={() => setFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[12px] font-medium text-[#5a6d70]">
          <Filter aria-hidden="true" size={14} />
          <Select
            align="end"
            ariaLabel="Filter by course"
            className="w-[152px]"
            id="history-course"
            onValueChange={setCourseCode}
            options={[
              "All courses",
              ...Array.from(new Set(demoAttendance.map((record) => record.courseCode))),
            ]}
            size="sm"
            value={courseCode}
          />
        </div>
      </Panel>

      {records.length ? (
        <Panel className="overflow-hidden p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e4e8e7] bg-[#f8faf9] text-[11px] font-medium text-[#5a6d70]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Course &amp; session</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Verification</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="py-2.5 pl-3 pr-5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f0]">
                {records.map((record) => (
                  <tr
                    className="transition-colors hover:bg-[#f8faf9]"
                    key={`${record.courseCode}-${record.date}-${record.session}`}
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <p className="m-0 font-medium text-[#0f2426]">
                        <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                          {record.courseCode}
                        </span>
                        {record.courseName}
                      </p>
                      <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">
                        {record.session}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-[12px] text-[#4f6366] tabular-nums">
                      {record.date}, {record.time}
                    </td>
                    <td className="px-3 py-3.5 text-[12px] text-[#4f6366]">
                      {record.assurance}
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusBadge
                        tone={
                          record.status === "Present"
                            ? "success"
                            : record.status === "Absent"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {record.status}
                      </StatusBadge>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      {record.status === "Absent" ? (
                        <Link
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
                          href="/student/history/correction"
                        >
                          Request correction
                          <ArrowRight aria-hidden="true" size={13} />
                        </Link>
                      ) : (
                        <span className="text-[12px] text-[#9aa8aa]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#edf1f0] bg-[#f8faf9] px-5 py-2.5 text-[11px] text-[#5a6d70]">
            Showing {records.length} of {demoAttendance.length} demo records
          </div>
        </Panel>
      ) : (
        <Panel className="flex flex-col items-center justify-center py-12 text-center">
          <p className="m-0 text-[15px] font-semibold text-[#0f2426]">No matching sessions</p>
          <p className="mb-4 mt-1 max-w-sm text-[13px] text-[#5a6d70]">
            There are no results for the selected course and status filter.
          </p>
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            onClick={() => {
              setFilter("All");
              setCourseCode("All courses");
            }}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={13} />
            Clear filters
          </button>
        </Panel>
      )}
    </>
  );
}
