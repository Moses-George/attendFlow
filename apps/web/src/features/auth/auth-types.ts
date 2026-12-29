export type AdminRole = "department_admin" | "school_admin" | "it_admin";
export const ADMIN_ROLES: AdminRole[] = [
  "department_admin",
  "school_admin",
  "it_admin",
];
export type UserRole = "student" | "lecturer" | AdminRole;

export function isAdminRole(role: string | null | undefined): role is AdminRole {
  return role === "department_admin" || role === "school_admin" || role === "it_admin";
}

export function getAdminRoleLabel(role: AdminRole): string {
  switch (role) {
    case "school_admin":
      return "School admin";
    case "it_admin":
      return "IT admin";
    case "department_admin":
    default:
      return "Department admin";
  }
}

export function getUserRoleLabel(role: UserRole): string {
  switch (role) {
    case "student":
      return "Student";
    case "lecturer":
      return "Lecturer";
    default:
      return getAdminRoleLabel(role);
  }
}
export type StudentSetupStep = "device" | "consent" | "camera";
export type AuthNextStep = "student_setup" | "workspace_selection" | "dashboard";
export type ConsentType = "class_code_only" | "optional_face";

export type StudentProfile = {
  matric_number: string | null;
  faculty: string | null;
  department: string | null;
  faculty_id: string | null;
  department_id: string | null;
  programme: string | null;
  entry_academic_session: string | null;
  programme_duration_years: number | null;
};

export type LecturerProfile = {
  staff_number: string | null;
  faculty: string | null;
  department: string | null;
  faculty_id: string | null;
  department_id: string | null;
  academic_title: string | null;
  office_location: string | null;
};

export type AdminProfile = {
  staff_number: string | null;
  faculty: string | null;
  department: string | null;
  faculty_id: string | null;
  department_id: string | null;
  job_title: string | null;
};

export type AuthUser = {
  id: string;
  email: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  student_profile: StudentProfile | null;
  lecturer_profile: LecturerProfile | null;
  admin_profile: AdminProfile | null;
  is_active: boolean;
  created_at: string;
  roles: UserRole[];
  active_role: UserRole | null;
  student_setup_required: boolean;
  student_setup_step: StudentSetupStep | null;
  device_linked: boolean;
  consent_type: ConsentType | null;
  face_setup_completed: boolean;
};

export type AuthResponse = {
  user: AuthUser;
  next_step: AuthNextStep;
};
