"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Cog, Eye, Plus, ShieldCheck } from "lucide-react";
import {
  AdminButton,
  AdminCard,
  AdminDialog,
  AdminMetricCard,
  AdminNotice,
  AdminPageHeader,
  AdminTable,
} from "./admin-ui";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { modelVersions } from "../data/demo-data";

const inputClass =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

export function ModelRegistryView() {
  const [models, setModels] = useState(modelVersions);
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationError, setRegistrationError] = useState("");

  function registerModel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const modelName = String(values.get("model") ?? "").trim();
    const version = String(values.get("version") ?? "").trim();
    const dataset = String(values.get("dataset") ?? "").trim();
    if (models.some((item) => item.model.toLowerCase() === `${modelName} · ${version}`.toLowerCase())) {
      setRegistrationError("This model version is already in the registry.");
      return;
    }
    setModels((current) => [
      {
        model: `${modelName} · ${version}`,
        status: "Candidate",
        metrics: "Not evaluated",
        data: dataset || "Evaluation evidence required",
      },
      ...current,
    ]);
    setShowRegistration(false);
    setRegistrationError("");
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton
            onClick={() => {
              setRegistrationError("");
              setShowRegistration(true);
            }}
          >
            <Plus aria-hidden="true" size={14} />
            Register version
          </AdminButton>
        }
        description="Versioned artifacts, reproducible decisions, and controlled releases."
        eyebrow="AI governance"
        title="Model registry"
      />
      <AdminNotice className="mb-5" title="All metrics on this canvas are illustrative">
        Simulated demo data—not measured performance. A real release requires frozen-test evidence, fairness review, a named reviewer, and approval.
      </AdminNotice>

      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard icon={<Cog size={15} />} label="Active model families" note="Risk · Perception · Graph · EW" value="5" />
        <AdminMetricCard icon={<Eye size={15} />} label="In shadow" note="No effect on student decisions" value="1" />
        <AdminMetricCard icon={<ShieldCheck size={15} />} label="Awaiting approval" note="Candidate release gate" value="1" />
      </div>

      <AdminCard className="mb-4" title="Version registry">
        <AdminTable
          headers={["Model / version", "Status", "Key demo metrics", "Data / features", "Action"]}
          rows={models.map((model, index) => [
            <span className="font-medium text-[#0f2426]" key="m">{model.model}</span>,
            <StatusBadge
              key="status"
              tone={
                model.status === "Active"
                  ? "success"
                  : model.status === "Shadow"
                    ? "info"
                    : "warning"
              }
            >
              {model.status}
            </StatusBadge>,
            <span className="font-mono text-[12px] text-[#3a5054]" key="met">{model.metrics}</span>,
            <span className="font-mono text-[11px] text-[#5a6d70]" key="data">{model.data}</span>,
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/admin/models/risk-v1.4"
              key="action"
            >
              {index === 1 ? "Compare" : "Model card"}
              <ArrowRight aria-hidden="true" size={12} />
            </Link>,
          ])}
        />
        <div className="mt-3 text-[11px] text-[#78898c]">Showing {models.length} records · Demo dataset</div>
      </AdminCard>

      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#5a6d70]">
        <span className="font-medium text-[#0f2426]">Lifecycle:</span>
        {["Candidate", "Shadow", "Canary", "Active", "Retired"].map((stage, i, arr) => (
          <span className="inline-flex items-center gap-1.5" key={stage}>
            <span className="rounded-md border border-[#e4e8e7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#3a5054]">
              {stage}
            </span>
            {i < arr.length - 1 ? <ArrowRight aria-hidden="true" className="text-[#9aa8aa]" size={11} /> : null}
          </span>
        ))}
      </div>

      <AdminDialog
        description="Register the version and point to its evaluation artifact. Metrics and approvals still need to be verified."
        onClose={() => setShowRegistration(false)}
        open={showRegistration}
        title="Register model version"
      >
        <form className="grid gap-4" key={showRegistration ? "open" : "closed"} onSubmit={registerModel}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Model family
              <input autoFocus className={inputClass} name="model" placeholder="e.g. Presence risk" required />
            </label>
            <label className={labelClass}>
              Version
              <input className={inputClass} name="version" placeholder="e.g. risk-v1.5" required />
            </label>
          </div>
          <label className={labelClass}>
            Evaluation dataset and feature set
            <input className={inputClass} name="dataset" placeholder="e.g. sim-2026-12 · fs-v2" required />
          </label>
          <AdminNotice title="Candidate release">
            A new version starts as a candidate with no metrics or release approval. Registration is local to this preview.
          </AdminNotice>
          {registrationError ? (
            <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
              {registrationError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-[#edf1f0] pt-4">
            <AdminButton onClick={() => setShowRegistration(false)} variant="secondary">
              Cancel
            </AdminButton>
            <AdminButton type="submit">Register candidate</AdminButton>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}

export function ModelCardView() {
  const [compareOpen, setCompareOpen] = useState(false);
  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={() => setCompareOpen(true)} variant="secondary">
            Compare with active
          </AdminButton>
        }
        description="Shadow · Owner: ML lead · Feature set fs-v2 · Demo artifact"
        eyebrow="Model registry / risk-v1.4"
        title="Presence-risk model card"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <div className="grid gap-4">
          <AdminCard title="What this model decides">
            <p className="m-0 text-[13px] leading-relaxed text-[#4f6366]">
              Estimates whether an attendance attempt needs extra verification. It never determines registration eligibility, changes a finalised record, or imposes a penalty.
            </p>
            <h3 className="mb-2 mt-4 text-[13px] font-semibold text-[#0f2426]">
              Training and evaluation provenance
            </h3>
            <p className="m-0 rounded-lg border border-[#edf1f0] bg-[#f8faf9] p-3 font-mono text-[11px] leading-relaxed text-[#4f6366]">
              Dataset: sim-2026-12 · Hash: 6a81c2…9e4d
              <br />
              Grouped course / scenario-family test split
              <br />
              Calibration: isotonic, held-out set
            </p>
          </AdminCard>
          <AdminCard title="Illustrative release gates">
            <AdminTable
              headers={["Gate", "Candidate", "Demo result"]}
              rows={[
                ["Discrimination vs active", <span className="font-mono text-[12px]" key="c">AUROC .93 vs .91</span>, <StatusBadge key="r" tone="success">Pass</StatusBadge>],
                ["Calibration error", <span className="font-mono text-[12px]" key="c">ECE .024 · Limit .030</span>, <StatusBadge key="r" tone="success">Pass</StatusBadge>],
                ["Step-up rate", <span className="font-mono text-[12px]" key="c">19.2% · Budget 20%</span>, <StatusBadge key="r" tone="success">Pass</StatusBadge>],
                ["Fairness / latency", "Review required", <StatusBadge key="r" tone="warning">Pending</StatusBadge>],
              ]}
            />
            <div className="mt-3 text-[11px] text-[#78898c]">Showing 4 release gates · Demo dataset</div>
          </AdminCard>
        </div>

        <div className="grid gap-4">
          <AdminCard description="Shadow scoring does not affect student decisions" title="Shadow → Canary">
            <form className="grid gap-3.5" onSubmit={(event) => event.preventDefault()}>
              <div className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
                <span>Named reviewer *</span>
                <Select
                  ariaLabel="Named reviewer"
                  options={["Model governance reviewer"]}
                  placeholder="Select approved reviewer"
                />
              </div>
              <label className={labelClass}>
                Promotion reason *
                <input className={inputClass} placeholder="Document the evidence and course scope…" />
              </label>
              <AdminButton className="w-full" href="/admin/models/canary-approval">
                Request canary approval
              </AdminButton>
              <AdminButton className="w-full" href="/admin/models/rollback-confirmation" variant="secondary">
                Roll back to previous model
              </AdminButton>
            </form>
            <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#78898c]">
              Promote and roll back both require a written reason and append an audit event.
            </p>
          </AdminCard>
          <AdminNotice title="Known limits" tone="amber">
            Device, lighting, and network shifts may affect calibration. Monitor friction by condition. Demographics and attendance rate are excluded from presence-risk features.
          </AdminNotice>
        </div>
      </div>

      <AdminDialog
        description="Side-by-side illustrative evaluation results for the active and shadow versions."
        onClose={() => setCompareOpen(false)}
        open={compareOpen}
        title="Compare with active model"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <CompareMetric active="risk-v1.3 · Active" candidate="risk-v1.4 · Shadow" label="Model" />
          <CompareMetric active=".91" candidate=".93" label="AUROC" />
          <CompareMetric active=".028" candidate=".024" label="Calibration error" />
          <CompareMetric active="18.7%" candidate="19.2%" label="Step-up share" />
          <CompareMetric active="Current decisions" candidate="No effect · Shadow" label="Release effect" />
        </div>
        <p className="mb-0 mt-4 text-[11px] text-[#78898c]">
          Illustrative data only; this comparison does not approve or promote a model.
        </p>
      </AdminDialog>
    </div>
  );
}

export function ModelWorkflowView({ state }: { state: string }) {
  if (state === "canary-approval") return <CanaryApprovalView />;
  if (state === "rollback-complete") return <RollbackCompleteView />;
  return <RollbackConfirmationView />;
}

function CanaryApprovalView() {
  return (
    <div>
      <AdminPageHeader
        description="Approve this candidate only after the release checks and named reviewer sign-off are complete."
        eyebrow="Release approval"
        title="Canary approval"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminCard title="risk-v1.4 · Shadow to canary">
          <div className="grid gap-2.5">
            <SummaryField label="Scope" value="CSC 401 only · Selected canary offering" />
            <SummaryField label="Release evidence" value="Fairness / latency review still pending" />
            <SummaryField label="Reason for promotion *" value="Add the release rationale and reviewed evidence" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <AdminButton href="/admin/models/risk-v1.4">Review pending release gates</AdminButton>
            <AdminButton href="/admin/models/risk-v1.4" variant="secondary">
              Back to model card
            </AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next" tone="amber">
          Approval is blocked until all required gates and sign-off are recorded. No production setting has changed.
        </AdminNotice>
      </div>
    </div>
  );
}

function RollbackConfirmationView() {
  const [reason, setReason] = useState("Step-up friction exceeded the reviewed budget.");
  const router = useRouter();
  return (
    <div>
      <AdminPageHeader
        description="Switch from the active model to the previous approved version without changing existing records."
        eyebrow="Model rollback"
        title="Rollback confirmation"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminCard title="Confirm rollback">
          <div className="grid gap-2.5">
            <SummaryField label="Active" value="risk-v1.3" />
            <SummaryField label="Restore" value="risk-v1.2 · Previously approved" />
            <label className={`${labelClass} mt-1`}>
              Reason for rollback *
              <input className={inputClass} onChange={(event) => setReason(event.target.value)} value={reason} />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <AdminButton disabled={!reason.trim()} onClick={() => router.push("/admin/models/rollback-complete")}>
              Confirm rollback
            </AdminButton>
            <AdminButton href="/admin/models/risk-v1.4" variant="secondary">
              Keep active version
            </AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next">
          This affects new verification decisions only. Original attempts keep their model version and reasons.
        </AdminNotice>
      </div>
    </div>
  );
}

function RollbackCompleteView() {
  return (
    <div>
      <AdminPageHeader
        description="New verification decisions use the restored version. Existing decisions remain replayable."
        eyebrow="Previous version restored"
        title="Rollback complete"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminCard title="risk-v1.2 · Active">
          <div className="grid gap-2.5">
            <SummaryField label="Restored from" value="risk-v1.3" />
            <SummaryField label="Reload status" value="Workers acknowledged the update" />
            <SummaryField label="Audit" value="Promotion history and reason retained" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <AdminButton href="/admin/models">Open model registry</AdminButton>
            <AdminButton href="/admin/fairness" variant="secondary">
              Check monitoring
            </AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next">
          Eligibility, duplicates, and finalised records remain governed by the fixed rules.
        </AdminNotice>
      </div>
    </div>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#edf1f0] bg-[#f8faf9] px-3.5 py-3">
      <p className="m-0 text-[11px] font-medium text-[#78898c]">{label}</p>
      <p className="mb-0 mt-0.5 text-[13px] font-medium text-[#0f2426]">{value}</p>
    </div>
  );
}

function CompareMetric({ label, active, candidate }: { label: string; active: string; candidate: string }) {
  return (
    <div className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3">
      <p className="m-0 text-[11px] font-medium text-[#78898c]">{label}</p>
      <p className="mb-0 mt-2 text-[12px] text-[#5a6d70]">
        Active <span className="font-semibold text-[#0f2426]">{active}</span>
      </p>
      <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">
        Candidate <span className="font-semibold text-[#0d7c6e]">{candidate}</span>
      </p>
    </div>
  );
}
