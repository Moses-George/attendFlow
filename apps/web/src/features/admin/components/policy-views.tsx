"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminButton, AdminCard, AdminMetricCard, AdminNotice, AdminPageHeader } from "./admin-ui";
import { TrendLineChart } from "@/components/workspace-charts";
import { Select } from "@/components/ui/select";

const field =
  "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const label = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

export function PoliciesView() {
  const router = useRouter();
  const [reason, setReason] = useState("");
  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton href="/admin/audit" variant="secondary">
            View policy history
          </AdminButton>
        }
        description="CSC 401 · Policy v2.1 · Demo configuration—not a recommended default"
        eyebrow="Governance / Policies"
        title="Attendance policies"
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.85fr)]">
        <AdminCard description="Changes apply to future sessions only" title="Policy configuration">
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              router.push("/admin/policies/saved");
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>
                Attendance minimum
                <input className={field} defaultValue="75%" />
              </label>
              <label className={label}>
                Session window
                <input className={field} defaultValue="10 minutes" />
              </label>
            </div>
            <div className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              <span>Verification mode</span>
              <Select
                ariaLabel="Verification mode"
                defaultValue="Adaptive · Non-biometric route available"
                options={[
                  "Adaptive · Non-biometric route available",
                  "Code only",
                  "Random verification",
                ]}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>
                Step-up friction budget
                <input className={field} defaultValue="20% · Demo value" />
              </label>
              <label className={label}>
                Low-risk random audit
                <input className={field} defaultValue="3% · Demo value" />
              </label>
            </div>
            <div className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
              <span>Deferred / low-assurance records</span>
              <Select
                ariaLabel="Deferred / low-assurance records"
                defaultValue="Require lecturer review"
                options={["Require lecturer review", "Defer until recheck"]}
              />
            </div>
            <label className={label}>
              Reason for policy change *
              <input
                className={field}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain the need and expected impact…"
                value={reason}
              />
            </label>
            <AdminButton className="w-full" disabled={!reason.trim()} type="submit">
              Save policy for future sessions
            </AdminButton>
          </form>
        </AdminCard>

        <div className="grid gap-4">
          <AdminCard title="Never model-dependent">
            <ul className="m-0 grid list-none gap-2 p-0 text-[12px] text-[#3a5054]">
              {[
                "Registration eligibility",
                "Active session window",
                "Duplicate prevention",
                "Role permissions",
                "Finalised-record lock",
                "Append-only audit trail",
              ].map((item) => (
                <li className="flex items-center gap-2" key={item}>
                  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#ebf6f3] text-[#0d7c6e]">
                    <Check aria-hidden="true" size={10} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </AdminCard>
          <AdminNotice title="Threshold changes need simulation">
            Preview verification effort and detection trade-offs before changing band cut-offs.
          </AdminNotice>
          <AdminButton className="w-full" href="/admin/policies/simulator" variant="secondary">
            Open threshold simulator
            <ArrowRight aria-hidden="true" size={14} />
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

export function PolicySavedView() {
  return (
    <div>
      <AdminPageHeader
        description="The new policy applies to future sessions only. Open and finalised sessions are unchanged."
        eyebrow="Policy updated"
        title="Policy saved"
      />
      <AdminNotice className="mb-5" title="Local preview only">
        This confirmation illustrates the expected success state. No policy was written to the server.
      </AdminNotice>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminCard title="CSC 401 · Policy v2.2">
          <div className="grid gap-2.5">
            <SummaryField label="Effective" value="Next session opened by an assigned lecturer" />
            <SummaryField label="Attendance minimum" value="75%" />
            <SummaryField label="Verification" value="Adaptive · Code-only route available" />
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <AdminButton href="/admin/audit">View policy history</AdminButton>
            <AdminButton href="/admin/policies" variant="secondary">
              Back to policies
            </AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next">
          The reason and effective scope are recorded in the audit trail.
        </AdminNotice>
      </div>
    </div>
  );
}

export function ThresholdSimulatorView() {
  const [lowCutoff, setLowCutoff] = useState("0.25");
  const [highCutoff, setHighCutoff] = useState("0.65");
  const [auditShare, setAuditShare] = useState("3%");
  const [reason, setReason] = useState("");
  const [replayed, setReplayed] = useState(false);
  const [simulationSaved, setSimulationSaved] = useState(false);
  const cutoffGap = Math.max(0, Number(highCutoff) - Number(lowCutoff));
  const auditValue = Number.parseFloat(auditShare) || 0;
  const stepUp = `${Math.min(30, 14 + cutoffGap * 8 + auditValue * 0.6).toFixed(1)}%`;
  const detectionRate = `${Math.min(96, 56 + cutoffGap * 30 + auditValue * 1.2).toFixed(0)}%`;

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton disabled={!replayed} onClick={() => setSimulationSaved(true)} variant="secondary">
            Save simulation
          </AdminButton>
        }
        description="CSC 401 · Replay of stored feature snapshots · No production changes"
        eyebrow="Policies / Threshold simulator"
        title="Threshold simulator"
      />
      {simulationSaved ? (
        <p
          aria-live="polite"
          className="mb-5 rounded-xl border border-[#cde8df] bg-[#ecf8f3] px-4 py-2.5 text-[12px] font-medium text-[#0e6f56]"
          role="status"
        >
          Simulation saved to this local preview; no production settings changed.
        </p>
      ) : null}
      <AdminNotice className="mb-5" title="Simulated demo only">
        The values below illustrate how the simulator works. They do not establish detection gains or measured production performance.
      </AdminNotice>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,0.78fr)_minmax(0,1.55fr)]">
        <AdminCard title="Verification cut-offs">
          <div className="grid gap-4">
            <label className={label}>
              Low → Medium
              <input
                className={field}
                max="0.99"
                min="0"
                onChange={(event) => {
                  setLowCutoff(event.target.value);
                  setReplayed(false);
                  setSimulationSaved(false);
                }}
                step="0.01"
                type="number"
                value={lowCutoff}
              />
            </label>
            <label className={label}>
              Medium → High
              <input
                className={field}
                max="1"
                min="0.01"
                onChange={(event) => {
                  setHighCutoff(event.target.value);
                  setReplayed(false);
                  setSimulationSaved(false);
                }}
                step="0.01"
                type="number"
                value={highCutoff}
              />
            </label>
            <div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-[#eef2f1]">
                <span className="bg-[#4cb097]" style={{ width: `${Math.min(100, Number(lowCutoff) * 100)}%` }} />
                <span
                  className="bg-[#e8b45c]"
                  style={{ width: `${Math.max(0, (Number(highCutoff) - Number(lowCutoff)) * 100)}%` }}
                />
                <span className="flex-1 bg-[#dc7c86]" />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-[#5a6d70]">
                <span>Low</span>
                <span>Medium</span>
                <span>High</span>
              </div>
            </div>
            <label className={label}>
              Random audit share (%)
              <input
                className={field}
                max="100"
                min="0"
                onChange={(event) => {
                  setAuditShare(`${event.target.value}%`);
                  setReplayed(false);
                  setSimulationSaved(false);
                }}
                step="0.5"
                type="number"
                value={Number.parseFloat(auditShare)}
              />
            </label>
            <AdminButton
              className="w-full"
              disabled={Number(lowCutoff) >= Number(highCutoff)}
              onClick={() => setReplayed(true)}
            >
              Run replay simulation
            </AdminButton>
            {replayed ? (
              <p aria-live="polite" className="m-0 text-[11px] font-medium text-[#0d7c6e]">
                Replay updated from stored feature snapshots (demo).
              </p>
            ) : null}
            <label className={label}>
              Reason to apply *
              <input
                className={field}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Required before publishing…"
                value={reason}
              />
            </label>
            <AdminButton
              className="w-full"
              disabled={!reason.trim()}
              href="/admin/policies/saved"
              variant="secondary"
            >
              Apply to future sessions
            </AdminButton>
          </div>
        </AdminCard>

        <div className="grid gap-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <AdminMetricCard label="Step-up share" note="Within demo budget: 20%" value={replayed ? stepUp : "19.2%"} />
            <AdminMetricCard label="Detection rate" note="Simulated red-team attempts" value={replayed ? detectionRate : "78%"} />
          </div>
          <AdminCard
            description="Illustrative detection % · Increasing step-up share from 0 to 25%"
            title="Risk-based vs random step-up"
          >
            <TrendLineChart
              ariaLabel="Illustrative detection comparison chart"
              labels={["0%", "5%", "10%", "15%", "20%", "25%"]}
              maxY={100}
              primary={[0, 35, 52, 67, 78, 84]}
              primaryLabel="Risk-based"
              secondary={[0, 8, 16, 25, 34, 43]}
              secondaryLabel="Random at equal friction"
            />
          </AdminCard>
          <p className="m-0 text-[11px] leading-relaxed text-[#78898c]">
            10,000 simulated snapshots · Active <span className="font-mono">risk-v1.3</span> · <span className="font-mono">fs-v2</span> · Publishing changes verification effort only; hard eligibility gates remain exact.
          </p>
        </div>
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
