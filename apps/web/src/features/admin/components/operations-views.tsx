"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Download,
  FileKey2,
  Gauge,
  History,
  Search,
  Server,
  ShieldAlert,
} from "lucide-react";
import {
  AdminAction,
  AdminButton,
  AdminCard,
  AdminDialog,
  AdminDownloadButton,
  AdminMetricCard,
  AdminNotice,
  AdminPageHeader,
  AdminTable,
} from "./admin-ui";
import { TrendLineChart } from "@/components/workspace-charts";
import { StatusBadge } from "@/components/workspace-ui";
import { Select } from "@/components/ui/select";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { useGetAdminAuditEventsQuery } from "@/store/api/admin-audit-api";
import { fairnessSlices, privacyRequests, systemServices } from "../data/demo-data";

export function FairnessView() {
  const fairnessCsv = [
    "condition,attempts,step_up_rate,gap_vs_reference,action",
    ...fairnessSlices.map((slice) =>
      [slice.condition, slice.attempts, slice.rate, slice.gap, slice.action].join(","),
    ),
  ].join("\n");

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminDownloadButton contents={fairnessCsv} filename="attendflow-monitoring-demo.csv" variant="secondary">
            <Download aria-hidden="true" size={14} />
            Download report
          </AdminDownloadButton>
        }
        description="Week ending 6 Dec 2026 · Simulated monitoring snapshot"
        eyebrow="Monitoring / Weekly review"
        title="Drift and fairness"
      />

      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard icon={<ShieldAlert size={15} />} label="Feature drift alerts" note="New-device above demo limit" value="1" />
        <AdminMetricCard icon={<Activity size={15} />} label="Step-up share" note="Demo budget: 20%" value="19.2%" />
        <AdminMetricCard icon={<Gauge size={15} />} label="Calibration error" note="Demo threshold: .030" value=".028" />
        <AdminMetricCard icon={<Activity size={15} />} label="Review precision" note="Illustrative reviewed sample" value="80%" />
      </div>

      <div className="mb-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,0.85fr)]">
        <AdminCard description="Demo percentage · Last six weekly windows" title="Risk distribution over time">
          <TrendLineChart
            ariaLabel="Risk distribution over six weekly windows"
            labels={["1 Nov", "8 Nov", "15 Nov", "22 Nov", "29 Nov", "6 Dec"]}
            maxY={40}
            primary={[12, 14, 13, 18, 22, 30]}
            primaryLabel="Current high-score share"
            secondary={[12, 13, 13, 14, 15, 16]}
            secondaryLabel="Reference share"
          />
        </AdminCard>

        <div className="grid gap-3.5">
          <AdminNotice title="Review device friction" tone="amber">
            Low-end Android phones show more step-ups than the reference. Check quality gates and lighting before considering any model change.
          </AdminNotice>
          <AdminCard>
            <p className="m-0 text-[12px] font-semibold text-[#0f2426]">Guardrail status</p>
            <p className="mb-0 mt-1 text-[12px] text-[#5a6d70]">
              No automatic retraining or promotion. All model changes require frozen-test review and explicit approval.
            </p>
          </AdminCard>
        </div>
      </div>

      <AdminCard title="Fairness and friction slices">
        <AdminTable
          headers={["Condition", "Attempts", "Step-up rate", "Gap vs reference", "Action"]}
          rows={fairnessSlices.map((slice) => [
            <span className="font-medium text-[#0f2426]" key="c">{slice.condition}</span>,
            <span className="font-mono text-[12px] text-[#5a6d70] tabular-nums" key="a">{slice.attempts}</span>,
            <span className="font-semibold tabular-nums" key="r">{slice.rate}</span>,
            <StatusBadge
              dot={false}
              key="gap"
              tone={
                slice.gap === "Reference"
                  ? "success"
                  : slice.gap.includes("+11") || slice.gap.includes("+8")
                    ? "warning"
                    : "neutral"
              }
            >
              {slice.gap}
            </StatusBadge>,
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              href="/admin/models/risk-v1.4"
              key={slice.condition}
            >
              {slice.action}
              {slice.action.includes("Review") ? <ArrowRight aria-hidden="true" size={12} /> : null}
            </Link>,
          ])}
        />
        <TableFooter count={fairnessSlices.length} />
      </AdminCard>
    </div>
  );
}

export function AuditView() {
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState<"All" | "POST" | "PUT" | "PATCH" | "DELETE">("All");
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const {
    currentData: auditPage,
    isFetching,
    isError,
    error,
  } = useGetAdminAuditEventsQuery(
    { search: query, method, offset: page * pageSize, limit: pageSize },
  );
  const events = useMemo(() => auditPage?.events ?? [], [auditPage?.events]);
  const pageCount = Math.max(1, Math.ceil((auditPage?.total_count ?? 0) / pageSize));
  const auditCsv = useMemo(
    () => [
      "time,actor,email,role,method,action,resource,target_id",
      ...events.map((event) =>
        [
          event.created_at ?? "",
          event.actor_name,
          event.actor_email,
          event.actor_role,
          event.method,
          event.action,
          event.resource,
          event.target_id ?? "",
        ]
          .map((value) => `"${value.replaceAll('"', '""')}"`)
          .join(","),
      ),
    ].join("\n"),
    [events],
  );

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminDownloadButton contents={auditCsv} filename="attendflow-audit-page.csv" variant="secondary">
            <Download aria-hidden="true" size={14} />
            Export current page
          </AdminDownloadButton>
        }
        description="Committed administrator changes · The log records actor, role, action, resource, and timestamp without storing request contents."
        eyebrow="Governance / Audit"
        title="Audit trail"
      />

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e4e8e7] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(12,36,38,0.03)]">
        <div className="flex min-w-[200px] flex-1 items-center gap-2">
          <Search aria-hidden="true" className="text-[#78898c]" size={15} />
          <input
            aria-label="Search audit events"
            className="h-7 w-full border-0 bg-transparent text-[13px] text-[#0f2426] outline-none placeholder:text-[#8c9c9e]"
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
            placeholder="Search actor, record, or event…"
            value={query}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-l border-[#edf1f0] pl-3 text-[12px] text-[#5a6d70]">
          <div className="flex items-center gap-1.5">
            <span>Method</span>
            <Select
              align="end"
              ariaLabel="Filter audit method"
              className="w-[155px]"
              onValueChange={(value) => {
                setMethod(value as typeof method);
                setPage(0);
              }}
              options={["All", "POST", "PUT", "PATCH", "DELETE"]}
              size="sm"
              value={method}
            />
          </div>
        </div>
      </div>

      <AdminCard className="mb-5" title="Audit events">
        {isError ? (
          <AdminNotice title="Could not load audit events" tone="red">
            {getApiErrorMessage(error, "Audit events could not be loaded.")}
          </AdminNotice>
        ) : isFetching ? (
          <p className="m-0 py-5 text-center text-[12px] text-[#78898c]">
            Loading audit events…
          </p>
        ) : events.length === 0 ? (
          <p className="m-0 py-5 text-center text-[12px] text-[#78898c]">
            No audit events match this search.
          </p>
        ) : (
          <>
            <AdminTable
              headers={["Time", "Actor", "Action", "Resource", "Target"]}
              rows={events.map((event) => [
                <span className="font-mono text-[11px] text-[#5a6d70] tabular-nums" key="time">
                  {event.created_at
                    ? new Date(event.created_at).toLocaleString()
                    : "—"}
                </span>,
                <span className="block min-w-0" key="actor">
                  <span className="block truncate text-[12px] font-medium text-[#0f2426]">
                    {event.actor_name}
                  </span>
                  <span className="block truncate text-[11px] text-[#78898c]">
                    {event.actor_email} · {event.actor_role.replaceAll("_", " ")}
                  </span>
                </span>,
                <span className="block min-w-0" key="action">
                  <span className="block text-[12px] font-medium text-[#0f2426]">
                    {event.action.replaceAll("_", " ")}
                  </span>
                  <StatusBadge dot={false} tone="neutral">{event.method}</StatusBadge>
                </span>,
                <span className="break-all font-mono text-[11px] text-[#5a6d70]" key="resource">
                  {event.resource}
                </span>,
                <span className="font-mono text-[11px] text-[#5a6d70]" key="target">
                  {event.target_id || "—"}
                </span>,
              ])}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1f0] px-1 pt-3">
              <span className="text-[11px] text-[#5a6d70]" aria-live="polite">
                Showing {page * pageSize + 1}–
                {Math.min((page + 1) * pageSize, auditPage?.total_count ?? 0)} of{" "}
                {auditPage?.total_count ?? 0} events
              </span>
              <div className="flex items-center gap-2">
                <AdminButton
                  disabled={page === 0 || isFetching}
                  onClick={() => setPage((current) => current - 1)}
                  variant="secondary"
                >
                  Previous
                </AdminButton>
                <span className="text-[11px] font-medium tabular-nums text-[#4f6366]">
                  Page {page + 1} of {pageCount}
                </span>
                <AdminButton
                  disabled={page >= pageCount - 1 || isFetching}
                  onClick={() => setPage((current) => current + 1)}
                  variant="secondary"
                >
                  Next
                </AdminButton>
              </div>
            </div>
          </>
        )}
      </AdminCard>

      <AdminNotice title="Audit record scope">
        Successful state-changing requests in administration and academic management are recorded when their database transaction commits. Request bodies and secrets are not stored in audit records.
      </AdminNotice>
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
    setRequests((current) => current.map((request) => (request.id === updated.id ? updated : request)));
    setSelectedRequest(updated);
  }

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={() => setPublished(true)}>
            Publish consent notice
          </AdminButton>
        }
        description="Restricted to IT admin / school admin · Consent versions and deletion workflows"
        eyebrow="IT / Data protection"
        title="Privacy operations"
      />
      {published ? (
        <p aria-live="polite" className="mb-4 rounded-xl border border-[#f0dfb9] bg-[#fef9ec] px-3.5 py-2.5 text-[12px] text-[#8c590c]">
          Demo preview only — the consent notice was not published.
        </p>
      ) : null}

      <div className="mb-5 grid gap-3.5 sm:grid-cols-3">
        <AdminMetricCard icon={<FileKey2 size={15} />} label="Open data requests" note="2 exports awaiting completion" value="2" />
        <AdminMetricCard icon={<History size={15} />} label="Template deletions pending" note="Withdrawal jobs completed" value="0" />
        <AdminMetricCard icon={<ShieldAlert size={15} />} label="Current notice" note="Published 1 Dec 2026" value="v2.1" />
      </div>

      <AdminCard className="mb-5" title="Privacy request queue">
        <AdminTable
          headers={["Request", "Subject", "Received", "Status", "Action"]}
          rows={requests.map((request) => [
            <span className="font-medium text-[#0f2426]" key="req">
              <span className="mr-1.5 rounded border border-[#e4e8e7] bg-[#f8faf9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0f2426]">
                {request.id}
              </span>
              {request.type}
            </span>,
            <span className="text-[#3a5054]" key="sub">{request.subject}</span>,
            <span className="font-mono text-[11px] text-[#5a6d70] tabular-nums" key="rec">{request.received}</span>,
            <StatusBadge
              key="st"
              tone={
                request.status.includes("deleted") || request.status.includes("Prepared")
                  ? "success"
                  : request.status.includes("confirmed")
                    ? "info"
                    : "warning"
              }
            >
              {request.status}
            </StatusBadge>,
            <button
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              key={request.id}
              onClick={() => setSelectedRequest(request)}
              type="button"
            >
              {request.action} <ArrowRight aria-hidden="true" size={12} />
            </button>,
          ])}
        />
        <TableFooter count={requests.length} />
      </AdminCard>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminNotice title="Biometric withdrawal">
          Delete encrypted templates, record the consent change, and switch to the non-biometric route. Keep attendance records according to the institution’s lawful retention policy.
        </AdminNotice>
        <AdminCard title="Data minimisation">
          <ul className="m-0 grid list-none gap-2.5 p-0 text-[12px] text-[#5a6d70]">
            <li><strong className="text-[#0f2426]">Raw verification frames:</strong> Deleted after processing</li>
            <li><strong className="text-[#0f2426]">Room photos:</strong> Deleted after counting</li>
            <li><strong className="text-[#0f2426]">Templates:</strong> Until consent withdrawal or retention expiry</li>
            <li><strong className="text-[#0f2426]">Attendance / audit:</strong> Institution policy</li>
          </ul>
          <AdminAction className="mt-4" href="/admin/privacy">
            Review retention configuration
          </AdminAction>
        </AdminCard>
      </div>

      <AdminDialog
        description="Review the request scope and its current status. Workflow updates here are local preview data."
        onClose={() => setSelectedRequest(null)}
        open={selectedRequest !== null}
        title={selectedRequest ? `${selectedRequest.id} · ${selectedRequest.type}` : "Privacy request"}
      >
        {selectedRequest ? (
          <div className="grid gap-4">
            <div className="grid gap-3 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-4">
              <DetailField label="Subject" value={selectedRequest.subject} />
              <DetailField label="Received" value={selectedRequest.received} />
              <DetailField label="Current status" value={selectedRequest.status} />
            </div>
            <AdminNotice title="Privacy workflow">
              Verify identity and record each action. No personal data is exported by this preview.
            </AdminNotice>
            <div className="flex justify-end gap-2">
              <AdminButton onClick={() => setSelectedRequest(null)} variant="secondary">
                Close
              </AdminButton>
              <AdminButton onClick={updateRequest}>
                {selectedRequest.action === "Review"
                  ? "Confirm identity in preview"
                  : selectedRequest.action === "Prepare export"
                    ? "Mark export prepared"
                    : "Close request details"}
              </AdminButton>
            </div>
          </div>
        ) : null}
      </AdminDialog>
    </div>
  );
}

export function SystemHealthView() {
  const [selectedService, setSelectedService] = useState<(typeof systemServices)[number] | null>(null);
  const [showIncidents, setShowIncidents] = useState(false);

  return (
    <div>
      <AdminPageHeader
        action={
          <AdminButton onClick={() => setShowIncidents(true)} variant="secondary">
            View incident history
          </AdminButton>
        }
        description="Demo operational snapshot · Updated 10:04 · All services reachable"
        eyebrow="Operations"
        title="System health"
      />

      <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard icon={<Server size={15} />} label="Load mode" note="Audits enabled" value="Normal" />
        <AdminMetricCard icon={<Gauge size={15} />} label="API p95 scoring" note="Target: under 50 ms" value="38 ms" />
        <AdminMetricCard icon={<Activity size={15} />} label="Verification queue" note="Illustrative queued jobs" value="14" />
        <AdminMetricCard icon={<Server size={15} />} label="Worker availability" note="Heartbeats received" value="8 / 8" />
      </div>

      <AdminCard className="mb-5" title="Service health">
        <AdminTable
          headers={["Service", "Status", "Latency / depth", "Last event", "Action"]}
          rows={systemServices.map((service) => [
            <span className="font-medium text-[#0f2426]" key="svc">{service.service}</span>,
            <StatusBadge key="status" tone="success">{service.status}</StatusBadge>,
            <span className="font-mono text-[12px] text-[#5a6d70] tabular-nums" key="lat">{service.latency}</span>,
            <span className="text-[12px] text-[#5a6d70]" key="evt">{service.event}</span>,
            <button
              className="inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline"
              key="inspect"
              onClick={() => setSelectedService(service)}
              type="button"
            >
              Inspect <ArrowRight aria-hidden="true" size={12} />
            </button>,
          ])}
        />
        <TableFooter count={systemServices.length} />
      </AdminCard>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
        <AdminCard title="Graceful degradation, explicit assurance">
          <ol className="m-0 grid list-none gap-2 p-0 text-[13px] text-[#3a5054]">
            {[
              ["01", "Active model"],
              ["02", "Previous approved version"],
              ["03", "Deterministic rules score v0"],
              ["04", "Code & device only, with lower assurance"],
            ].map(([num, label]) => (
              <li className="flex items-center gap-3 rounded-lg border border-[#edf1f0] bg-[#f8faf9] px-3 py-2" key={num}>
                <span className="font-mono text-[11px] font-semibold text-[#0d7c6e]">{num}</span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
          <p className="mb-0 mt-3 text-[12px] leading-relaxed text-[#5a6d70]">
            Every attempt records the load mode and model used. A model outage never overrides eligibility or silently rejects a student.
          </p>
        </AdminCard>
        <AdminNotice title="Overload behaviour" tone="amber">
          <strong>Elevated:</strong> pause random audits.
          <br />
          <strong>Overloaded:</strong> accept medium-band attempts with deferred verification. High-band evidence gets a longer window.
        </AdminNotice>
      </div>

      <AdminDialog
        description="Current service details from the illustrative operations snapshot."
        onClose={() => setSelectedService(null)}
        open={selectedService !== null}
        title={selectedService?.service ?? "Service details"}
      >
        {selectedService ? (
          <div className="grid gap-4">
            <div className="grid gap-3 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-4">
              <DetailField label="Status" value={selectedService.status} />
              <DetailField label="Latency / queue" value={selectedService.latency} />
              <DetailField label="Last event" value={selectedService.event} />
            </div>
            <AdminNotice title="Demo telemetry">
              This view uses illustrative values and is not connected to live system health.
            </AdminNotice>
            <div className="flex justify-end">
              <AdminButton onClick={() => setSelectedService(null)} variant="secondary">
                Close
              </AdminButton>
            </div>
          </div>
        ) : null}
      </AdminDialog>

      <AdminDialog
        description="Recent operational events in this illustrative environment."
        onClose={() => setShowIncidents(false)}
        open={showIncidents}
        title="Incident history"
      >
        <div className="grid gap-2.5">
          {[
            "10:04 · Live stream recovered · Polling fallback ready",
            "09:42 · Verification queue scaled to 8 workers",
            "Yesterday, 17:16 · No unresolved incidents",
          ].map((event) => (
            <p
              className="m-0 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] px-4 py-3 font-mono text-[12px] text-[#3a5054]"
              key={event}
            >
              {event}
            </p>
          ))}
          <p className="m-0 text-[11px] text-[#78898c]">
            Sample events only; connect the operations API to show live incidents.
          </p>
          <div className="flex justify-end pt-1">
            <AdminButton onClick={() => setShowIncidents(false)} variant="secondary">
              Close
            </AdminButton>
          </div>
        </div>
      </AdminDialog>
    </div>
  );
}

function TableFooter({ count }: { count: number }) {
  return <div className="mt-3 text-[11px] text-[#78898c]">Showing {count} records · Demo dataset</div>;
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="m-0 text-[11px] font-medium text-[#78898c]">{label}</p>
      <p className="mb-0 mt-0.5 text-[13px] font-medium text-[#0f2426]">{value}</p>
    </div>
  );
}
