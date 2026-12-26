"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AdminAction, AdminButton, AdminCard, AdminDialog, AdminDownloadButton, AdminMetricCard, AdminNotice, AdminPageHeader, AdminTable } from "./admin-ui";
import { auditEvents, fairnessSlices, privacyRequests, systemServices } from "../data/demo-data";

export function FairnessView() {
  const fairnessCsv = ["condition,attempts,step_up_rate,gap_vs_reference,action", ...fairnessSlices.map((slice) => [slice.condition, slice.attempts, slice.rate, slice.gap, slice.action].join(","))].join("\n");
  return (
    <div>
      <AdminPageHeader eyebrow="Monitoring / Weekly review" title="Watch the model. Watch the friction." description="Week ending 6 Dec 2026 · Simulated monitoring snapshot" action={<AdminDownloadButton filename="attendflow-monitoring-demo.csv" contents={fairnessCsv} variant="primary">Download monitoring report</AdminDownloadButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard label="Feature drift alerts" value="1" note="New-device feature above demo limit" />
        <AdminMetricCard label="Step-up share" value="19.2%" note="Demo budget: 20%" />
        <AdminMetricCard label="Calibration error" value=".028" note="Demo threshold: .030" />
        <AdminMetricCard label="Review precision" value="80%" note="Illustrative reviewed sample" />
      </div>
      <div className="mb-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
        <AdminCard title="Risk distribution over time">
          <p className="mb-2 text-xs text-[#698187]">Demo percentage · Last six weekly windows</p>
          <FairnessChart />
          <div className="mt-1 flex gap-8 pl-4 text-[10px] text-[#667e83]"><span><i className="mr-2 inline-block h-0.5 w-4 bg-[#008577] align-middle" />Current high-score share</span><span><i className="mr-2 inline-block h-0.5 w-4 bg-[#d19139] align-middle" />Reference share</span></div>
        </AdminCard>
        <div className="grid gap-4">
          <AdminNotice className="border-[#f1dfbc] bg-[#fff3dc] text-[#8d5c18]" title="Review device friction">Low-end Android phones show more step-ups than the reference. Check quality gates and lighting before considering any model change.</AdminNotice>
          <p className="m-0 text-xs font-semibold text-[#173b3f]">No automatic retraining or promotion</p>
        </div>
      </div>
      <AdminCard title="Fairness and friction slices">
        <AdminTable headers={["Condition", "Attempts", "Step-up rate", "Gap vs reference", "Action"]} rows={fairnessSlices.map((slice) => [
          slice.condition,
          slice.attempts,
          slice.rate,
          slice.gap,
          <Link className="font-medium text-[#008577] hover:underline" href="/admin/models/risk-v1.4" key={slice.condition}>{slice.action}{slice.action.includes("Review") ? " →" : ""}</Link>,
        ])} />
        <TableFooter count={fairnessSlices.length} />
      </AdminCard>
    </div>
  );
}

export function AuditView() {
  const [query, setQuery] = useState("");
  const [eventType, setEventType] = useState("All");
  const auditCsv = ["time,actor,action,target,detail", ...auditEvents.map((event) => [event.time, event.actor, event.action, event.target, event.detail].map((value) => `"${value.replaceAll('"', '""')}"`).join(","))].join("\n");
  const rows = useMemo(() => auditEvents.filter((event) =>
    `${event.time} ${event.actor} ${event.action} ${event.target} ${event.detail}`.toLowerCase().includes(query.toLowerCase())
    && (eventType === "All" || event.action === eventType),
  ), [eventType, query]);
  return (
    <div>
      <AdminPageHeader eyebrow="Governance / Audit" title="Nothing changes without a trace" description="Append-only events · Times shown in institution timezone" action={<AdminDownloadButton filename="attendflow-audit-demo.csv" contents={auditCsv} variant="primary">Export audit records</AdminDownloadButton>} />
      <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-xl border border-[#d9e5e5] bg-white px-5 py-3">
        <input aria-label="Search audit events" className="min-h-6 min-w-[210px] flex-1 border-0 bg-transparent text-xs text-[#506d73] outline-none placeholder:text-[#607b80]" onChange={(event) => setQuery(event.target.value)} placeholder="Search actor, record, or event…" value={query} />
        <label className="flex items-center gap-1.5 text-xs text-[#637b80]">Event:<select aria-label="Filter event type" className="border-0 bg-transparent text-xs text-[#637b80] outline-none" onChange={(event) => setEventType(event.target.value)} value={eventType}><option>All</option>{auditEvents.map((event) => <option key={event.action}>{event.action}</option>)}</select></label>
        <label className="flex items-center gap-1.5 text-xs text-[#637b80]">Date:<select aria-label="Filter by date" className="border-0 bg-transparent text-xs text-[#637b80] outline-none"><option>1–7 Dec 2026</option><option>Last 30 days</option></select></label>
        <label className="flex items-center gap-1.5 text-xs text-[#637b80]">Course:<select aria-label="Filter by course" className="border-0 bg-transparent text-xs text-[#637b80] outline-none"><option>All</option><option>CSC 401</option></select></label>
      </div>
      <AdminCard title="Audit events" className="mb-6">
        <AdminTable headers={["Time", "Actor", "Action", "Target", "Reason / detail"]} rows={rows.map((event) => [
          event.time.replace(",", ", "),
          event.actor,
          event.action,
          event.target,
          <Link className="font-medium text-[#008577] hover:underline" href="/admin/audit" key={event.target}>{event.detail}</Link>,
        ])} />
        <TableFooter count={rows.length} />
      </AdminCard>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="Replayable, not editable">
          <p className="m-0 text-xs leading-relaxed text-[#607b80]">Attempt: AF-021-104　 Stage: A　 Model: risk-v1.3<br />Feature set: fs-v2　 Policy: v2.1　 Load level: Normal<br />Reason code: NEW_DEVICE · Device trust age: 0 days<br />Exact input vector, policy decision and version references retained.</p>
        </AdminCard>
        <AdminNotice title="Audit integrity">Corrections append new events. Original values, actor, reason, and timestamps remain available. Sensitive evidence is permission-scoped.</AdminNotice>
      </div>
    </div>
  );
}

export function PrivacyView() {
  const [published, setPublished] = useState(false);
  const [requests, setRequests] = useState(privacyRequests);
  const [selectedRequest, setSelectedRequest] = useState<(typeof privacyRequests)[number] | null>(null);

  function updateRequest() {
    if (!selectedRequest) return;
    if (selectedRequest.action === "View receipt") {
      setSelectedRequest(null);
      return;
    }
    const updated = {
      ...selectedRequest,
      status: selectedRequest.action === "Review" ? "Identity confirmed (demo)" : "Prepared for review (demo)",
      action: selectedRequest.action === "Review" ? "Prepare export" : "View receipt",
    };
    setRequests((current) => current.map((request) => request.id === updated.id ? updated : request));
    setSelectedRequest(updated);
  }

  return (
    <div>
      <AdminPageHeader eyebrow="IT / Data protection" title="Privacy is an operational responsibility" description="Restricted to IT / DPO · Consent versions and deletion workflows" action={<AdminButton onClick={() => setPublished(true)}>Publish consent notice</AdminButton>} />
      {published ? <p aria-live="polite" className="mb-4 rounded-lg bg-[#fff2d9] px-3 py-2 text-xs text-[#80520f]">Demo preview only — the consent notice was not published.</p> : null}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminMetricCard label="Open data requests" value="2" note="2 exports awaiting completion" />
        <AdminMetricCard label="Template deletions pending" value="0" note="Withdrawal jobs completed" />
        <AdminMetricCard label="Current notice" value="v2.1" note="Published 1 Dec 2026" />
      </div>
      <AdminCard title="Privacy request queue" className="mb-6">
        <AdminTable headers={["Request", "Subject", "Received", "Status", "Action"]} rows={requests.map((request) => [
          `${request.id} · ${request.type}`,
          request.subject,
          request.received,
          request.status,
          <button className="whitespace-nowrap text-xs font-medium text-[#008577] hover:underline" key={request.id} onClick={() => setSelectedRequest(request)} type="button">{request.action} <ArrowRight aria-hidden="true" className="inline" size={12} /></button>,
        ])} />
        <TableFooter count={requests.length} />
      </AdminCard>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminNotice title="Biometric withdrawal">
          Delete encrypted templates, record the consent change, and switch to the non-biometric route. Keep attendance records according to the institution’s lawful retention policy.
        </AdminNotice>
        <AdminCard title="Data minimisation">
          <ul className="m-0 grid list-none gap-4 p-0 text-xs leading-relaxed text-[#637b80]">
            <li>Raw verification frames: Deleted after processing</li>
            <li>Room photos: Deleted after counting</li>
            <li>Templates: Until consent withdrawal or retention expiry</li>
            <li>Attendance / audit: Institution policy</li>
          </ul>
          <AdminAction className="mt-4" href="/admin/privacy">Review retention configuration</AdminAction>
        </AdminCard>
      </div>
      <AdminDialog description="Review the request scope and its current status. Workflow updates here are local preview data." onClose={() => setSelectedRequest(null)} open={selectedRequest !== null} title={selectedRequest ? `${selectedRequest.id} · ${selectedRequest.type}` : "Privacy request"}>
        {selectedRequest ? <div className="grid gap-4"><div className="grid gap-3 rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><DetailField label="Subject" value={selectedRequest.subject} /><DetailField label="Received" value={selectedRequest.received} /><DetailField label="Current status" value={selectedRequest.status} /></div><AdminNotice title="Privacy workflow">Verify identity and record each action. No personal data is exported by this preview.</AdminNotice><div className="flex justify-end gap-2"><AdminButton onClick={() => setSelectedRequest(null)} variant="secondary">Close</AdminButton><AdminButton onClick={updateRequest}>{selectedRequest.action === "Review" ? "Confirm identity in preview" : selectedRequest.action === "Prepare export" ? "Mark export prepared" : "Close request details"}</AdminButton></div></div> : null}
      </AdminDialog>
    </div>
  );
}

export function SystemHealthView() {
  const [selectedService, setSelectedService] = useState<(typeof systemServices)[number] | null>(null);
  const [showIncidents, setShowIncidents] = useState(false);
  return (
    <div>
      <AdminPageHeader eyebrow="Operations" title="Keep attendance moving" description="Demo operational snapshot · Updated 10:04 · All services reachable" action={<AdminButton onClick={() => setShowIncidents(true)} variant="primary">View incident history</AdminButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard label="Load mode" value="Normal" note="Audits enabled" />
        <AdminMetricCard label="API p95 scoring" value="38 ms" note="Design target: under 50 ms" />
        <AdminMetricCard label="Verification queue" value="14" note="Illustrative queued jobs" />
        <AdminMetricCard label="Worker availability" value="8 / 8" note="Heartbeats received" />
      </div>
      <AdminCard title="Service health" className="mb-6">
        <AdminTable headers={["Service", "Status", "Latency / depth", "Last event", "Action"]} rows={systemServices.map((service) => [
          service.service,
          <span className="inline-flex items-center gap-1.5" key="status"><span className="size-2 rounded-full bg-[#173b3f]" />{service.status}</span>,
          service.latency,
          service.event,
          <button className="whitespace-nowrap text-xs font-medium text-[#008577] hover:underline" key="inspect" onClick={() => setSelectedService(service)} type="button">Inspect <ArrowRight aria-hidden="true" className="inline" size={12} /></button>,
        ])} />
        <TableFooter count={systemServices.length} />
      </AdminCard>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
        <AdminCard title="Graceful degradation, explicit assurance">
          <ol className="m-0 grid list-none gap-1 p-0 text-sm text-[#617b80]">
            <li>01　Active model</li><li>02　Previous approved version</li><li>03　Deterministic rules score v0</li><li>04　Code &amp; device only, with lower assurance</li>
          </ol>
          <p className="mb-0 mt-4 text-xs leading-relaxed text-[#607b80]">Every attempt records the load mode and model used. A model outage never overrides eligibility or silently rejects a student.</p>
        </AdminCard>
        <AdminNotice className="border-[#f1dfbc] bg-[#fff3dc] text-[#8d5c18]" title="Overload behaviour">
          Elevated: pause random audits.<br />Overloaded: accept medium-band attempts with deferred verification. High-band evidence gets a longer window.
        </AdminNotice>
      </div>
      <AdminDialog description="Current service details from the illustrative operations snapshot." onClose={() => setSelectedService(null)} open={selectedService !== null} title={selectedService?.service ?? "Service details"}>
        {selectedService ? <div className="grid gap-4"><div className="grid gap-3 rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><DetailField label="Status" value={selectedService.status} /><DetailField label="Latency / queue" value={selectedService.latency} /><DetailField label="Last event" value={selectedService.event} /></div><AdminNotice title="Demo telemetry">This view uses illustrative values and is not connected to live system health.</AdminNotice><div className="flex justify-end"><AdminButton onClick={() => setSelectedService(null)} variant="secondary">Close</AdminButton></div></div> : null}
      </AdminDialog>
      <AdminDialog description="Recent operational events in this illustrative environment." onClose={() => setShowIncidents(false)} open={showIncidents} title="Incident history">
        <div className="grid gap-3">{["10:04 · Live stream recovered · Polling fallback ready", "09:42 · Verification queue scaled to 8 workers", "Yesterday, 17:16 · No unresolved incidents"].map((event) => <p className="m-0 rounded-xl border border-[#e5ecea] bg-[#f8faf9] px-4 py-3 text-sm text-[#536d71]" key={event}>{event}</p>)}<p className="m-0 text-[11px] text-[#718186]">Sample events only; connect the operations API to show live incidents.</p><div className="flex justify-end"><AdminButton onClick={() => setShowIncidents(false)} variant="secondary">Close</AdminButton></div></div>
      </AdminDialog>
    </div>
  );
}

function FairnessChart() {
  const high = [12, 14, 13, 18, 22, 30];
  const reference = [12, 13, 13, 14, 15, 16];
  const x = [0, 1, 2, 3, 4, 5].map((index) => 30 + index * 118);
  const points = (values: number[]) => values.map((value, index) => `${x[index]},${160 - value * 3.9}`).join(" ");
  return (
    <div className="w-full overflow-x-auto">
      <svg aria-label="Risk distribution over six weekly windows" className="min-w-[600px]" role="img" viewBox="0 0 660 210">
        {[0, 25, 50, 75, 100].map((tick) => <g key={tick}><line stroke="#dce7e8" x1="30" x2="620" y1={160 - tick * 1.25} y2={160 - tick * 1.25} /><text fill="#738a8f" fontSize="8" textAnchor="end" x="22" y={163 - tick * 1.25}>{tick}</text></g>)}
        <polyline fill="none" points={points(high)} stroke="#008577" strokeWidth="2.5" />
        <polyline fill="none" points={points(reference)} stroke="#d19139" strokeWidth="2.5" />
        {["1 Nov", "8 Nov", "15 Nov", "22 Nov", "29 Nov", "6 Dec"].map((date, index) => <text fill="#738a8f" fontSize="8" key={date} textAnchor="middle" x={x[index]} y="179">{date}</text>)}
      </svg>
    </div>
  );
}

function TableFooter({ count }: { count: number }) {
  return <div className="mt-3 text-[10px] text-[#698187]">Showing {count} records · Demo dataset</div>;
}

function DetailField({ label, value }: { label: string; value: string }) {
  return <div><p className="m-0 text-[10px] font-semibold uppercase tracking-wide text-[#718186]">{label}</p><p className="mb-0 mt-1 text-sm font-medium text-[#24464b]">{value}</p></div>;
}
