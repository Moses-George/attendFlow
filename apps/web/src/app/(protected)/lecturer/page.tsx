"use client";

import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { OverviewView } from "@/features/lecturer/components/overview-view";
import { withAuth } from "@/guards/with-auth";

function LecturerDashboard() {
  const { data: user } = useGetSessionQuery();
  const lecturerName = [
    user?.lecturer_profile?.academic_title,
    user?.first_name,
    user?.last_name,
  ].filter(Boolean).join(" ");
  return <OverviewView lecturerName={lecturerName || "Lecturer"} />;
}

const GuardedLecturerDashboard = withAuth(LecturerDashboard, { roles: ["lecturer"] });

export default function LecturerDashboardPage() {
  return <GuardedLecturerDashboard />;
}
