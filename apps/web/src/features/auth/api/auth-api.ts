import { authApi } from "./base-api";
import type {
  AuthResponse,
  AuthUser,
  ConsentType,
  UserRole,
} from "../auth-types";
import type { RegistrationOptionsJSON } from "../webauthn";

type SignInRequest = {
  email: string;
  password: string;
};

type RecoveryRequestResponse = {
  id: string;
  status: "pending";
  detail: string;
};

export const authEndpoints = authApi.injectEndpoints({
  endpoints: (build) => ({
    signIn: build.mutation<AuthResponse, SignInRequest>({
      query: (body) => ({ url: "/api/auth/", method: "POST", body }),
      invalidatesTags: ["Session"],
    }),
    getSession: build.query<AuthUser, void>({
      query: () => "/api/auth/me",
      providesTags: ["Session"],
    }),
    signOut: build.mutation<void, void>({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: ["Session"],
    }),
    selectWorkspace: build.mutation<AuthResponse, UserRole>({
      query: (role) => ({ url: "/api/auth/workspace", method: "POST", body: { role } }),
      invalidatesTags: ["Session"],
    }),
    requestPasswordReset: build.mutation<{ detail: string }, string>({
      query: (email) => ({
        url: "/api/auth/forgot-password",
        method: "POST",
        body: { email },
      }),
    }),
    resetPassword: build.mutation<{ detail: string }, { token: string; new_password: string }>({
      query: (body) => ({
        url: "/api/auth/reset-password",
        method: "POST",
        body,
      }),
    }),
    getRegistrationOptions: build.mutation<
      { challenge_id: string; options: RegistrationOptionsJSON },
      void
    >({
      query: () => ({
        url: "/api/students/webauthn/register/options",
        method: "POST",
      }),
    }),
    verifyRegistration: build.mutation<
      { detail: string; device_linked: boolean },
      { challenge_id: string; credential: Record<string, unknown> }
    >({
      query: (body) => ({
        url: "/api/students/webauthn/register/verify",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Session"],
    }),
    saveAttendanceConsent: build.mutation<
      { detail: string; student_setup_required: boolean },
      { consent_type: ConsentType; consent_version: string }
    >({
      query: (body) => ({
        url: "/api/students/consent",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Session"],
    }),
    requestDeviceReplacement: build.mutation<
      RecoveryRequestResponse,
      { reason?: string }
    >({
      query: (body) => ({
        url: "/api/students/device-recovery-requests",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useSignInMutation,
  useGetSessionQuery,
  useSignOutMutation,
  useSelectWorkspaceMutation,
  useRequestPasswordResetMutation,
  useResetPasswordMutation,
  useGetRegistrationOptionsMutation,
  useVerifyRegistrationMutation,
  useSaveAttendanceConsentMutation,
  useRequestDeviceReplacementMutation,
} = authEndpoints;
