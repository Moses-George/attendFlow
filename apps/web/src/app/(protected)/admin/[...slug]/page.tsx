import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  CourseOfferingsView,
  LecturerAssignmentsView,
  UsersRolesView,
} from "@/features/admin/components/academic-views";
import { AdminImportView } from "@/features/admin/components/admin-import-view";
import { RegistrationOverviewView } from "@/features/admin/components/registration-overview-view";
import { isAdminImportRoute } from "@/features/admin/components/admin-import-routes";
import {
  PoliciesView,
  PolicySavedView,
  ThresholdSimulatorView,
} from "@/features/admin/components/policy-views";
import {
  ModelCardView,
  ModelRegistryView,
  ModelWorkflowView,
} from "@/features/admin/components/model-views";
import {
  AuditView,
  FairnessView,
  PrivacyView,
  SystemHealthView,
} from "@/features/admin/components/operations-views";

export default async function AdminSubPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const route = slug.join("/");

  switch (route) {
    case "offerings":
      return <CourseOfferingsView />;
    case "assignments":
      return (
        <Suspense fallback={<div className="py-12 text-center text-[13px] text-[#78898c]">Loading assignments…</div>}>
          <LecturerAssignmentsView />
        </Suspense>
      );
    case "imports":
      return <AdminImportView />;
    case "registrations":
      return <RegistrationOverviewView />;
    case "imports/map":
    case "imports/validate":
    case "imports/preview":
    case "imports/confirm":
      return <AdminImportView state={slug[1]} />;
    case "users":
      return <UsersRolesView />;
    case "policies":
      return <PoliciesView />;
    case "policies/simulator":
      return <ThresholdSimulatorView />;
    case "policies/saved":
      return <PolicySavedView />;
    case "models":
      return <ModelRegistryView />;
    case "models/risk-v1.4":
      return <ModelCardView />;
    case "models/canary-approval":
    case "models/rollback-confirmation":
    case "models/rollback-complete":
      return <ModelWorkflowView state={slug[1]} />;
    case "fairness":
      return <FairnessView />;
    case "audit":
      return <AuditView />;
    case "privacy":
      return <PrivacyView />;
    case "health":
      return <SystemHealthView />;
    default:
      if (slug[0] === "imports" && slug.length === 2 && isAdminImportRoute(slug[1])) {
        return <AdminImportView state={slug[1]} />;
      }
      return notFound();
  }
}

