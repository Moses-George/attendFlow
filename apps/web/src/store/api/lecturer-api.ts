import { authApi } from "@/features/auth/api/base-api";

export type LecturerDashboardCourse = {
  id: string;
  code: string;
  title: string;
  department_name: string;
  level: string;
  credit_units: number;
  role: string;
  registered_students: number;
  course_registrations: number;
};

export type LecturerDashboard = {
  academic_year_label: string | null;
  semester: string | null;
  period_start_date: string | null;
  period_end_date: string | null;
  courses_count: number;
  registered_students_count: number;
  course_registrations_count: number;
  courses: LecturerDashboardCourse[];
};

export const lecturerApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getLecturerDashboard: build.query<LecturerDashboard, void>({
      query: () => "/api/lecturers/dashboard",
      providesTags: ["LecturerDashboard"],
    }),
  }),
});

export const { useGetLecturerDashboardQuery } = lecturerApi;
