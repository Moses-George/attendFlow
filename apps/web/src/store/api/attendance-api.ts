import { authApi } from "@/features/auth/api/base-api";

export type AttendanceSessionStatus =
  | "scheduled"
  | "open"
  | "closed"
  | "finalised"
  | "cancelled";

export type LecturerAttendanceSession = {
  id: string;
  course_offering_id: string;
  course_code: string;
  course_title: string;
  academic_year_label: string;
  semester: string;
  title: string;
  starts_at: string;
  ends_at: string;
  room: string | null;
  status: AttendanceSessionStatus;
  registered_count: number;
  present_count: number;
  absent_count: number;
  can_open: boolean;
  current_code: string | null;
  code_expires_at: string | null;
};

export type AttendanceRosterEntry = {
  student_id: string;
  student_name: string;
  matric_number: string | null;
  status: "present" | "absent" | "not_marked";
  checked_in_at: string | null;
};

export type AttendanceRoster = {
  students: AttendanceRosterEntry[];
  total: number;
  offset: number;
  limit: number;
};

export type StudentLiveSession = {
  id: string;
  course_offering_id: string;
  course_code: string;
  course_title: string;
  lecturer_name: string;
  title: string;
  starts_at: string;
  ends_at: string;
  room: string | null;
  already_checked_in: boolean;
};

export type StudentAttendanceCourse = {
  course_offering_id: string;
  course_code: string;
  course_title: string;
  semester: string;
  academic_year_label: string;
  sessions_attended: number;
  sessions_finalised: number;
  attendance_percentage: number | null;
};

export type StudentAttendanceRecord = {
  id: string;
  session_id: string;
  course_code: string;
  course_title: string;
  session_title: string;
  academic_year_label: string;
  semester: string;
  status: "present" | "absent";
  checked_in_at: string | null;
  recorded_at: string | null;
};

export type StudentAttendanceDashboard = {
  academic_year_label: string | null;
  semester: string | null;
  sessions_attended: number;
  sessions_finalised: number;
  attendance_percentage: number | null;
  live_sessions: StudentLiveSession[];
  courses: StudentAttendanceCourse[];
  recent_records: StudentAttendanceRecord[];
};

export type StudentAttendanceHistory = {
  records: StudentAttendanceRecord[];
  total: number;
  offset: number;
  limit: number;
};

export const attendanceApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getLecturerSessions: build.query<
      LecturerAttendanceSession[],
      { course_offering_id?: string } | void
    >({
      query: (params) => ({
        url: "/api/lecturers/sessions",
        params: params ?? undefined,
      }),
      providesTags: ["LecturerSessions"],
    }),
    getLecturerSession: build.query<LecturerAttendanceSession, string>({
      query: (sessionId) => `/api/lecturers/sessions/${sessionId}`,
      providesTags: (_result, _error, id) => [{ type: "LecturerSession", id }],
    }),
    getAttendanceRoster: build.query<
      AttendanceRoster,
      { sessionId: string; offset: number; limit: number }
    >({
      query: ({ sessionId, offset, limit }) => ({
        url: `/api/lecturers/sessions/${sessionId}/roster`,
        params: { offset, limit },
      }),
      providesTags: (_result, _error, { sessionId }) => [
        { type: "AttendanceRoster", id: sessionId },
      ],
    }),
    createAttendanceSession: build.mutation<
      LecturerAttendanceSession,
      {
        course_offering_id: string;
        title: string;
        starts_at: string;
        ends_at: string;
        room: string | null;
      }
    >({
      query: (body) => ({
        url: "/api/lecturers/sessions",
        method: "POST",
        body,
      }),
      invalidatesTags: ["LecturerSessions"],
    }),
    openAttendanceSession: build.mutation<{ id: string; status: AttendanceSessionStatus }, string>({
      query: (id) => ({
        url: `/api/lecturers/sessions/${id}/open`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        "LecturerSessions",
        { type: "LecturerSession", id },
        { type: "AttendanceRoster", id },
        "StudentAttendanceDashboard",
      ],
    }),
    closeAttendanceSession: build.mutation<{ id: string; status: AttendanceSessionStatus }, string>({
      query: (id) => ({
        url: `/api/lecturers/sessions/${id}/close`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        "LecturerSessions",
        { type: "LecturerSession", id },
      ],
    }),
    finaliseAttendanceSession: build.mutation<{ id: string; status: AttendanceSessionStatus }, string>({
      query: (id) => ({
        url: `/api/lecturers/sessions/${id}/finalise`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, id) => [
        "LecturerSessions",
        { type: "LecturerSession", id },
        { type: "AttendanceRoster", id },
        "StudentAttendanceDashboard",
        "StudentAttendanceHistory",
      ],
    }),
    cancelAttendanceSession: build.mutation<{ id: string; status: AttendanceSessionStatus }, string>({
      query: (id) => ({
        url: `/api/lecturers/sessions/${id}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["LecturerSessions"],
    }),
    getStudentAttendanceDashboard: build.query<StudentAttendanceDashboard, void>({
      query: () => "/api/students/attendance/dashboard",
      providesTags: ["StudentAttendanceDashboard"],
    }),
    getStudentAttendanceHistory: build.query<
      StudentAttendanceHistory,
      {
        offset: number;
        limit: number;
        status?: "present" | "absent";
        course_code?: string;
      }
    >({
      query: (params) => ({
        url: "/api/students/attendance/history",
        params,
      }),
      providesTags: ["StudentAttendanceHistory"],
    }),
    submitAttendanceCheckIn: build.mutation<
      {
        session_id: string;
        attendance_record_id: string;
        course_code: string;
        course_title: string;
        checked_in_at: string;
        already_checked_in: boolean;
      },
      { sessionId: string; code: string }
    >({
      query: ({ sessionId, code }) => ({
        url: `/api/students/sessions/${sessionId}/check-in`,
        method: "POST",
        body: { code },
      }),
      invalidatesTags: ["StudentAttendanceDashboard", "StudentAttendanceHistory"],
    }),
  }),
});

export const {
  useGetLecturerSessionsQuery,
  useGetLecturerSessionQuery,
  useGetAttendanceRosterQuery,
  useCreateAttendanceSessionMutation,
  useOpenAttendanceSessionMutation,
  useCloseAttendanceSessionMutation,
  useFinaliseAttendanceSessionMutation,
  useCancelAttendanceSessionMutation,
  useGetStudentAttendanceDashboardQuery,
  useGetStudentAttendanceHistoryQuery,
  useSubmitAttendanceCheckInMutation,
} = attendanceApi;
