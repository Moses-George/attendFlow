"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminButton, AdminCard, AdminMetricCard, AdminNotice, AdminPageHeader } from "./admin-ui";

const field = "min-h-[42px] w-full rounded-lg border border-[#d4e2e3] bg-white px-3 text-xs text-[#45666d] outline-none focus:border-[#008577] focus:ring-2 focus:ring-[#008577]/10";
const label = "grid gap-1.5 text-[11px] font-semibold text-[#173b3f]";

export function PoliciesView() {
  const router = useRouter();
  const [reason, setReason] = useState("");
  return (
    <div>
      <AdminPageHeader
        eyebrow="Governance / Policies"
        title="Clear rules. Proportionate checks."
        description="CSC 401 · Policy v2.1 · Demo configuration—not a recommended default"
        action={<AdminButton href="/admin/audit" variant="primary">View policy history</AdminButton>}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.82fr)]">
        <AdminCard>
          <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); router.push("/admin/policies/saved"); }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>Attendance minimum<input className={field} defaultValue="75%" /></label>
              <label className={label}>Session window<input className={field} defaultValue="10 minutes" /></label>
            </div>
            <label className={label}>Verification mode<select className={field} defaultValue="Adaptive · Non-biometric route available"><option>Adaptive · Non-biometric route available</option><option>Code only</option><option>Random verification</option></select></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>Step-up friction budget<input className={field} defaultValue="20% · Demo value" /></label>
              <label className={label}>Low-risk random audit<input className={field} defaultValue="3% · Demo value" /></label>
            </div>
            <label className={label}>Deferred / low-assurance records<select className={field} defaultValue="Require lecturer review"><option>Require lecturer review</option><option>Defer until recheck</option></select></label>
            <label className={label}>Reason for policy change *<input className={field} onChange={(event) => setReason(event.target.value)} placeholder="Explain the need and expected impact…" value={reason} /></label>
            <AdminButton className="w-full" disabled={!reason.trim()} type="submit">Save policy for future sessions</AdminButton>
          </form>
        </AdminCard>
        <div className="grid gap-4">
          <AdminCard title="Never model-dependent">
            <ul className="m-0 grid list-none gap-1.5 p-0 text-xs text-[#617a80]">
              {["Registration eligibility", "Active session window", "Duplicate prevention", "Role permissions", "Finalised-record lock", "Append-only audit trail"].map((item) => <li className="flex items-center gap-2" key={item}><Check aria-hidden="true" size={13} />{item}</li>)}
            </ul>
          </AdminCard>
          <AdminNotice title="Threshold changes need simulation">Preview verification effort and detection trade-offs before changing band cut-offs.</AdminNotice>
          <AdminButton className="w-full" href="/admin/policies/simulator" variant="secondary">Open threshold simulator <ArrowRight aria-hidden="true" size={15} /></AdminButton>
        </div>
      </div>
    </div>
  );
}

export function PolicySavedView() {
  return (
    <div>
      <AdminPageHeader eyebrow="Policy updated" title="Policy saved" description="The new policy applies to future sessions only. Open and finalised sessions are unchanged." />
      <AdminNotice className="mb-5" title="Local preview only">This confirmation illustrates the expected success state. No policy was written to the server.</AdminNotice>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="CSC 401 · Policy v2.2">
          <div className="grid gap-3">
            <SummaryField label="Effective" value="Next session opened by an assigned lecturer" />
            <SummaryField label="Attendance minimum" value="75%" />
            <SummaryField label="Verification" value="Adaptive · Code-only route available" />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <AdminButton href="/admin/audit">View policy history</AdminButton>
            <AdminButton href="/admin/policies" variant="secondary">Back to policies</AdminButton>
          </div>
        </AdminCard>
        <AdminNotice title="What happens next">The reason and effective scope are recorded in the audit trail.</AdminNotice>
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
      <AdminPageHeader eyebrow="Policies / Threshold simulator" title="Review the trade-off before you publish" description="CSC 401 · Replay of stored feature snapshots · No production changes" action={<AdminButton disabled={!replayed} onClick={() => setSimulationSaved(true)} variant="secondary">Save simulation</AdminButton>} />
      {simulationSaved ? <p aria-live="polite" className="mb-5 rounded-xl border border-[#d6e9e2] bg-[#edf7f3] px-4 py-3 text-xs font-medium text-[#176c5f]" role="status">Simulation saved to this local preview; no production settings changed.</p> : null}
      <AdminNotice className="mb-6" title="Simulated demo only">The values below illustrate how the simulator works. They do not establish detection gains or measured production performance.</AdminNotice>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(300px,0.75fr)_minmax(0,1.55fr)]">
        <AdminCard title="Verification cut-offs">
          <div className="grid gap-4">
            <label className={label}>Low → Medium<input className={field} max="0.99" min="0" onChange={(event) => { setLowCutoff(event.target.value); setReplayed(false); setSimulationSaved(false); }} step="0.01" type="number" value={lowCutoff} /></label>
            <label className={label}>Medium → High<input className={field} max="1" min="0.01" onChange={(event) => { setHighCutoff(event.target.value); setReplayed(false); setSimulationSaved(false); }} step="0.01" type="number" value={highCutoff} /></label>
            <div>
              <div className="flex h-3 overflow-hidden rounded-full"><span className="w-[25%] bg-[#9ed2c3]" /><span className="w-[42%] bg-[#efca87]" /><span className="flex-1 bg-[#dfa0a0]" /></div>
              <div className="mt-2 flex justify-between text-[10px] text-[#617b80]"><span>Low</span><span>Medium</span><span>High</span></div>
            </div>
            <label className={label}>Random audit share<input className={field} max="100" min="0" onChange={(event) => { setAuditShare(`${event.target.value}%`); setReplayed(false); setSimulationSaved(false); }} step="0.5" type="number" value={Number.parseFloat(auditShare)} /></label>
            <AdminButton className="w-full" disabled={Number(lowCutoff) >= Number(highCutoff)} onClick={() => setReplayed(true)}>Run replay simulation</AdminButton>
            {replayed ? <p aria-live="polite" className="m-0 text-[10px] text-[#007f73]">Replay updated from stored feature snapshots (demo).</p> : null}
            <label className={label}>Reason to apply *<input className={field} onChange={(event) => setReason(event.target.value)} placeholder="Required before publishing…" value={reason} /></label>
            <AdminButton className="w-full" disabled={!reason.trim()} href="/admin/policies/saved" variant="secondary">Apply to future sessions</AdminButton>
          </div>
        </AdminCard>
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminMetricCard label="Step-up share" value={replayed ? stepUp : "19.2%"} note="Within demo budget: 20%" />
            <AdminMetricCard label="Detection rate" value={replayed ? detectionRate : "78%"} note="Simulated red-team attempts" />
          </div>
          <AdminCard title="Risk-based vs random step-up">
            <p className="mb-2 text-xs text-[#698187]">Illustrative detection % · Increasing step-up share from 0 to 25%</p>
            <SimulatorChart />
          </AdminCard>
          <p className="m-0 text-[11px] leading-relaxed text-[#6a8388]">10,000 simulated snapshots · Active risk-v1.3 · fs-v2<br />Publishing changes verification effort only; hard eligibility gates remain exact.</p>
        </div>
      </div>
    </div>
  );
}

function SimulatorChart() {
  const xs = [0, 5, 10, 15, 20, 25];
  const risk = [0, 35, 52, 67, 78, 84];
  const random = [0, 8, 16, 25, 34, 43];
  const points = (values: number[]) => values.map((value, index) => `${48 + index * 88},${164 - value * 1.25}`).join(" ");
  return (
    <div className="w-full overflow-x-auto">
      <svg aria-label="Illustrative detection comparison chart" className="min-w-[560px]" role="img" viewBox="0 0 520 220">
        {[0, 25, 50, 75, 100].map((tick) => <g key={tick}><line stroke="#dce7e8" x1="48" x2="488" y1={164 - tick * 1.25} y2={164 - tick * 1.25} /><text fill="#738a8f" fontSize="8" textAnchor="end" x="37" y={167 - tick * 1.25}>{tick}</text></g>)}
        <polyline fill="none" points={points(risk)} stroke="#008577" strokeWidth="2.5" />
        <polyline fill="none" points={points(random)} stroke="#d19139" strokeWidth="2.5" />
        {xs.map((tick, index) => <text fill="#738a8f" fontSize="8" key={tick} textAnchor="middle" x={48 + index * 88} y="184">{tick}%</text>)}
        <text fill="#607b80" fontSize="9" x="36" y="12">100</text>
      </svg>
      <div className="mt-1 flex gap-6 pl-5 text-[10px] text-[#667e83]"><span><i className="mr-2 inline-block h-0.5 w-4 bg-[#008577] align-middle" />Risk-based</span><span><i className="mr-2 inline-block h-0.5 w-4 bg-[#d19139] align-middle" />Random at equal friction</span></div>
    </div>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-[#f0f5f5] px-3 py-3.5"><p className="m-0 text-[11px] font-semibold text-[#59757a]">{label}</p><p className="mb-0 mt-1 text-xs text-[#1e4349]">{value}</p></div>;
}
