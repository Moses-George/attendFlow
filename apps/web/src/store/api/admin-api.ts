import { authApi } from "@/features/auth/api/base-api";
import type {
  AdminProfile,
  AuthUser,
  LecturerProfile,
  StudentProfile,
  UserRole,
} from "@/features/auth/auth-types";

export type AdminUserListParams = {
  search?: string;
  role?: string;
  department_id?: string;
  is_active?: boolean;
};

export type CreateAdminUserPayload = {
  email: string;
  password: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  roles: UserRole[];
  student_profile?: Partial<StudentProfile> | null;
  lecturer_profile?: Partial<LecturerProfile> | null;
  admin_profile?: Partial<AdminProfile> | null;
};

export type UpdateAdminUserRolesPayload = {
  id: string;
  roles: UserRole[];
  student_profile?: Partial<StudentProfile> | null;
  lecturer_profile?: Partial<LecturerProfile> | null;
  admin_profile?: Partial<AdminProfile> | null;
  reason?: string;
};

export const adminApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminUsers: build.query<AuthUser[], AdminUserListParams | void>({
      query: (params) => ({
        url: "/api/admin/users",
        params: params || undefined,
      }),
      providesTags: ["AdminUsers"],
    }),
    createAdminUser: build.mutation<AuthUser, CreateAdminUserPayload>({
      query: (body) => ({
        url: "/api/admin/users",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminUsers", "ReferenceUsers"],
    }),
    updateAdminUserRoles: build.mutation<AuthUser, UpdateAdminUserRolesPayload>({
      query: ({ id, ...body }) => ({
        url: `/api/admin/users/${id}/roles`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminUsers", "ReferenceUsers"],
    }),
    updateAdminUserStatus: build.mutation<
      AuthUser,
      { id: string; is_active: boolean; reason?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/admin/users/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminUsers", "ReferenceUsers"],
    }),
  }),
});

export const {
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserRolesMutation,
  useUpdateAdminUserStatusMutation,
} = adminApi;
