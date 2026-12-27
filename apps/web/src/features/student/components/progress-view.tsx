"use client";

import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { attendancePercentage, demoCourses } from "../data/demo-data";
import { useProjectionPreference } from "../hooks/use-projection-preference";
import { StatusBadge } from "@/components/workspace-ui";
import { AttendanceRing } from "@/components/workspace-charts";
import { AttendanceMeter, DemoNotice, PageHeading, Panel } from "./student-ui";

export function ProgressView() {
  const { data: user } = useGetSessionQuery();
  const [projectionEnabled, setProjectionEnabled] = useProjectionPreference(user?.id);
  const belowMinimum = demoCourses.find(
    (course) => attendancePercentage(course) < course.minimum,
  );

  return (
    <>
      <PageHeading
        description="Track each course against the required minimum and opt in to support projections."
        eyebrow="Semester 1 · 2026/27"
        title="My progress"
      />
      <div className="mb-5">
        <DemoNotice />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {demoCourses.map((course) => {
          const percentage = attendancePercentage(course);
          const onTrack = percentage >= course.minimum;
          return (
            <Panel key={course.slug}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-[#e4e8e7] bg-[#f8faf9] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0f2426]">
                      {course.code}
                    </span>
                    <StatusBadge tone={onTrack ? "success" : "warning"}>
                      {onTrack ? "On track" : "Below min"}
                    </StatusBadge>
                  </div>
                  <h2 className="mb-0 mt-2 text-[14px] font-semibold text-[#0f2426]">
                    {course.title}
                  </h2>
                </div>
                <span
                  className={`text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${
                    onTrack ? "text-[#0f2426]" : "text-[#905c0f]"
                  }`}
                >
                  {percentage}%
                </span>
              </div>
              <div className="mt-4">
                <AttendanceMeter minimum={course.minimum} value={percentage} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] text-[#5a6d70] tabular-nums">
                <span>
                  {course.sessionsAttended} / {course.sessionsTotal} sessions · Min {course.minimum}%
                </span>
                <Link
                  className="font-medium text-[#0d7c6e] hover:underline"
                  href={`/student/courses/${course.slug}`}
                >
                  Course →
                </Link>
              </div>
            </Panel>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
        <Panel>
          <div className="flex items-start gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#d4e9e3] bg-[#ebf6f3] text-[#0d7c6e]">
              <TrendingUp aria-hidden="true" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">
                  Weekly attendance projection
                </h2>
                <StatusBadge dot={false} tone={projectionEnabled ? "success" : "neutral"}>
                  {projectionEnabled ? "Opted in" : "Off by default"}
                </StatusBadge>
              </div>
              <p className="mb-4 mt-1.5 text-[13px] leading-relaxed text-[#5a6d70]">
                Get a private weekly estimate of whether you might finish below a course minimum. Strictly for support—never for grading.
              </p>
              {projectionEnabled ? (
                <Link
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white transition hover:bg-[#096559]"
                  href="/student/progress/projection"
                >
                  View my projection
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              ) : (
                <button
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-4 text-[13px] font-medium text-white transition hover:bg-[#096559]"
                  onClick={() => setProjectionEnabled(true)}
                  type="button"
                >
                  Opt in to my projections
                </button>
              )}
              <p className="mb-0 mt-2 text-[11px] text-[#78898c]">
                You can turn projections off at any time.
              </p>
            </div>
          </div>
        </Panel>

        {belowMinimum ? (
          <section className="flex flex-col justify-between rounded-xl border border-[#f0dfb9] bg-[#fef9ec] p-5">
            <div>
              <p className="m-0 text-[11px] font-semibold text-[#8c590c]">Suggested next step</p>
              <h2 className="mb-0 mt-1 text-[15px] font-semibold text-[#0f2426]">
                {belowMinimum.code} is below {belowMinimum.minimum}%
              </h2>
              <p className="mb-0 mt-1.5 text-[13px] leading-relaxed text-[#4f4330]">
                Attending the next four sessions keeps you moving back above the course minimum.
              </p>
            </div>
            <Link
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[#8c590c] hover:underline"
              href={`/student/courses/${belowMinimum.slug}`}
            >
              Open {belowMinimum.code}
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </section>
        ) : null}
      </div>
    </>
  );
}

export function ProjectionView() {
  const { data: user } = useGetSessionQuery();
  const course = demoCourses.find((item) => item.slug === "csc-403");
  const [enabled, setEnabled] = useProjectionPreference(user?.id);

  return (
    <>
      <PageHeading
        description="CSC 403 · Weekly projection · Demo estimate"
        eyebrow="My progress / Opted in"
        title="Your next class matters"
      />
      <div className="mb-5">
        <DemoNotice>
          Sample projection only. This estimate is not connected to course data and must not be used for grading or disciplinary decisions.
        </DemoNotice>
      </div>

      {enabled ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Panel className="flex items-center gap-5">
            <AttendanceRing minimum={75} percentage={76} size={104} strokeWidth={10} />
            <div>
              <h2 className="m-0 text-[16px] font-semibold text-[#0f2426]">
                76% chance below 75%
              </h2>
              <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
                Updated 06 Dec · estimate v0.3. Simulated example, not a certainty.
              </p>
            </div>
          </Panel>

          <Panel>
            <p className="m-0 text-[12px] font-medium text-[#5a6d70]">Recovery target</p>
            <p className="mb-0 mt-1.5 text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#0d7c6e] tabular-nums">
              9 of next 10
            </p>
            <p className="mb-0 mt-2 text-[12px] leading-relaxed text-[#5a6d70]">
              Attend nine remaining sessions to finish above the 75% minimum in this scenario.
            </p>
          </Panel>

          <Panel className="lg:col-span-2">
            <h2 className="m-0 text-[14px] font-semibold text-[#0f2426]">
              What contributes to this estimate
            </h2>
            <p className="mb-0 mt-1.5 text-[13px] leading-relaxed text-[#5a6d70]">
              You missed the last 3 sessions. You currently have{" "}
              <strong className="font-semibold text-[#0f2426]">
                {course?.sessionsAttended} of {course?.sessionsTotal}
              </strong>{" "}
              sessions ({course ? attendancePercentage(course) : 0}%).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white hover:bg-[#096559]"
                href="/student/courses/csc-403"
              >
                View CSC 403 details
              </Link>
              <button
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[#d6dedd] bg-white px-4 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
                onClick={() => setEnabled(false)}
                type="button"
              >
                Turn off my projections
              </button>
            </div>
          </Panel>
        </div>
      ) : (
        <Panel>
          <h2 className="m-0 text-[15px] font-semibold text-[#0f2426]">Projections are off</h2>
          <p className="mb-3 mt-1 text-[13px] text-[#5a6d70]">
            You can opt in again from My progress at any time.
          </p>
          <Link
            className="inline-flex h-9 items-center rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white hover:bg-[#096559]"
            href="/student/progress"
          >
            Back to progress
          </Link>
        </Panel>
      )}

      <p className="mb-0 mt-5 text-[12px] leading-relaxed text-[#5a6d70]">
        Projections are for support, never for grades or penalties. They cannot explain your personal circumstances.
      </p>
    </>
  );
}
