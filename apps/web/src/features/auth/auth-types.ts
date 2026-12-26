export type UserRole = "student" | "lecturer" | "admin";
export type StudentSetupStep = "device" | "consent" | "camera";
export type AuthNextStep = "student_setup" | "workspace_selection" | "dashboard";
export type ConsentType = "class_code_only" | "optional_face";

export type StudentProfile = {
  matric_number: string | null;
  department: string | null;
  programme: string | null;
  study_level: string | null;
  admission_year: number | null;
};

export type LecturerProfile = {
  staff_number: string | null;
  department: string | null;
  academic_title: string | null;
  office_location: string | null;
};

export type AdminProfile = {
  staff_number: string | null;
  department: string | null;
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
