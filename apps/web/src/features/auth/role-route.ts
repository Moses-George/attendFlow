import type { UserRole } from "./auth-types";

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case "student":
      return "/student";
    case "lecturer":
      return "/lecturer";
    case "admin":
      return "/admin";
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
