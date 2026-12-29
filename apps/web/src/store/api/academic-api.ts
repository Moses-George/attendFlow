import { authApi } from "@/features/auth/api/base-api";
import type {
  AcademicPeriodItem,
  AcademicYearItem,
  FacultyItem,
} from "./reference-api";

export type AcademicOverview = {
  faculties_count: number;
  departments_count: number;
  academic_years_count: number;
  active_offerings_count: number;
  faculties: FacultyItem[];
  academic_years: AcademicYearItem[];
  current_period: AcademicPeriodItem | null;
};

export type CourseOfferingAssignmentBrief = {
  id: string;
  lecturer_id: string;
  lecturer_name: string;
  role: string;
};

export type CourseOfferingItem = {
  id: string;
  department_id: string;
  department_name: string;
  department_code: string;
  faculty_id: string;
  faculty_name: string;
  academic_period_id: string;
  academic_year_id: string;
  academic_year_label: string;
  semester: string;
  code: string;
  title: string;
  level: string;
  credit_units: number;
  status: "active" | "archived";
  assignments: CourseOfferingAssignmentBrief[];
  created_at: string | null;
};

export type LecturerAssignmentItem = {
  id: string;
  course_offering_id: string;
  course_code: string;
  course_title: string;
  department_id: string;
  department_name: string;
  academic_period_id: string;
  academic_year_label: string;
  semester: string;
  lecturer_id: string;
  lecturer_name: string;
  lecturer_email: string;
  role: "Lead lecturer" | "Co-lecturer" | "Teaching assistant";
  reason: string | null;
  is_active: boolean;
  assigned_by_name: string | null;
  revoked_by_name: string | null;
  revoked_at: string | null;
  updated_at: string | null;
  created_at: string | null;
};

export type LecturerAssignmentCarryForwardResult = {
  academic_year_label: string;
  copied_offerings: number;
  copied_assignments: number;
  skipped: {
    course_offering_id: string;
    course_code: string;
    reason: string;
  }[];
};

export const academicApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getAcademicOverview: build.query<AcademicOverview, void>({
      query: () => "/api/academic/overview",
      providesTags: ["AcademicOverview", "AcademicYears", "AcademicPeriod", "Faculties", "Offerings"],
    }),
    createAcademicYear: build.mutation<
      AcademicYearItem,
      { label: string; start_date?: string; end_date?: string; is_current?: boolean }
    >({
      query: (body) => ({
        url: "/api/academic/years",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AcademicYears", "AcademicOverview"],
    }),
    saveCurrentAcademicPeriod: build.mutation<
      AcademicPeriodItem,
      {
        academic_year_id: string;
        semester: "Semester 1" | "Semester 2";
        start_date: string;
        end_date: string;
        registration_open: boolean;
      }
    >({
      query: (body) => ({
        url: "/api/academic/periods/current",
        method: "PUT",
        body,
      }),
      invalidatesTags: [
        "AcademicPeriod",
        "AcademicYears",
        "AcademicOverview",
        "Offerings",
        "LecturerDashboard",
      ],
    }),
    saveAcademicPeriod: build.mutation<
      AcademicPeriodItem,
      {
        academic_year_id: string;
        semester: "Semester 1" | "Semester 2";
        start_date: string;
        end_date: string;
        registration_open: boolean;
      }
    >({
      query: (body) => ({
        url: "/api/academic/periods",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AcademicPeriod", "AcademicYears", "AcademicOverview", "Offerings"],
    }),
    getAcademicPeriods: build.query<
      AcademicPeriodItem[],
      { academic_year_id?: string } | void
    >({
      query: (params) => ({
        url: "/api/academic/periods",
        params: params || undefined,
      }),
      providesTags: ["AcademicPeriod"],
    }),
    getCourseOfferings: build.query<
      CourseOfferingItem[],
      {
        department_id?: string;
        academic_year_id?: string;
        academic_period_id?: string;
        semester?: string;
        level?: string;
        status?: string;
        search?: string;
      } | void
    >({
      query: (params) => ({
        url: "/api/academic/offerings",
        params: params || undefined,
      }),
      providesTags: ["Offerings"],
    }),
    createCourseOffering: build.mutation<
      CourseOfferingItem,
      {
        department_id?: string;
        academic_period_id?: string;
        code: string;
        title: string;
        level: string;
        credit_units: number;
        lecturer_assignments?: {
          lecturer_id: string;
          role: "Lead lecturer" | "Co-lecturer" | "Teaching assistant";
        }[];
        lecturer_id?: string;
        assignment_role?: "Lead lecturer" | "Co-lecturer" | "Teaching assistant";
      }
    >({
      query: (body) => ({
        url: "/api/academic/offerings",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Offerings", "Assignments", "AcademicOverview", "LecturerDashboard"],
    }),
    updateCourseOffering: build.mutation<
      CourseOfferingItem,
      {
        id: string;
        title?: string;
        level?: string;
        credit_units?: number;
        status?: "active" | "archived";
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/academic/offerings/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Offerings", "LecturerDashboard"],
    }),
    deleteCourseOffering: build.mutation<void, string>({
      query: (id) => ({
        url: `/api/academic/offerings/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Offerings", "Assignments", "AcademicOverview", "LecturerDashboard"],
    }),
    getLecturerAssignments: build.query<
      LecturerAssignmentItem[],
      {
        course_offering_id?: string;
        department_id?: string;
        academic_year_id?: string;
        academic_period_id?: string;
        role?: string;
        search?: string;
        include_history?: boolean;
      } | void
    >({
      query: (params) => ({
        url: "/api/academic/assignments",
        params: params || undefined,
      }),
      providesTags: ["Assignments"],
    }),
    carryForwardLecturerAssignments: build.mutation<
      LecturerAssignmentCarryForwardResult,
      { course_offering_id?: string } | void
    >({
      query: (body) => ({
        url: "/api/academic/assignments/carry-forward",
        method: "POST",
        body: body || {},
      }),
      invalidatesTags: ["Assignments", "Offerings", "LecturerDashboard"],
    }),
    createLecturerAssignment: build.mutation<
      LecturerAssignmentItem,
      {
        course_offering_id: string;
        lecturer_id: string;
        role: "Lead lecturer" | "Co-lecturer" | "Teaching assistant";
        reason?: string;
      }
    >({
      query: (body) => ({
        url: "/api/academic/assignments",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Assignments", "Offerings", "LecturerDashboard"],
    }),
    updateLecturerAssignment: build.mutation<
      LecturerAssignmentItem,
      {
        id: string;
        lecturer_id?: string;
        role?: "Lead lecturer" | "Co-lecturer" | "Teaching assistant";
        reason?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/academic/assignments/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Assignments", "Offerings", "LecturerDashboard"],
    }),
    revokeLecturerAssignment: build.mutation<void, string>({
      query: (id) => ({
        url: `/api/academic/assignments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Assignments", "Offerings", "LecturerDashboard"],
    }),
  }),
});

export const {
  useGetAcademicOverviewQuery,
  useCreateAcademicYearMutation,
  useSaveAcademicPeriodMutation,
  useSaveCurrentAcademicPeriodMutation,
  useGetAcademicPeriodsQuery,
  useGetCourseOfferingsQuery,
  useCreateCourseOfferingMutation,
  useUpdateCourseOfferingMutation,
  useDeleteCourseOfferingMutation,
  useGetLecturerAssignmentsQuery,
  useCarryForwardLecturerAssignmentsMutation,
  useCreateLecturerAssignmentMutation,
  useUpdateLecturerAssignmentMutation,
  useRevokeLecturerAssignmentMutation,
} = academicApi;
