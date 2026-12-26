"use client";

import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { attendancePercentage, demoCourses } from "../data/demo-data";
import { useProjectionPreference } from "../hooks/use-projection-preference";
import {
  AttendanceMeter,
  DemoNotice,
  PageHeading,
  Panel,
  PrimaryLink,
} from "./student-ui";

export function ProgressView() {
  const { data: user } = useGetSessionQuery();
  const [projectionEnabled, setProjectionEnabled] = useProjectionPreference(user?.id);
  const belowMinimum = demoCourses.find(
    (course) => attendancePercentage(course) < course.minimum,
  );

  return (
    <>
      <PageHeading
        eyebrow="My progress"
        title="Make every class count"
        description="Semester 1 · 2026/27"
      />
      <DemoNotice />
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {demoCourses.map((course) => {
          const percentage = attendancePercentage(course);
          const onTrack = percentage >= course.minimum;
          return (
            <Panel key={course.slug}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="m-0 text-base font-semibold">{course.code}</h2>
                <span className={`text-lg font-bold ${onTrack ? "text-[#173b3d]" : "text-[#9a651c]"}`}>
                  {percentage}%
                </span>
              </div>
              <p className="mb-3 mt-1 text-sm text-[#59747a]">{course.title}</p>
              <AttendanceMeter value={percentage} minimum={course.minimum} />
              <p className="mb-0 mt-2 text-xs text-[#59747a]">
                {course.sessionsAttended} / {course.sessionsTotal} sessions
                <span className="px-1.5">·</span>
                Minimum {course.minimum}%
              </p>
            </Panel>
          );
        })}
      </div>

      <Panel className="mt-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e2f3ee] text-[#008577]">
            <TrendingUp aria-hidden="true" size={20} />
          </span>
          <div className="flex-1">
            <h2 className="m-0 text-base font-semibold">See your attendance projection</h2>
            <p className="mb-4 mt-2 text-sm leading-relaxed text-[#59747a]">
              Get a weekly estimate of whether you might finish below the course
              minimum. It’s for support—not grading.
            </p>
            {projectionEnabled ? (
              <PrimaryLink href="/student/progress/projection" icon={ArrowRight}>
                View my projection
              </PrimaryLink>
            ) : (
              <button
                className="min-h-12 w-full rounded-xl bg-[#008577] px-5 text-sm font-semibold text-white hover:bg-[#006f65] sm:w-auto sm:min-w-60"
                onClick={() => setProjectionEnabled(true)}
                type="button"
              >
                Opt in to my projections
              </button>
            )}
            <p className="mb-0 mt-2 text-[11px] text-[#59747a]">
              Off by default · Turn off at any time
            </p>
          </div>
        </div>
      </Panel>

      {belowMinimum ? (
        <Panel className="mt-4 border-[#d0e9e3] bg-[#e5f5f0]">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
            A practical next step
          </p>
          <h2 className="m-0 text-base font-semibold">
            {belowMinimum.code} is below {belowMinimum.minimum}%
          </h2>
          <p className="mb-0 mt-2 text-sm leading-relaxed text-[#36565b]">
            Attend the next four sessions to work toward the course minimum.
          </p>
          <Link
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#007f73]"
            href={`/student/courses/${belowMinimum.slug}`}
          >
            View course <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </Panel>
      ) : null}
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
        eyebrow="My progress / Opted in"
        title="Your next class matters"
        description="CSC 403 · Weekly projection · Demo estimate"
      />
      <DemoNotice>
        Sample projection only. This estimate is not connected to course data and
        must not be used for grading or disciplinary decisions.
      </DemoNotice>
      {enabled ? (
        <>
          <Panel className="mt-5">
            <p className="m-0 text-5xl font-bold tracking-tight sm:text-6xl">76%</p>
            <h2 className="mb-0 mt-4 text-base font-semibold">
              Estimated chance of finishing below 75%
            </h2>
            <p className="mb-0 mt-3 text-xs leading-relaxed text-[#59747a]">
              Updated 06 Dec · estimate v0.3
              <br />
              Simulated example, not a certainty
            </p>
          </Panel>
          <Panel className="mt-4 border-[#d0e9e3] bg-[#e5f5f0]">
            <h2 className="m-0 text-sm font-semibold text-[#007f73]">
              What contributes to this estimate
            </h2>
            <p className="mb-0 mt-2 text-sm leading-relaxed text-[#36565b]">
              You missed the last 3 sessions. You currently have{" "}
              {course?.sessionsAttended} of {course?.sessionsTotal} sessions (
              {course ? attendancePercentage(course) : 0}%).
            </p>
          </Panel>
          <Panel className="mt-4">
            <p className="m-0 text-2xl font-bold text-[#008577]">9 of the next 10</p>
            <p className="mb-0 mt-2 text-sm leading-relaxed text-[#59747a]">
              Attend at least nine remaining sessions to finish above the course
              minimum in this illustrative scenario.
            </p>
            <Link
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#d9e5e9] font-semibold text-[#173b3d]"
              href="/student/courses/csc-403"
            >
              View course details
            </Link>
          </Panel>
        </>
      ) : (
        <Panel className="mt-5">
          <h2 className="m-0 text-base font-semibold">Projections are off</h2>
          <p className="mb-0 mt-2 text-sm text-[#59747a]">
            You can opt in again from My progress.
          </p>
        </Panel>
      )}
      <p className="mb-4 mt-5 text-xs leading-relaxed text-[#59747a]">
        Projections are for support, never for grades or penalties. They cannot
        explain your personal circumstances.
      </p>
      {enabled ? (
        <button
          className="min-h-11 w-full rounded-xl border border-[#d9e5e9] bg-white text-sm font-semibold text-[#173b3d]"
          onClick={() => setEnabled(false)}
          type="button"
        >
          Turn off my projections
        </button>
      ) : null}
    </>
  );
}
