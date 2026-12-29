import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AssistantView, EarlyWarningView, OutreachView, ReportsView } from "@/features/lecturer/components/insights-views";
import {
  AssignedCourseDetailView, CoursesView, SessionStartView,
} from "@/features/lecturer/components/courses-view";
import { AttemptReviewView, CorrectionReviewView, FlagReviewView, ReviewQueueView } from "@/features/lecturer/components/review-views";
import { LiveSessionView, ProjectorView, RoomHeadcountView } from "@/features/lecturer/components/session-views";

export default async function LecturerSubPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const route = slug.join("/");

  switch (route) {
    case "courses":
      return <CoursesView />;
    case "sessions/new":
      return (
        <Suspense fallback={<div className="py-12 text-center text-[13px] text-[#78898c]">Loading session setup…</div>}>
          <SessionStartView />
        </Suspense>
      );
    case "sessions/live":
      return <LiveSessionView />;
    case "finalise":
      return <LiveSessionView />;
    case "projector":
      return (
        <Suspense fallback={<div className="grid min-h-svh place-items-center text-[13px] text-[#78898c]">Loading projector…</div>}>
          <ProjectorView />
        </Suspense>
      );
    case "headcount":
      return <RoomHeadcountView />;
    case "review":
      return <ReviewQueueView />;
    case "review/attempt":
      return <AttemptReviewView />;
    case "review/flag":
      return <FlagReviewView />;
    case "review/correction":
      return <CorrectionReviewView />;
    case "early-warning":
      return <EarlyWarningView />;
    case "early-warning/outreach":
      return <OutreachView />;
    case "assistant":
      return <AssistantView />;
    case "reports":
      return <ReportsView />;
    default:
      if (slug[0] === "courses" && slug.length === 2) {
        return <AssignedCourseDetailView courseSlug={slug[1]} />;
      }
      if (slug[0] === "sessions" && slug.length === 2) {
        return <LiveSessionView sessionId={slug[1]} />;
      }
      return notFound();
  }
}
