import type { StudentProfile } from "./auth-types";

export function getStudentAcademicStanding(
  profile: StudentProfile | null | undefined,
  currentAcademicSession: string | null | undefined,
) {
  const entryMatch = profile?.entry_academic_session?.match(/^(\d{4})\/(\d{4})$/);
  const currentMatch = currentAcademicSession?.match(/^(\d{4})\/(\d{4})$/);
  const duration = profile?.programme_duration_years;
  if (!entryMatch || !currentMatch) return null;

  const entryStart = Number(entryMatch[1]);
  const currentStart = Number(currentMatch[1]);
  if (Number(entryMatch[2]) !== entryStart + 1 || Number(currentMatch[2]) !== currentStart + 1) {
    return null;
  }

  const yearsElapsed = currentStart - entryStart;
  const expectedGraduationStart = duration ? entryStart + duration : null;
  return {
    currentLevel: yearsElapsed < 0 ? null : `${(yearsElapsed + 1) * 100} level`,
    expectedGraduationSession: expectedGraduationStart
      ? `${expectedGraduationStart}/${expectedGraduationStart + 1}`
      : null,
  };
}
