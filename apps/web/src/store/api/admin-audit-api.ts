import { authApi } from "@/features/auth/api/base-api";

export type AdminAuditEvent = {
  id: string;
  actor_name: string;
  actor_email: string;
  actor_role: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  action: string;
  resource: string;
  target_id: string | null;
  created_at: string | null;
};

export type AdminAuditPage = {
  events: AdminAuditEvent[];
  total_count: number;
  offset: number;
  limit: number;
};

export const adminAuditApi = authApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminAuditEvents: build.query<
      AdminAuditPage,
      {
        search: string;
        method: "All" | "POST" | "PUT" | "PATCH" | "DELETE";
        offset: number;
        limit: number;
      }
    >({
      query: ({ search, method, offset, limit }) => ({
        url: "/api/admin/audit-trail",
        params: {
          search: search || undefined,
          method: method === "All" ? undefined : method,
          offset,
          limit,
        },
      }),
      providesTags: ["AdminAuditEvents"],
    }),
  }),
});

export const { useGetAdminAuditEventsQuery } = adminAuditApi;
