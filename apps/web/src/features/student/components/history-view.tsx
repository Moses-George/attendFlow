"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowRight, Filter } from "lucide-react";
import { demoAttendance } from "../data/demo-data";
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
        eyebrow="My attendance"
        title="Your history"
        description="Every session, status, and correction in one place."
      />
      <DemoNotice />
      <Panel className="mt-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#36565b]">
          <Filter aria-hidden="true" size={15} />
          Filter sessions
        </div>
        <label className="grid gap-1.5 text-xs font-medium text-[#36565b]" htmlFor="history-course">
          Course
          <select
            className="min-h-11 rounded-xl border border-[#d9e5e9] bg-white px-3 text-sm text-[#59747a] outline-none focus:border-[#008577]"
            id="history-course"
            onChange={(event) => setCourseCode(event.target.value)}
            value={courseCode}
          >
            <option>All courses</option>
            {Array.from(new Set(demoAttendance.map((record) => record.courseCode))).map(
              (code) => (
                <option key={code}>{code}</option>
              ),
            )}
          </select>
        </label>
        <div aria-label="Filter by attendance status" className="mt-3 grid grid-cols-4 gap-2">
          {filters.map((item) => (
            <button
              aria-pressed={filter === item}
              className={`min-h-10 rounded-lg text-xs font-semibold transition ${
                filter === item
                  ? "bg-[#e2f3ee] text-[#007f73]"
                  : "bg-[#f4f8f8] text-[#59747a] hover:bg-[#edf4f4]"
              }`}
              key={item}
              onClick={() => setFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </Panel>

      {records.length ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {records.map((record) => (
            <Panel className="p-4 sm:p-5" key={`${record.courseCode}-${record.date}-${record.session}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
                    {record.courseCode}
                  </p>
                  <h2 className="m-0 text-sm font-semibold">{record.courseName}</h2>
                  <p className="mb-0 mt-1 text-xs text-[#59747a]">{record.session}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    record.status === "Present"
                      ? "bg-[#e2f3ee] text-[#007f73]"
                      : record.status === "Absent"
                        ? "bg-[#fff2dc] text-[#895b1e]"
                        : "bg-[#edf1f3] text-[#526a70]"
                  }`}
                >
                  {record.status}
                </span>
              </div>
              <p className="mb-0 mt-4 border-t border-[#e8eff0] pt-3 text-xs text-[#59747a]">
                {record.date}, {record.time}
                <span className="px-1.5">·</span>
                {record.assurance}
              </p>
              {record.status === "Absent" ? (
                <Link
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#007f73]"
                  href="/student/history/correction"
                >
                  View request <ArrowRight aria-hidden="true" size={14} />
                </Link>
              ) : null}
            </Panel>
          ))}
        </div>
      ) : (
        <Panel className="mt-4 bg-[#e2f3ee]">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
            Filters
          </p>
          <h2 className="m-0 text-lg font-bold">No matching sessions</h2>
          <p className="mb-0 mt-2 text-sm text-[#59747a]">
            There are no results for the selected course and status.
          </p>
          <button
            className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#007f73]"
            onClick={() => {
              setFilter("All");
              setCourseCode("All courses");
            }}
            type="button"
          >
            Clear filters <ArrowDown aria-hidden="true" className="rotate-180" size={15} />
          </button>
        </Panel>
      )}
      <p className="mb-0 mt-5 text-xs text-[#59747a]">
        Demo records only. A real attendance record is stored by your institution’s system.
      </p>
    </>
  );
}
