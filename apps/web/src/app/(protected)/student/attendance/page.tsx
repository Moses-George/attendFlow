import { AttendanceFlow } from "@/features/student/components/attendance-flow";

export default async function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string | string[] }>;
}) {
  const { course } = await searchParams;
  return (
    <AttendanceFlow
      courseSlug={typeof course === "string" ? course : undefined}
    />
  );
}
