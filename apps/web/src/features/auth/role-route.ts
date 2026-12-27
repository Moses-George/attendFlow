import type { UserRole } from "./auth-types";

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case "student":
      return "/student";
    case "lecturer":
      return "/lecturer";
    case "department_admin":
    case "school_admin":
      return "/admin";
    case "it_admin":
      return "/admin/health";
  }
}

export function getStudentSetupPath(
  step: "device" | "consent" | "camera" | null,
): string {
  switch (step) {
    case "consent":
      return "/student/setup/consent";
    case "camera":
      return "/student/setup/camera";
    case "device":
    default:
      return "/student/setup/device";
  }
}
