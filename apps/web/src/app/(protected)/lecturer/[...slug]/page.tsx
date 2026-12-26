import { notFound } from "next/navigation";
import { AssistantView, EarlyWarningView, OutreachView, ReportsView } from "@/features/lecturer/components/insights-views";
import { CourseDetailView, CoursesView, SessionStartView } from "@/features/lecturer/components/courses-view";
import { AttemptReviewView, CorrectionReviewView, FlagReviewView, ReviewQueueView } from "@/features/lecturer/components/review-views";
import { FinaliseView, LiveSessionView, ProjectorView, RoomHeadcountView } from "@/features/lecturer/components/session-views";
import { lecturerCourses } from "@/features/lecturer/data/demo-data";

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
    case "courses/csc-401":
    case "courses/csc-403":
    case "courses/csc-405": {
      const course = lecturerCourses.find((item) => item.slug === slug[1]);
      return course ? <CourseDetailView course={course} /> : notFound();
    }
    case "sessions/new":
      return <SessionStartView />;
    case "sessions/live":
      return <LiveSessionView />;
    case "projector":
      return <ProjectorView />;
    case "headcount":
      return <RoomHeadcountView />;
    case "finalise":
      return <FinaliseView />;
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
      return notFound();
  }
}
