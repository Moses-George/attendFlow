import { authApi } from "@/features/auth/api/base-api";

export type DepartmentSummary = {
  id: string;
  faculty_id: string;
  name: string;
  slug: string;
  code: string;
  description: string | null;
  is_active: boolean;
};

export type DepartmentItem = DepartmentSummary & {
  faculty_name: string | null;
  faculty_code: string | null;
};

export type FacultyItem = {
  id: string;
  name: string;
  slug: string;
  code: string;
  description: string | null;
  is_active: boolean;
  department_count: number;
  departments: DepartmentSummary[];
};

export type AcademicYearItem = {
  id: string;
  label: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  created_at: string | null;
};

export type AcademicPeriodItem = {
  id: string;
  academic_year_id: string;
  academic_year_label: string;
  semester: string;
  start_date: string;
  end_date: string;
  registration_open: boolean;
  is_active: boolean;
};

export type ReferenceLecturer = {
  id: string;
  email: string;
  full_name: string;
  academic_title: string | null;
  staff_number: string | null;
  faculty: string | null;
  faculty_id: string | null;
  department: string | null;
  department_id: string | null;
  office_location: string | null;
};

export type ReferenceAdmin = {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
  staff_number: string | null;
  job_title: string | null;
  faculty: string | null;
  faculty_id: string | null;
  department: string | null;
  department_id: string | null;
};

export const referenceApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getFaculties: build.query<FacultyItem[], void>({
      query: () => "/api/reference/faculties",
      providesTags: ["Faculties"],
    }),
    getDepartments: build.query<DepartmentItem[], { faculty_id?: string } | void>({
      query: (params) => ({
        url: "/api/reference/departments",
        params: params || undefined,
      }),
      providesTags: ["Departments"],
    }),
    getLecturers: build.query<
      ReferenceLecturer[],
      { department_id?: string; faculty_id?: string; search?: string } | void
    >({
      query: (params) => ({
        url: "/api/reference/lecturers",
        params: params || undefined,
      }),
      providesTags: ["ReferenceUsers"],
    }),
    getAllAdmins: build.query<ReferenceAdmin[], void>({
      query: () => "/api/reference/admins",
      providesTags: ["ReferenceUsers"],
    }),
    getDepartmentAdmins: build.query<ReferenceAdmin[], { department_id?: string } | void>({
      query: (params) => ({
        url: "/api/reference/admins/department",
        params: params || undefined,
      }),
      providesTags: ["ReferenceUsers"],
    }),
    getItAdmins: build.query<ReferenceAdmin[], void>({
      query: () => "/api/reference/admins/it",
      providesTags: ["ReferenceUsers"],
    }),
    getAcademicYears: build.query<AcademicYearItem[], void>({
      query: () => "/api/reference/academic-years",
      providesTags: ["AcademicYears"],
    }),
    getCurrentAcademicPeriod: build.query<AcademicPeriodItem | null, void>({
      query: () => "/api/reference/academic-period/current",
      providesTags: ["AcademicPeriod"],
    }),
  }),
});

export const {
  useGetFacultiesQuery,
  useGetDepartmentsQuery,
  useGetLecturersQuery,
  useGetAllAdminsQuery,
  useGetDepartmentAdminsQuery,
  useGetItAdminsQuery,
  useGetAcademicYearsQuery,
  useGetCurrentAcademicPeriodQuery,
} = referenceApi;
