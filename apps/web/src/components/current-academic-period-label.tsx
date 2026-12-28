"use client";

import { useGetCurrentAcademicPeriodQuery } from "@/store/api/reference-api";

export function CurrentAcademicPeriodLabel() {
  const { data: period, isError, isLoading } = useGetCurrentAcademicPeriodQuery();

  const label = period
    ? `${period.semester} · ${period.academic_year_label}`
    : isLoading
      ? "Loading academic period…"
      : isError
        ? "Academic period unavailable"
        : "No active academic period";

  return <>{label}</>;
}
