"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AdminButton, AdminCard, AdminDialog, AdminMetricCard, AdminNotice, AdminPageHeader, AdminTable } from "./admin-ui";
import { modelVersions } from "../data/demo-data";

const inputClass = "min-h-[42px] w-full rounded-lg border border-[#d4e2e3] bg-white px-3 text-xs text-[#45666d] outline-none focus:border-[#008577] focus:ring-2 focus:ring-[#008577]/10";
const labelClass = "grid gap-1.5 text-[11px] font-semibold text-[#173b3f]";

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
    setModels((current) => [{
      model: `${modelName} · ${version}`,
      status: "Candidate",
      metrics: "Not evaluated",
      data: dataset || "Evaluation evidence required",
    }, ...current]);
    setShowRegistration(false);
    setRegistrationError("");
  }

  return (
    <div>
      <AdminPageHeader eyebrow="AI governance" title="Models with a paper trail" description="Versioned artifacts, reproducible decisions, and controlled releases." action={<AdminButton onClick={() => { setRegistrationError(""); setShowRegistration(true); }}>Register model version</AdminButton>} />
      <AdminNotice className="mb-6" title="All metrics on this canvas are illustrative">
        Simulated demo data—not measured performance. A real release requires frozen-test evidence, fairness review, a named reviewer, and approval.
      </AdminNotice>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminMetricCard label="Active model families" value="5" note="Risk · Perception · Graph · Early warning" />
        <AdminMetricCard label="In shadow" value="1" note="No effect on student decisions" />
        <AdminMetricCard label="Awaiting approval" value="1" note="Candidate release gate" />
      </div>
      <AdminCard title="Version registry" className="mb-5">
        <AdminTable headers={["Model / version", "Status", "Key demo metrics", "Data / features", "Action"]} rows={models.map((model, index) => [
          model.model,
          <span className="inline-flex items-center gap-1.5" key="status"><span className={`size-2 rounded-full ${model.status === "Active" ? "bg-[#2c8b6d]" : model.status === "Shadow" ? "bg-[#487aa1]" : "bg-[#c58a38]"}`} />{model.status}</span>,
          model.metrics,
          model.data,
          <Link className="whitespace-nowrap font-medium text-[#008577] hover:underline" href={index === 1 ? "/admin/models/risk-v1.4" : "/admin/models/risk-v1.4"} key="action">{index === 1 ? "Compare" : "Model card"} <ArrowRight aria-hidden="true" className="inline" size={12} /></Link>,
        ])} />
        <div className="mt-4 text-[10px] text-[#6e8589]">Showing {models.length} records · Demo dataset</div>
      </AdminCard>
      <p className="m-0 text-xs text-[#617a80]">Lifecycle: Candidate <ArrowRight aria-hidden="true" className="inline" size={12} /> Shadow <ArrowRight aria-hidden="true" className="inline" size={12} /> Canary <ArrowRight aria-hidden="true" className="inline" size={12} /> Active <ArrowRight aria-hidden="true" className="inline" size={12} /> Retired</p>
      <AdminDialog description="Register the version and point to its evaluation artifact. Metrics and approvals still need to be verified." onClose={() => setShowRegistration(false)} open={showRegistration} title="Register model version">
        <form className="grid gap-4" key={showRegistration ? "open" : "closed"} onSubmit={registerModel}>
          <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Model family<input autoFocus className={inputClass} name="model" placeholder="e.g. Presence risk" required /></label><label className={labelClass}>Version<input className={inputClass} name="version" placeholder="e.g. risk-v1.5" required /></label></div>
          <label className={labelClass}>Evaluation dataset and feature set<input className={inputClass} name="dataset" placeholder="e.g. sim-2026-12 · fs-v2" required /></label>
          <AdminNotice title="Candidate release">A new version starts as a candidate with no metrics or release approval. Registration is local to this preview.</AdminNotice>
          {registrationError ? <p className="m-0 text-xs font-medium text-[#a43c3c]" role="alert">{registrationError}</p> : null}
          <div className="flex justify-end gap-2 border-t border-[#e9efed] pt-4"><AdminButton onClick={() => setShowRegistration(false)} variant="secondary">Cancel</AdminButton><AdminButton type="submit">Register candidate</AdminButton></div>
        </form>
      </AdminDialog>
    </div>
  );
}

export function ModelCardView() {
  const [compareOpen, setCompareOpen] = useState(false);
  return (
    <div>
      <AdminPageHeader eyebrow="Model registry / risk-v1.4" title="Presence-risk model card" description="Shadow · Owner: ML lead · Feature set fs-v2 · Demo artifact" action={<AdminButton onClick={() => setCompareOpen(true)} variant="primary">Compare with active</AdminButton>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(315px,0.72fr)]">
        <div className="grid gap-4">
          <AdminCard title="What this model decides">
            <p className="m-0 text-sm leading-relaxed text-[#607a80]">Estimates whether an attendance attempt needs extra verification. It never determines registration eligibility, changes a finalised record, or imposes a penalty.</p>
            <h3 className="mb-2 mt-4 text-sm font-semibold text-[#173e43]">Training and evaluation provenance</h3>
            <p className="m-0 text-xs leading-relaxed text-[#607a80]">Dataset: sim-2026-12 · Hash: 6a81c2…9e4d<br />Grouped course / scenario-family test split<br />Calibration: isotonic, held-out set<br />Results below are simulated examples, not pilot evidence.</p>
          </AdminCard>
          <AdminCard title="Illustrative release gates">
            <AdminTable headers={["Gate", "Candidate", "Demo result"]} rows={[
              ["Discrimination vs active", "AUROC .93 vs .91", <span className="text-[#008577]" key="pass">Pass</span>],
              ["Calibration error", "ECE .024 · Limit .030", <span className="text-[#008577]" key="pass">Pass</span>],
              ["Step-up rate", "19.2% · Budget 20%", <span className="text-[#008577]" key="pass">Pass</span>],
              ["Fairness / latency", "Review required", <span className="text-[#008577]" key="pending">Pending</span>],
            ]} />
            <div className="mt-3 text-[10px] text-[#6e8589]">Showing 4 release gates · Demo dataset</div>
          </AdminCard>
        </div>
        <div className="grid gap-4">
          <AdminCard title="Shadow → Canary">
            <p className="mb-4 text-xs leading-relaxed text-[#607a80]">Shadow scoring does not change verification effort. Complete the remaining review before canary rollout.</p>
            <form className="grid gap-3" onSubmit={(event) => event.preventDefault()}>
              <label className={labelClass}>Named reviewer *<select className={inputClass} defaultValue=""><option value="">Select approved reviewer</option><option>Model governance reviewer</option></select></label>
              <label className={labelClass}>Promotion reason *<input className={inputClass} placeholder="Document the evidence and course scope…" /></label>
              <AdminButton className="w-full" href="/admin/models/canary-approval">Request canary approval</AdminButton>
              <AdminButton className="w-full" href="/admin/models/rollback-confirmation" variant="secondary">Roll back to previous model</AdminButton>
            </form>
            <p className="mb-0 mt-3 text-[11px] leading-relaxed text-[#6a8388]">Promote and roll back both require a written reason and append an audit event.</p>
          </AdminCard>
          <AdminNotice className="border-[#f1dfbc] bg-[#fff3dc] text-[#8d5c18]" title="Known limits">
            Device, lighting, and network shifts may affect calibration. Monitor friction by condition. Demographics and attendance rate are excluded from presence-risk features.
          </AdminNotice>
        </div>
      </div>
      <AdminDialog description="Side-by-side illustrative evaluation results for the active and shadow versions." onClose={() => setCompareOpen(false)} open={compareOpen} title="Compare with active model">
        <div className="grid gap-3 sm:grid-cols-3">
          <CompareMetric label="Model" active="risk-v1.3 · Active" candidate="risk-v1.4 · Shadow" />
          <CompareMetric label="AUROC" active=".91" candidate=".93" />
          <CompareMetric label="Calibration error" active=".028" candidate=".024" />
          <CompareMetric label="Step-up share" active="18.7%" candidate="19.2%" />
          <CompareMetric label="Release effect" active="Current decisions" candidate="No effect · Shadow" />
        </div>
        <p className="mb-0 mt-4 text-[11px] text-[#718186]">Illustrative data only; this comparison does not approve or promote a model.</p>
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
      <AdminPageHeader eyebrow="Release approval" title="Canary approval" description="Approve this candidate only after the release checks and named reviewer sign-off are complete." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="risk-v1.4 · Shadow to canary">
          <div className="grid gap-3">
            <SummaryField label="Scope" value="CSC 401 only · Selected canary offering" />
            <SummaryField label="Release evidence" value="Fairness / latency review still pending" />
            <SummaryField label="Reason for promotion *" value="Add the release rationale and reviewed evidence" />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <AdminButton href="/admin/models/risk-v1.4">Review pending release gates</AdminButton>
            <AdminButton href="/admin/models/risk-v1.4" variant="secondary">Back to model card</AdminButton>
          </div>
        </AdminCard>
        <AdminNotice className="border-[#f1dfbc] bg-[#fff2d9] text-[#865710]" title="What happens next">
          Approval is blocked until all required gates and sign-off are recorded. No production setting has changed.
          <p className="mb-0 mt-2 text-[9px] font-bold uppercase text-[#008577]">Demo workspace</p>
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
      <AdminPageHeader eyebrow="Model rollback" title="Rollback confirmation" description="Switch from the active model to the previous approved version without changing existing records." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="Confirm rollback">
          <div className="grid gap-3">
            <SummaryField label="Active" value="risk-v1.3" />
            <SummaryField label="Restore" value="risk-v1.2 · Previously approved" />
            <label className={labelClass}>Reason for rollback *<input className={inputClass} onChange={(event) => setReason(event.target.value)} value={reason} /></label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <AdminButton disabled={!reason.trim()} onClick={() => router.push("/admin/models/rollback-complete")}>Confirm rollback</AdminButton>
            <AdminButton href="/admin/models/risk-v1.4" variant="secondary">Keep active version</AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next">
          This affects new verification decisions only. Original attempts keep their model version and reasons.
          <p className="mb-0 mt-2 text-[9px] font-bold uppercase text-[#008577]">Demo workspace</p>
        </AdminNotice>
      </div>
    </div>
  );
}

function RollbackCompleteView() {
  return (
    <div>
      <AdminPageHeader eyebrow="Previous version restored" title="Rollback complete" description="New verification decisions use the restored version. Existing decisions remain replayable." />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="risk-v1.2 · Active">
          <div className="grid gap-3">
            <SummaryField label="Restored from" value="risk-v1.3" />
            <SummaryField label="Reload status" value="Workers acknowledged the update" />
            <SummaryField label="Audit" value="Promotion history and reason retained" />
          </div>
          <div className="mt-4 flex flex-wrap gap-3"><AdminButton href="/admin/models">Open model registry</AdminButton><AdminButton href="/admin/fairness" variant="secondary">Check monitoring</AdminButton></div>
        </AdminCard>
        <AdminNotice title="What happens next">Eligibility, duplicates, and finalised records remain governed by the fixed rules.<p className="mb-0 mt-2 text-[9px] font-bold uppercase text-[#008577]">Demo workspace</p></AdminNotice>
      </div>
    </div>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-[#f0f5f5] px-3 py-3.5"><p className="m-0 text-[11px] font-semibold text-[#59757a]">{label}</p><p className="mb-0 mt-1 text-xs text-[#1e4349]">{value}</p></div>;
}

function CompareMetric({ label, active, candidate }: { label: string; active: string; candidate: string }) {
  return <div className="rounded-xl border border-[#e4ece9] bg-[#f8faf9] p-3"><p className="m-0 text-[10px] font-semibold uppercase tracking-wide text-[#708286]">{label}</p><p className="mb-0 mt-3 text-xs text-[#557074]">Active <span className="font-semibold text-[#24464b]">{active}</span></p><p className="mb-0 mt-1.5 text-xs text-[#557074]">Candidate <span className="font-semibold text-[#087b70]">{candidate}</span></p></div>;
}
