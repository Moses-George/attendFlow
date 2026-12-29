import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { sessionCleared } from "../auth-slice";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  credentials: "include",
});

const publicEndpoints = new Set([
  "signIn",
  "requestPasswordReset",
  "resetPassword",
]);

const baseQueryWithSessionHandling: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401 && !publicEndpoints.has(api.endpoint)) {
    api.dispatch(sessionCleared());
    if (api.endpoint !== "getSession") {
      api.dispatch(authApi.util.resetApiState());
    }
  }
  return result;
};

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: baseQueryWithSessionHandling,
  tagTypes: [
    "Session",
    "Faculties",
    "Departments",
    "AcademicOverview",
    "AcademicYears",
    "AcademicPeriod",
    "Offerings",
    "Assignments",
    "ReferenceUsers",
    "AdminUsers",
    "RegistrationImports",
    "RegistrationPeriodSummary",
    "StudentRegistrations",
    "AdminAuditEvents",
    "StudentCourses",
    "LecturerDashboard",
    "LecturerSessions",
    "LecturerSession",
    "AttendanceRoster",
    "StudentAttendanceDashboard",
    "StudentAttendanceHistory",
  ],
  endpoints: () => ({}),
});
