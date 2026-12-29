import { AttendanceFlow } from "@/features/student/components/attendance-flow";

export default async function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const { session_id: sessionId } = await searchParams;
  return (
    <AttendanceFlow
      sessionId={typeof sessionId === "string" ? sessionId : undefined}
    />
  );
}
