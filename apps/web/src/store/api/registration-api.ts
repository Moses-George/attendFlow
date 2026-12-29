import { authApi } from "@/features/auth/api/base-api";

export type RegistrationImportRow = {
  row_number: number;
  matric_number: string;
  course_code: string;
  outcome: "ready" | "error" | "already_registered" | "duplicate_in_file";
  issue: string | null;
};

export type RegistrationImportPreview = {
  id: string;
  file_name: string;
  academic_year_label: string;
  semester: string;
  total_rows: number;
  ready_rows: number;
  error_rows: number;
  rows: RegistrationImportRow[];
};

export type RegistrationImportBatch = {
  id: string;
  file_name: string;
  academic_year_label: string;
  semester: string;
  status: string;
  total_rows: number;
  ready_rows: number;
  error_rows: number;
  created_registrations: number;
  created_at: string | null;
};

export type RegisteredStudentSummary = {
  id: string;
  matric_number: string | null;
  student_name: string;
  department: string | null;
  registration_count: number;
  course_codes: string[];
};

export type RegistrationPeriodSummary = {
  academic_year_label: string;
  semester: string;
  total_registrations: number;
  registered_students: number;
  courses_with_registrations: number;
  active_courses: number;
  students: RegisteredStudentSummary[];
  offset: number;
  limit: number;
};

export type RegistrationOverviewStudent = {
  id: string;
  matric_number: string | null;
  student_name: string;
  department: string | null;
  semester_1_registrations: number;
  semester_2_registrations: number;
  total_credits: number;
};

export type RegistrationOverview = {
  academic_year_label: string;
  semester_filter: "All" | "Semester 1" | "Semester 2";
  total_registrations: number;
  registered_students: number;
  courses_with_registrations: number;
  active_courses: number;
  matching_students: number;
  students: RegistrationOverviewStudent[];
  offset: number;
  limit: number;
};

export type RegistrationCourseDetail = {
  code: string;
  title: string;
  department_name: string;
  level: string;
  credit_units: number;
  registered_at: string | null;
};

export type RegistrationStudentDetail = {
  id: string;
  matric_number: string | null;
  student_name: string;
  department: string | null;
  faculty: string | null;
  programme: string | null;
  entry_academic_session: string | null;
  programme_duration_years: number | null;
  level_in_selected_year: string | null;
  expected_graduation_session: string | null;
  academic_year_label: string;
  semester_1_courses: RegistrationCourseDetail[];
  semester_2_courses: RegistrationCourseDetail[];
  semester_1_credits: number;
  semester_2_credits: number;
  total_credits: number;
};

export type StudentCourse = {
  id: string;
  course_offering_id: string;
  code: string;
  title: string;
  department_name: string;
  academic_year_label: string;
  semester: string;
};

export const registrationApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    previewRegistrationImport: build.mutation<
      RegistrationImportPreview,
      {
        academic_period_id: string;
        file_name: string;
        file_content: string;
        content_encoding: "utf-8" | "base64";
      }
    >({
      query: (body) => ({
        url: "/api/admin/registration-imports/preview",
        method: "POST",
        body,
      }),
      invalidatesTags: ["RegistrationImports"],
    }),
    commitRegistrationImport: build.mutation<
      { id: string; status: "committed"; created_registrations: number; skipped_rows: number },
      string
    >({
      query: (batchId) => ({
        url: `/api/admin/registration-imports/${batchId}/commit`,
        method: "POST",
      }),
      invalidatesTags: [
        "RegistrationImports",
        "RegistrationPeriodSummary",
        "StudentRegistrations",
        "StudentCourses",
        "LecturerDashboard",
      ],
    }),
    getRegistrationImports: build.query<RegistrationImportBatch[], void>({
      query: () => "/api/admin/registration-imports",
      providesTags: ["RegistrationImports"],
    }),
    getRegistrationPeriodSummary: build.query<
      RegistrationPeriodSummary,
      { academic_period_id: string; offset: number; limit: number }
    >({
      query: ({ academic_period_id, offset, limit }) => ({
        url: "/api/admin/registration-imports/period-summary",
        params: { academic_period_id, offset, limit },
      }),
      providesTags: ["RegistrationPeriodSummary"],
    }),
    getRegistrationOverview: build.query<
      RegistrationOverview,
      {
        academic_year_id: string;
        semester: "All" | "Semester 1" | "Semester 2";
        search: string;
        offset: number;
        limit: number;
      }
    >({
      query: (params) => ({
        url: "/api/admin/registrations/overview",
        params,
      }),
      providesTags: ["StudentRegistrations"],
    }),
    getStudentRegistrationDetails: build.query<
      RegistrationStudentDetail,
      { student_id: string; academic_year_id: string }
    >({
      query: ({ student_id, academic_year_id }) => ({
        url: `/api/admin/registrations/students/${student_id}`,
        params: { academic_year_id },
      }),
      providesTags: ["StudentRegistrations"],
    }),
    getMyRegisteredCourses: build.query<StudentCourse[], void>({
      query: () => "/api/students/courses",
      providesTags: ["StudentCourses"],
    }),
  }),
});

export const {
  usePreviewRegistrationImportMutation,
  useCommitRegistrationImportMutation,
  useGetRegistrationImportsQuery,
  useGetRegistrationPeriodSummaryQuery,
  useGetRegistrationOverviewQuery,
  useGetStudentRegistrationDetailsQuery,
  useGetMyRegisteredCoursesQuery,
} = registrationApi;
