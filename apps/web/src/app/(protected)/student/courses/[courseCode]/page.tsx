import { CourseDetail } from "@/features/student/components/courses-view";

export default async function StudentCoursePage({
  params,
}: {
  params: Promise<{ courseCode: string }>;
}) {
  const { courseCode } = await params;
  return <CourseDetail courseSlug={courseCode} />;
}
