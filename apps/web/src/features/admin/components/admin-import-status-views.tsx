"use client";

import { useState } from "react";
import { ArrowRight, Check, Circle, RefreshCw } from "lucide-react";
import {
  AdminAction,
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminDownloadButton,
  AdminNotice,
  AdminTable,
  DetailRow,
  ImportPageHeader,
  ImportProgress,
} from "./admin-ui";
import type { ImportStatusState } from "./admin-import-routes";

export function ImportStatusView({ state }: { state: ImportStatusState }) {
  switch (state) {
    case "csv-parsing-recovery": return <CsvParsingRecoveryView />;
    case "fix-registration-row": return <FixRegistrationRowView />;
    case "resolve-identity-conflict": return <ResolveIdentityConflictView />;
    case "existing-registration": return <ExistingRegistrationView />;
    case "scope-permission-changed": return <ScopeChangedView />;
    case "preview-expired": return <PreviewExpiredView />;
    case "validation-in-progress": return <ValidationProgressView />;
    case "no-eligible-registrations": return <NoEligibleView />;
    case "uploading-reading-file": return <UploadingView />;
    case "mapping-incomplete": return <MappingIncompleteView />;
    case "import-running": return <ImportRunningView />;
    case "reconnecting-import": return <ReconnectingView />;
    case "partial-import-result": return <PartialResultView />;
    case "retry-failed-rows": return <RetryFailedRowsView />;
    case "import-complete": return <ImportCompleteView />;
    case "import-audit-detail": return <ImportAuditDetailView />;
    case "import-stopped-before-writing": return <ImportStoppedView />;
    case "review-row-outcomes": return <ReviewRowOutcomesView />;
    case "confirm-source-replacement": return <ConfirmSourceReplacementView />;
  }
}

function CsvParsingRecoveryView() {
  return (
    <div>
      <ImportPageHeader title="Fix how the CSV is read" description="registrations_dec.csv · Parsing issue · 1,248 bytes · Preview is not ready." />
      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="The preview does not look right" tone="amber">One column was detected and some names contain unreadable characters. Choose the source encoding and separator, then refresh.</AdminNotice>
          <AdminCard title="Reading options">
            <div className="grid gap-3">
              <SelectField label="Text encoding" value="UTF-8 · Try Windows-1252 if names look wrong" options={["UTF-8 · Try Windows-1252 if names look wrong", "Windows-1252", "ISO-8859-1"]} />
              <SelectField label="Field separator" value="Comma · Tab, semicolon and pipe supported" options={["Comma · Tab, semicolon and pipe supported", "Tab", "Semicolon", "Pipe"]} />
              <SelectField label="Header row" value="Row 1" options={["Row 1", "Row 2", "Row 3"]} />
            </div>
          </AdminCard>
          <AdminCard title="Current preview">
            <AdminTable headers={["Row", "Detected column"]} rows={[
              ["1", <span className="font-semibold text-[#008577]" key="columns">Matric No;Student Name;Course Code</span>],
              ["2", <span className="font-semibold text-[#008577]" key="values">CSC/2023/0142;Tolu Adeyemi;CSC 401</span>],
            ]} />
          </AdminCard>
          <div className="flex flex-wrap gap-3"><AdminButton href="/admin/imports/confirm-source-replacement" variant="secondary">Replace file</AdminButton><AdminButton href="/admin/imports/spreadsheet-preview">Refresh preview</AdminButton></div>
        </div>
        <div className="grid gap-4">
          <InfoCard title="When a CSV needs repair">
            <DetailRow label="Unbalanced quotes or columns" value="Open the listed source row in the original file and correct its cells. Re-export the file, then replace it here." />
            <DetailRow label="Unreadable names" value="Save as UTF-8 to preserve accents and non-English letters." />
            <DetailRow label="Headers unavailable" value="Choose the correct row or add a unique label to each source column." />
          </InfoCard>
          <AdminNotice title="Mapping is unavailable">Confirm a readable preview first. Changing parse settings clears any earlier column mapping.</AdminNotice>
        </div>
      </div>
    </div>
  );
}

function FixRegistrationRowView() {
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <ImportPageHeader title="Correct a registration row" description="Source row 18 · INVALID_IDENTIFIER · Draft edit only · No student record has changed." />
      <ImportProgress current={4} completed={[1, 2, 3]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Original spreadsheet values">
            <AdminTable headers={["Matric number", "Student name", "Course"]} rows={[["CSC/2023/0104", "Daniel Eze", <span className="font-semibold text-[#008577]" key="course">CSC 401</span>]]} />
          </AdminCard>
          <AdminCard title="Resolve the identifier format">
            <p className="mb-3 text-xs leading-relaxed text-[#607b80]">Use the institution’s recorded matric number. This edit is applied to the draft row, not to the uploaded file.</p>
            <div className="grid gap-3">
              <Field label="Matric number *" value="CSC/2023/0104" />
              <SelectField label="Course offering *" value="CSC 401 · Artificial Intelligence · Semester 1" options={["CSC 401 · Artificial Intelligence · Semester 1", "CSC 403 · Computer Networks · Semester 1"]} />
            </div>
            {saved ? <p aria-live="polite" className="mb-0 mt-3 text-xs text-[#845812]">Draft row updated in this demo only; no student record changed.</p> : null}
            <div className="mt-3 flex flex-wrap gap-2"><AdminButton variant="secondary" onClick={() => setSaved(false)}>Discard edit</AdminButton><AdminButton onClick={() => setSaved(true)}>Save &amp; revalidate row</AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4">
          <AdminNotice title="Verify the intended student" tone="amber">The source value has the letter O where a digit is required. Use the official directory to verify the correction; do not guess.</AdminNotice>
          <InfoCard title="Other available resolutions">
            <DetailRow label="Missing required data" value="Fill the required value or exclude the row." />
            <DetailRow label="Unknown course" value="Select an active in-scope offering or correct and re-upload the source." />
            <DetailRow label="Student not found" value="Ask the directory administrator to add or correct the account outside this import." />
          </InfoCard>
          <AdminButton className="justify-self-start" variant="secondary" onClick={() => setSaved(true)}>Exclude this row</AdminButton>
        </div>
      </div>
    </div>
  );
}

function ResolveIdentityConflictView() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div>
      <ImportPageHeader title="Resolve an identity conflict" description="Source row 64 · Exact matric ID found in the directory; the spreadsheet name differs." />
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Compare the source and directory">
            <AdminTable headers={["Record", "Matric number", "Student name", "School email"]} rows={[
              ["Uploaded row 64", "CSC/2023/0081", "Amina Bello", <span className="font-semibold text-[#008577]" key="mail">amina.bello@university.edu.ng</span>],
              ["Institution directory", "CSC/2023/0081", "Amina Bello", <span className="font-semibold text-[#008577]" key="mail">amina.bello@university.edu.ng</span>],
            ]} />
          </AdminCard>
          <AdminCard title="Confirm an exact directory identity">
            <p className="mb-3 text-xs leading-relaxed text-[#607b80]">Confirm only if the institution’s records establish it is the same student. The uploaded spelling will not replace the directory name.</p>
            <Field label="Resolution reason *" value="Verified the exact matric ID and school email in the registrar’s directory." />
            {confirmed ? <p aria-live="polite" className="mb-0 mt-3 text-xs text-[#845812]">Demo identity review only; no registration has been changed.</p> : null}
            <div className="mt-3 flex flex-wrap gap-2"><AdminButton variant="secondary">Correct source values</AdminButton><AdminButton onClick={() => setConfirmed(true)}>Confirm identity &amp; revalidate</AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4">
          <AdminNotice title="No automatic identity merges" tone="amber">An exact matric match anchors this review. If the ID and email point to different people, confirmation is blocked until the directory is corrected.</AdminNotice>
          <InfoCard title="If you cannot verify the match">
            <DetailRow label="Similar name only" value="A suggestion is not an exact identity. Confirm an official identifier first." />
            <DetailRow label="Conflicting exact identifiers" value="Do not select a person from a fuzzy match. Exclude the row or send it to the registrar." />
          </InfoCard>
          <AdminButton className="justify-self-start" variant="secondary">Exclude this row</AdminButton>
        </div>
      </div>
    </div>
  );
}

function ExistingRegistrationView() {
  return (
    <div>
      <ImportPageHeader title="Review duplicate registrations" description="Source rows 201 and 312 · CSC/2023/0142 · CSC 401 · Semester 1" />
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Duplicate comparison">
            <AdminTable headers={["Where", "Identity", "Offering", "Result"]} rows={[
              ["Source row 201", "CSC/2023/0142", "CSC 401 · S1", <span className="font-semibold text-[#008577]" key="same">Same source key</span>],
              ["Source row 312", "CSC/2023/0142", "CSC 401 · S1", <span className="font-semibold text-[#008577]" key="same">Same source key</span>],
              ["Existing registration", "CSC/2023/0142", "CSC 401 · S1", <span className="font-semibold text-[#008577]" key="active">Active · No change</span>],
            ]} />
          </AdminCard>
          <AdminCard title="Keep the existing registration">
            <p className="m-0 text-sm leading-relaxed text-[#607b80]">The exact student and offering are already registered. Mark the uploaded rows as no change. Existing attendance records stay untouched.</p>
            <div className="mt-3 flex flex-wrap gap-2"><AdminButton href="/admin/imports/validate" variant="secondary">Back to validation</AdminButton><AdminButton href="/admin/imports/preview">Confirm no change</AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4">
          <InfoCard title="How duplicates are handled">
            <DetailRow label="Repeated source rows" value="Keep one validated row for a new registration when the source rows agree. Conflicting values require review." />
            <DetailRow label="Existing registrations" value="Report as no change; do not reinsert or overwrite." />
            <DetailRow label="Dropped or conflicting status" value="This add-only import does not reactivate, withdraw or change status. Use the scoped registration process." />
          </InfoCard>
          <AdminNotice title="Stable registration key">The server checks the verified student and term-specific offering again before committing.</AdminNotice>
        </div>
      </div>
    </div>
  );
}

function ScopeChangedView() {
  return (
    <div>
      <ImportPageHeader title="This import is outside your scope" description="The server could not confirm access to the selected department or offering. No registrations were changed." />
      <ImportProgress current={4} completed={[1, 2, 3]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="Action blocked by current permissions" tone="red">Your access changed after this draft was created, or the selected offering belongs to a different department.</AdminNotice>
          <AdminCard title="Check the authorised scope">
            <p className="mb-3 text-sm leading-relaxed text-[#607b80]">Return to Registration imports to choose an available department and term. You cannot change your role from this workflow.</p>
            <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports">Return to imports</AdminButton><AdminButton variant="secondary">Contact administrator</AdminButton></div>
          </AdminCard>
        </div>
        <InfoCard title="What happens next">
          <DetailRow label="Draft access" value="If access is restored, reopen the job and run validation again." />
          <DetailRow label="Sensitive source data" value="Rows are not displayed while you lack permission." />
          <DetailRow label="Audit reference" value="Access event EVT-9083 · 7 Dec 2026, 14:24" />
        </InfoCard>
      </div>
    </div>
  );
}

function PreviewExpiredView() {
  return (
    <div>
      <ImportPageHeader title="This preview is out of date" description="Preview P-027.1 can no longer be committed. No registrations were written." />
      <ImportProgress current={5} completed={[1, 2, 3, 4]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="The underlying records changed" tone="amber">An offering changed or another job added registrations after validation. Refresh to see what is still eligible.</AdminNotice>
          <AdminCard title="Revalidate this draft">
            <p className="mb-3 text-sm leading-relaxed text-[#607b80]">Your spreadsheet and staged corrections are kept. New conflicts or no-change rows may appear. You must approve the updated preview before committing.</p>
            <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/validate" variant="secondary">Back to validation</AdminButton><AdminButton href="/admin/imports/validate">Revalidate 480 rows <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4"><InfoCard title="Previous snapshot"><DetailRow label="Preview revision" value="P-027.1 · superseded" /><DetailRow label="Scope" value="Computer Science · 2026/27 · Semester 1" /><DetailRow label="Previous selection" value="462 ready · 18 proposed exclusions" /></InfoCard><AdminBadge tone="amber">Commit unavailable</AdminBadge></div>
      </div>
    </div>
  );
}

function ValidationProgressView() {
  return (
    <div>
      <ImportPageHeader title="Validating 480 source rows" description="Validation V-027.2 · Checks only · Your draft has not been committed." />
      <ImportProgress current={4} completed={[1, 2, 3]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <AdminCard title="Checking registrations against current records">
          <p className="mb-3 text-sm text-[#607b80]">The server validates field formats, exact directory identities, duplicates and offering access.</p>
          <ProgressBar value={58} />
          <p className="mb-2 mt-2 text-xs font-semibold text-[#24494e]">278 of 480 rows checked　·　Last updated just now</p>
          <div className="mb-3 flex flex-wrap gap-3 text-[10px] text-[#5c767b]"><span><Check className="mr-1 inline" size={12} />File structure</span><span><Check className="mr-1 inline" size={12} />Column mapping</span><span><Circle className="mr-1 inline" size={8} />Directory and offering checks</span></div>
          <AdminButton href="/admin/imports">Back to import jobs</AdminButton>
        </AdminCard>
        <div className="grid gap-4"><AdminNotice title="You can leave this page">Reopen IMP-027 to see validation progress or the row issues when it completes.</AdminNotice><InfoCard title="If validation cannot finish"><DetailRow label="Temporary outage" value="Retry validation with the same draft and mapping." /><DetailRow label="File or scope changed" value="Return to the relevant step and then run a fresh validation." /></InfoCard></div>
      </div>
    </div>
  );
}

function NoEligibleView() {
  return (
    <div>
      <ImportPageHeader title="No registrations are ready" description="Validation ended · 24 source rows · No additions can be previewed." />
      <ImportProgress current={4} completed={[1, 2, 3]} />
      <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ImportStat label="Ready" value="0" note="A commit is not available" /><ImportStat label="Errors" value="10" note="Correct source values" /><ImportStat label="Needs review" value="4" note="Unresolved identity" /><ImportStat label="No change" value="10" note="Already registered" /></div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="Nothing new will be added" tone="amber">The valid rows already exist. Fix the remaining rows or replace the source file, then validate again to continue.</AdminNotice>
          <AdminCard title="Examples"><AdminTable headers={["Row", "Reason", "Resolution"]} rows={[
            ["5", "Student identifier missing", <AdminAction href="/admin/imports/fix-registration-row" key="fix">Correct source</AdminAction>],
            ["9", "Course offering closed", <AdminAction href="/admin/imports/fix-registration-row" key="offer">Choose eligible offering</AdminAction>],
            ["12", "Registration already active", <span className="font-semibold text-[#008577]" key="noop">No change</span>],
          ]} /></AdminCard>
          <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/confirm-source-replacement" variant="secondary">Replace source</AdminButton><AdminDownloadButton filename="IMP-027-issues.csv" contents={"row,issue,status\n18,Student identifier missing,Error\n64,Identity conflict,Review required\n129,Course offering closed,Error"} variant="primary">Download issue report</AdminDownloadButton></div>
        </div>
        <InfoCard title="Available recovery"><DetailRow label="Fix a row" value="Edit the staged value and revalidate." /><DetailRow label="Replace the source" value="A replacement file clears the parse preview, mapping and validation." /><DetailRow label="Keep your progress" value="Return to imports and resume this draft later." /></InfoCard>
      </div>
    </div>
  );
}

function UploadingView() {
  return (
    <div>
      <ImportPageHeader title="Uploading your registration file" description="cs_s1_2026.xlsx · 84 KB · Computer Science · 2026/27 · Semester 1" />
      <ImportProgress current={1} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <AdminCard title="Reading file safely">
          <p className="mb-3 text-sm leading-relaxed text-[#607b80]">The selected file is being uploaded. The server checks its type and structure before showing a preview.</p>
          <AdminBadge tone="green">●　Uploading</AdminBadge>
          <ProgressBar className="mt-3" value={72} />
          <p className="mb-3 mt-2 text-xs font-semibold text-[#24494e]">60 of 84 KB uploaded　·　72%</p>
          <AdminButton variant="secondary" href="/admin/imports/file-rejected">Cancel upload</AdminButton>
        </AdminCard>
        <div className="grid gap-4"><AdminNotice title="No registrations are changed">A completed upload opens the file preview. A connection loss leaves the original spreadsheet unchanged.</AdminNotice><InfoCard title="If upload is interrupted"><DetailRow label="Before the server accepts the file" value="Choose Retry upload or select a replacement file." /><DetailRow label="After file acceptance" value="Resume the draft from import history to avoid uploading it again." /></InfoCard></div>
      </div>
    </div>
  );
}

function MappingIncompleteView() {
  return (
    <div>
      <ImportPageHeader title="Finish the required mappings" description="cs_s1_2026.xlsx · Registrations · Validation is unavailable until the required fields are mapped correctly." />
      <ImportProgress current={3} completed={[1, 2]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="Two mapping issues need attention" tone="red">Matric number is mapped twice and Course code is missing. The preview cannot proceed until both are resolved.</AdminNotice>
          <AdminCard title="Column mapping"><AdminTable headers={["Source column", "Map to", "Status"]} rows={[
            ["Matric No", "Matric number *", <span className="font-semibold text-[#008577]" key="duplicate">Duplicate destination</span>],
            ["Student Number", "Matric number *", <span className="font-semibold text-[#008577]" key="duplicate">Duplicate destination</span>],
            ["Name", "Student name *", <span className="font-semibold text-[#008577]" key="mapped">Mapped</span>],
            ["Module", "Select destination", <span className="font-semibold text-[#008577]" key="required">Course code required</span>],
          ]} /></AdminCard>
          <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/spreadsheet-preview" variant="secondary">Back to file preview</AdminButton><AdminButton disabled>Validate rows</AdminButton></div>
        </div>
        <InfoCard title="How to clear these issues"><DetailRow label="Resolve duplicates" value="Choose the column verified against the school directory; ignore the other column." /><DetailRow label="Map the offering code" value="Select the actual course column. If it is missing from the spreadsheet, replace the file." /><DetailRow label="Check required mappings" value="Matric number, student name and course code must each be mapped once." /></InfoCard>
      </div>
    </div>
  );
}

function ImportRunningView() {
  return (
    <div>
      <ImportPageHeader title="Your import is running" description="Job IMP-027 · Commit accepted at 14:25 · You can safely leave this page." />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <AdminCard title="Writing approved registrations">
          <p className="mb-3 text-sm text-[#607b80]">The job runs on the server. This page checks for updates automatically.</p>
          <AdminBadge tone="green">●　Processing</AdminBadge>
          <ProgressBar className="mt-3" value={66} />
          <p className="mb-2 mt-2 text-xs font-semibold text-[#24494e]">296 of 462 eligible rows processed　·　Last updated 14:26</p>
          <div className="mb-3 flex flex-wrap gap-3 text-[10px] text-[#5c767b]"><span><Check className="mr-1 inline" size={12} />Preview snapshot verified</span><span><Check className="mr-1 inline" size={12} />Scope verified</span><span>○ Applying rows</span><span>○ Generating receipt</span></div>
          <AdminButton href="/admin/imports">Back to import jobs</AdminButton>
        </AdminCard>
        <div className="grid gap-4"><InfoCard title="Import snapshot"><DetailRow label="Accepted job" value="IMP-027 · Preview P-027.2" /><DetailRow label="In scope" value="Computer Science · 2026/27 · Semester 1" /><DetailRow label="Excluded" value="18 rows were excluded at approval and will not be written." /></InfoCard><AdminNotice title="Do not upload it again">Reopening the job returns the current server status, even if your connection drops.</AdminNotice></div>
      </div>
    </div>
  );
}

function ReconnectingView() {
  return (
    <div>
      <ImportPageHeader title="We’re checking your import status" description="IMP-027 · Connection interrupted · Last server update at 14:26" />
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="No new job will be started" tone="amber">The server may still be processing the approved snapshot. Reconnect to fetch the status; do not submit or upload it again.</AdminNotice>
          <AdminCard title="296 of 462 processed">
            <p className="mb-3 text-sm text-[#607b80]">This count is from the last confirmed server update. It is not a final result.</p>
            <ProgressBar value={66} />
            <div className="mt-3 flex flex-wrap gap-2"><AdminButton href="/admin/imports">Back to import jobs</AdminButton><AdminButton><RefreshCw aria-hidden="true" size={13} />Refresh job status</AdminButton></div>
          </AdminCard>
        </div>
        <InfoCard title="Recovery reference"><DetailRow label="Job to reopen" value="IMP-027" /><DetailRow label="Preview" value="P-027.2 · Same approval" /><DetailRow label="If status remains unavailable" value="Check again later from import history or share the job reference with support." /></InfoCard>
      </div>
    </div>
  );
}

function PartialResultView() {
  return (
    <div>
      <ImportPageHeader title="Import finished with exceptions" description="IMP-027 · Partial result · Existing successes are saved and won’t be repeated." action={<AdminDownloadButton filename="IMP-027-result.csv" contents={"row,course,outcome\n36,CSC 401,Retry required\n147,CSC 403,Retry required\n398,CSC 405,Retry required"}>Download result report</AdminDownloadButton>} />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ImportStat label="Committed" value="455" note="New registrations recorded" /><ImportStat label="Retryable failures" value="7" note="No registration written" /><ImportStat label="Excluded" value="18" note="Not part of the commit" /><ImportStat label="Total source rows" value="480" note="Tracked in the job receipt" /></div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Failed row sample"><AdminTable headers={["Row", "Offering", "Server result", "Next step"]} rows={[
            ["36", "CSC 401", "Temporary processing error", <AdminAction href="/admin/imports/retry-failed-rows" key="retry">Retry eligible</AdminAction>],
            ["147", "CSC 403", "Temporary processing error", <AdminAction href="/admin/imports/retry-failed-rows" key="retry">Retry eligible</AdminAction>],
            ["398", "CSC 405", "Temporary processing error", <AdminAction href="/admin/imports/retry-failed-rows" key="retry">Retry eligible</AdminAction>],
          ]} /></AdminCard>
          <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/import-audit-detail" variant="secondary">View audit detail</AdminButton><AdminButton href="/admin/imports/retry-failed-rows">Review 7 failed rows <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
        </div>
        <div className="grid gap-4"><AdminNotice title="Retry failures only" tone="amber">A retry revalidates only unsuccessful rows and may identify new conflicts. It never repeats the 455 recorded registrations or adds the 18 excluded rows.</AdminNotice><InfoCard title="Export options"><DetailRow label="Failure report" value="Original row, reason, and suggested action." /><DetailRow label="Receipt" value="Approval snapshot and row-by-row results." /></InfoCard></div>
      </div>
    </div>
  );
}

function RetryFailedRowsView() {
  const [reviewed, setReviewed] = useState(true);
  return (
    <div>
      <ImportPageHeader title="Review failed rows before retrying" description="Retry draft RT-027.1 · Parent IMP-027 · 7 previously unsuccessful rows only" />
      <ImportProgress current={5} completed={[1, 2, 3, 4]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3"><ImportStat label="Revalidated" value="7" note="Eligible to retry" /><ImportStat label="Already recorded" value="455" note="Not sent again" /><ImportStat label="Excluded" value="18" note="Not in this retry" /></div>
          <AdminCard title="Retry 7 registrations">
            <p className="mb-3 text-sm leading-relaxed text-[#607b80]">Revalidation found these seven rows still eligible. A separate linked job will run the retry after your approval.</p>
            <Field label="Retry reason *" value="Temporary processing errors resolved. Retrying failed rows only." />
            <label className="mt-3 flex items-center gap-2 text-xs text-[#24494e]"><input checked={reviewed} className="accent-[#008577]" onChange={(event) => setReviewed(event.target.checked)} type="checkbox" />I reviewed the revalidated retry selection.</label>
            <div className="mt-3 flex gap-2"><AdminButton href="/admin/imports/partial-import-result" variant="secondary">Back to partial result</AdminButton><AdminButton disabled={!reviewed} href="/admin/imports/import-running">Commit retry <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4"><InfoCard title="If a retry is blocked"><DetailRow label="Permissions changed" value="Return to an authorised scope. No retry is queued." /><DetailRow label="Conflicting data" value="Return to validation and resolve or exclude new issues." /><DetailRow label="Already registered" value="Show as no change rather than rewriting the registration." /></InfoCard><AdminNotice title="Retries are tracked separately">The final receipt links the parent import to its retry job.</AdminNotice></div>
      </div>
    </div>
  );
}

function ImportCompleteView() {
  return (
    <div>
      <ImportPageHeader title="Registration import complete" description="IMP-027 and retry RT-027.1 · Finished 7 Dec 2026, 14:34 · Computer Science · 2026/27 · Semester 1" action={<AdminDownloadButton filename="IMP-027-receipt.txt" contents={"AttendFlow registration import receipt\nJob: IMP-027 + RT-027.1\nAdded: 462\nExcluded: 18\nOverwritten: 0\nScope: Computer Science · Semester 1, 2026/27"}>Download final receipt</AdminDownloadButton>} />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <AdminNotice className="mb-4 mt-4" title="462 registrations added"><span className="text-[#294e53]">455 were added by the original job, and 7 were added by the linked retry. The 18 approved exclusions were not written.</span></AdminNotice>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ImportStat label="New registrations" value="462" note="Recorded across 3 offerings" /><ImportStat label="Excluded" value="18" note="Export or correct separately" /><ImportStat label="Retryable rows" value="0" note="All approved rows processed" /><ImportStat label="Records overwritten" value="0" note="Add-only commit" /></div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(290px,0.8fr)]">
        <AdminCard title="Final results by offering"><AdminTable headers={["Offering", "Added", "Excluded"]} rows={[
          ["CSC 401 · Artificial Intelligence", "150", "7"],
          ["CSC 403 · Computer Networks", "145", "6"],
          ["CSC 405 · Machine Learning", "167", "5"],
        ]} /></AdminCard>
        <InfoCard title="Next steps"><DetailRow label="Review imported offerings" value="Check registrations in Course offerings." /><DetailRow label="Work through exclusions" value="Download the 18 rows of issues. Upload corrections as a separate import." /></InfoCard>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><AdminButton href="/admin/imports/import-audit-detail" variant="secondary">View import audit</AdminButton><AdminButton href="/admin/imports">Return to import jobs</AdminButton><AdminDownloadButton filename="IMP-027-excluded.csv" contents={"row,student,reason\n18,CSC/2023/0104,Invalid identifier\n64,Amina Bello,Identity conflict\n129,CSC/2023/0240,Unknown course"}>Download excluded rows</AdminDownloadButton></div>
    </div>
  );
}

function ImportAuditDetailView() {
  return (
    <div>
      <ImportPageHeader title="Import audit detail" description="IMP-027 · Read-only · Append-only audit trail · Institution timezone" action={<AdminDownloadButton filename="IMP-027-audit.txt" contents={"10:12:01 · Upload received · registrations.xlsx\n10:12:08 · Preview created · P-027.2\n10:14:46 · Validation completed · 462 ready, 18 excluded\n10:19:14 · Commit completed · 462 added"}>Export audit detail</AdminDownloadButton>} />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Audit timeline" description="7 Dec 2026 · Original import and linked retry">
            <AdminTable headers={["Time", "Actor", "Event", "Outcome"]} rows={[
              ["14:20", "Institution admin", "Source and mapping approved", <strong className="text-[#008577]" key="outcome">480 staged rows</strong>],
              ["14:25", "Institution admin", "P-027.2 confirmed", <strong className="text-[#008577]" key="outcome">462 approved · 18 excluded</strong>],
              ["14:30", "Import service", "IMP-027 completed", <strong className="text-[#008577]" key="outcome">455 added · 7 retryable</strong>],
              ["14:32", "Institution admin", "Retry RT-027.1 committed", <strong className="text-[#008577]" key="outcome">7 rows approved</strong>],
              ["14:34", "Import service", "Retry completed", <strong className="text-[#008577]" key="outcome">7 added · 0 pending</strong>],
            ]} />
          </AdminCard>
          <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/import-complete" variant="secondary">Back to receipt</AdminButton><AdminDownloadButton filename="IMP-027-row-outcomes.csv" contents={"row,student,outcome\n1,CSC/2023/0142,Added\n2,CSC/2023/0143,Added\n18,CSC/2023/0104,Excluded"}>Download row outcomes</AdminDownloadButton></div>
        </div>
        <InfoCard title="Snapshot and actor">
          <DetailRow label="Source fingerprint" value="cs_s1_2026.xlsx · SHA-256 6a81…9e4d" />
          <DetailRow label="Approval and reason" value="Preview P-027.2 · Registrar file approved for semester registration." />
          <DetailRow label="Permission scope" value="Computer Science · 2026/27 · Semester 1" />
          <DetailRow label="Sensitive details" value="Row-level personal data is visible only to authorised administrators." />
        </InfoCard>
      </div>
    </div>
  );
}

function ImportStoppedView() {
  return (
    <div>
      <ImportPageHeader title="Import stopped before writing" description="Job IMP-027 · Confirmed by the server · 0 registrations added" />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <div className="grid gap-4">
          <AdminNotice title="No rows were written" tone="red">The server stopped the job before recording any registrations. The original file and staged decisions are still available.</AdminNotice>
          <div className="grid gap-3 sm:grid-cols-3"><ImportStat label="Committed" value="0" note="No attendance affected" /><ImportStat label="Approved, not written" value="462" note="Revalidate before retry" /><ImportStat label="Excluded" value="18" note="Original approval unchanged" /></div>
          <AdminCard title="Review a fresh preview">
            <p className="mb-3 text-sm leading-relaxed text-[#607b80]">Check the latest validation results before confirming a new commit. If the server cannot confirm what was written, check the original job status instead.</p>
            <div className="flex flex-wrap gap-2"><AdminDownloadButton filename="IMP-027-failures.csv" contents={"row,course,reason\n36,CSC 401,Temporary processing error\n147,CSC 403,Temporary processing error\n398,CSC 405,Temporary processing error"}>Download failure report</AdminDownloadButton><AdminButton href="/admin/imports/validate">Revalidate draft <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
          </AdminCard>
        </div>
        <InfoCard title="Failure details"><DetailRow label="Job reference" value="IMP-027 · Preview P-027.2" /><DetailRow label="Server state" value="Stopped before any write · Service temporarily unavailable" /><DetailRow label="Next step" value="Revalidate when the service is available. An updated approval is required before retry." /></InfoCard>
      </div>
    </div>
  );
}

function ReviewRowOutcomesView() {
  return (
    <div>
      <ImportPageHeader title="Review every source row outcome" description="Final receipt · IMP-027 and RT-027.1 · 480 rows accounted for" action={<AdminDownloadButton filename="IMP-027-row-outcomes.csv" contents={"row,student,course,outcome\n1,CSC/2023/0142,CSC 401,Added\n18,CSC/2023/0104,CSC 401,Excluded\n36,CSC/2023/0146,CSC 401,Added"}>Download row outcomes</AdminDownloadButton>} />
      <ImportProgress current={6} completed={[1, 2, 3, 4, 5]} />
      <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ImportStat label="Source rows" value="480" note="Original numbering preserved" /><ImportStat label="Added by original job" value="455" note="IMP-027" /><ImportStat label="Added by retry" value="7" note="RT-027.1" /><ImportStat label="Excluded" value="18" note="Fix and upload separately" /></div>
      <AdminCard title="Row results">
        <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-[#607b80]"><span>All rows 480　·　Added 462　·　Excluded 18</span><span aria-hidden="true">|</span><input aria-label="Search row outcomes" className="min-h-7 min-w-[200px] flex-1 border-0 text-xs outline-none placeholder:text-[#607b80]" placeholder="Search row or matric" /></div>
        <AdminTable headers={["Source row", "Identifier", "Offering", "Outcome", "Detail"]} rows={[
          ["18", "CSC/2023/0104", "CSC 401", "Excluded", <span className="font-semibold text-[#008577]" key="detail">Identifier format invalid</span>],
          ["36", "CSC/2023/0216", "CSC 401", "Added by retry", <span className="font-semibold text-[#008577]" key="detail">RT-027.1 recorded</span>],
          ["64", "CSC/2023/0081", "CSC 403", "Excluded", <span className="font-semibold text-[#008577]" key="detail">Identity not confirmed</span>],
          ["201", "CSC/2023/0142", "CSC 401", "Excluded", <span className="font-semibold text-[#008577]" key="detail">Existing registration under review</span>],
          ["398", "CSC/2023/0255", "CSC 405", "Added by retry", <span className="font-semibold text-[#008577]" key="detail">RT-027.1 recorded</span>],
        ]} />
      </AdminCard>
      <div className="mt-4 flex flex-wrap gap-2"><AdminButton href="/admin/imports/import-complete" variant="secondary">Back to final receipt</AdminButton><AdminDownloadButton filename="IMP-027-excluded.csv" contents={"row,student,reason\n18,CSC/2023/0104,Invalid identifier\n64,Amina Bello,Identity conflict"}>Download excluded rows</AdminDownloadButton></div>
    </div>
  );
}

function ConfirmSourceReplacementView() {
  return (
    <div>
      <ImportPageHeader title="Replace the source file?" description="Draft IMP-027 · This action does not modify registrations." />
      <ImportProgress current={2} completed={[1]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
        <AdminCard title="Start over with a different source">
          <p className="mb-3 text-sm leading-relaxed text-[#607b80]">Replacing the spreadsheet clears the current sheet selection, column mappings, validation results and staged row resolutions.</p>
          <AdminNotice className="mb-3" title="Keep a copy of your work" tone="amber">Export the current issue report before replacing the file if you need the original row numbers or resolution notes.</AdminNotice>
          <div className="flex flex-wrap gap-2"><AdminButton href="/admin/imports/spreadsheet-preview" variant="secondary">Keep current file</AdminButton><AdminButton href="/admin/imports">Replace source file</AdminButton></div>
        </AdminCard>
        <InfoCard title="What is preserved"><DetailRow label="Draft scope" value="Computer Science · 2026/27 · Semester 1" /><DetailRow label="Historical records" value="Previously committed import jobs and their receipts are unchanged." /></InfoCard>
      </div>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <AdminCard title={title}><div className="grid gap-3">{children}</div></AdminCard>;
}

function Field({ label, value }: { label: string; value: string }) {
  return <label className="grid gap-1.5 text-[11px] font-semibold text-[#31565b]">{label}<input className="min-h-[40px] w-full rounded-lg border border-[#d4e2e3] bg-white px-3 text-xs text-[#284a50] outline-none focus:border-[#008577] focus:ring-2 focus:ring-[#008577]/10" defaultValue={value} /></label>;
}

function SelectField({ label, value, options }: { label: string; value: string; options: string[] }) {
  return <label className="grid gap-1.5 text-[11px] font-semibold text-[#31565b]">{label}<select className="min-h-[40px] w-full rounded-lg border border-[#d4e2e3] bg-white px-3 text-xs text-[#284a50] outline-none focus:border-[#008577]" defaultValue={value}>{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
}

function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  return <div aria-label={`${value}% complete`} className={`h-[9px] overflow-hidden rounded-full bg-[#dce9e7] ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><span className="block h-full rounded-full bg-[#008577]" style={{ width: `${value}%` }} /></div>;
}

function ImportStat({ label, value, note }: { label: string; value: string; note: string }) {
  return <div className="min-h-[106px] rounded-2xl border border-[#d9e5e5] bg-white px-4 py-3.5"><p className="m-0 text-[10px] font-medium text-[#607b80]">{label}</p><p className="mb-0 mt-1 text-[28px] font-semibold leading-none tracking-tight text-[#153b3f]">{value}</p><p className="mb-0 mt-1.5 text-[10px] leading-tight text-[#688187]">{note}</p></div>;
}
