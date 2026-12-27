"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Upload } from "lucide-react";
import {
  AdminAction,
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminDownloadButton,
  AdminMetricCard,
  AdminNotice,
  AdminTable,
  DetailRow,
  ImportPageHeader,
  ImportProgress,
} from "./admin-ui";
import { ImportStatusView } from "./admin-import-status-views";
import { isImportStatusState } from "./admin-import-routes";
import { Select } from "@/components/ui/select";

const field = "h-10 w-full rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] text-[#0f2426] outline-none transition focus:border-[#0d7c6e] focus:ring-2 focus:ring-[#0d7c6e]/10";
const label = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";

export function AdminImportView({ state = "" }: { state?: string }) {
  if (state === "" || state === "file-rejected") return <UploadView rejected={state === "file-rejected"} />;
  if (state === "spreadsheet-preview") return <SpreadsheetPreviewView />;
  if (state === "map") return <MappingView />;
  if (state === "validate") return <ValidationView />;
  if (state === "preview" || state === "preview-changes") return <ChangesPreviewView />;
  if (state === "confirm" || state === "confirm-import") return <CommitConfirmationView />;
  if (isImportStatusState(state)) return <ImportStatusView state={state} />;
  return <UploadView />;
}

function ImportHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return <ImportPageHeader title={title} description={description} action={action} />;
}

function UploadView({ rejected = false }: { rejected?: boolean }) {
  const [fileName, setFileName] = useState("");
  return (
    <div>
      <ImportHeader title={rejected ? "This file can’t be opened" : "Import registrations"} description={rejected ? "Upload stopped during file checks. No registrations or import preview were created." : "Add students to an offering from a spreadsheet. Nothing is changed until you approve a validated preview."} action={<a className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#d3e0e1] bg-white px-4 text-xs font-semibold text-[#21484e] sm:min-w-[218px]" download="attendflow-registration-template.csv" href="data:text/csv;charset=utf-8,Matric%20number%2CStudent%20name%2CCourse%20code%0ACSC%2F2023%2F0142%2CTolu%20Adeyemi%2CCSC%20401">Download CSV template</a>} />
      <ImportProgress current={1} />
      {rejected ? <AdminNotice className="my-4" title="Password-protected workbook" tone="red">registrations_dec.xlsx · Remove password protection and save an unprotected XLSX, or export the registration sheet as UTF-8 CSV.</AdminNotice> : null}
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title={rejected ? "Replace the rejected file" : "Start with your registration file"}>
            {!rejected ? (
              <div className={`${label} mb-3`}>
                <span>Department and teaching period</span>
                <Select
                  ariaLabel="Department and teaching period"
                  defaultValue="Computer Science · 2026/27 · Semester 1"
                  options={[
                    "Computer Science · 2026/27 · Semester 1",
                    "Mathematics · 2026/27 · Semester 1",
                  ]}
                />
              </div>
            ) : <p className="mb-3 text-xs text-[#607b80]">Your department and teaching period remain selected.</p>}
            <label className="flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#b6d4cc] bg-[#f4faf8] px-4 text-center transition hover:border-[#0d7c6e] hover:bg-[#ebf6f3]">
              <span className="grid size-11 place-items-center rounded-full border border-[#cde8df] bg-white text-[#0d7c6e]">
                <Upload aria-hidden="true" size={19} />
              </span>
              <span className="mt-3 text-[15px] font-semibold text-[#0f2426]">Drop a CSV or XLSX file here</span>
              <span className="mt-1 text-[12px] text-[#5a6d70]">1 file at a time · Up to 10 MB · No macros or passwords</span>
              <span className="mt-3.5 inline-flex h-9 items-center justify-center rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white shadow-[0_1px_2px_rgba(12,36,38,0.12)]">Browse files</span>
              <input accept=".csv,.xlsx" className="sr-only" onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name ?? "")} type="file" />
            </label>
            {fileName ? <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f0f6f5] px-3 py-2 text-xs text-[#36585e]"><span>{fileName} · local demo selection</span><AdminButton href="/admin/imports/spreadsheet-preview" variant="primary">Continue to file preview <ArrowRight aria-hidden="true" size={13} /></AdminButton></div> : null}
          </AdminCard>
          {!rejected ? <AdminCard title="Recent import jobs">
            <AdminTable headers={["Job", "File", "Outcome"]} rows={[
              ["IMP-026", "cs_s1_prior.csv", <AdminAction href="/admin/imports/import-complete" key="outcome">Complete · View receipt</AdminAction>],
              ["IMP-025", "registration_draft.xlsx", <AdminAction href="/admin/imports/spreadsheet-preview" key="outcome">Draft · Resume</AdminAction>],
            ]} />
          </AdminCard> : null}
        </div>
        <div className="grid gap-4">
          <AdminCard title={rejected ? "Accepted files and limits" : "Before uploading"}>
            <div className="grid gap-3">
              <DetailRow label={rejected ? "Formats" : "Required fields"} value={rejected ? "CSV or XLSX. Legacy XLS, macro-enabled and unsupported files are rejected." : "Matric number, student name, course code."} />
              <DetailRow label={rejected ? "File checks" : "Protect identifier formatting"} value={rejected ? "Corrupt workbooks, empty files and files over 10 MB cannot proceed." : "Store matric numbers as text to preserve leading zeroes."} />
              <DetailRow label={rejected ? "For large files" : "Limit what you share"} value={rejected ? "Split at row boundaries, retaining the headers in each part. Import each file separately." : "Do not include passwords, biometric data, or unnecessary personal fields."} />
            </div>
          </AdminCard>
          {!rejected ? <AdminNotice title="Scope is enforced by the server">Only offerings you are authorised to manage can receive registrations. This import cannot create accounts or assign roles.</AdminNotice> : <a className="inline-flex min-h-10 items-center justify-center justify-self-start rounded-lg border border-[#d3e0e1] bg-white px-4 text-xs font-semibold text-[#21484e]" download="attendflow-registration-template.csv" href="data:text/csv;charset=utf-8,Matric%20number%2CStudent%20name%2CCourse%20code">Download template</a>}
        </div>
      </div>
    </div>
  );
}

function SpreadsheetPreviewView() {
  return (
    <div>
      <ImportHeader title="Choose the sheet and header row" description="cs_s1_2026.xlsx · 84 KB · Workbook read successfully. Select the data table the importer should use." action={<AdminButton variant="secondary" href="/admin/imports/map">Review file preview</AdminButton>} />
      <ImportProgress current={2} completed={[1]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Workbook settings">
            <div className="grid gap-3">
              <div className={label}>
                <span>Sheet</span>
                <Select
                  ariaLabel="Sheet"
                  defaultValue="Registrations · 480 data rows"
                  options={["Registrations · 480 data rows", "Notes", "Archive"]}
                />
              </div>
              <div className={label}>
                <span>Headers are on row</span>
                <Select
                  ariaLabel="Headers are on row"
                  defaultValue="2 · Row 1 contains a report title"
                  options={["2 · Row 1 contains a report title", "1"]}
                />
              </div>
            </div>
          </AdminCard>
          <AdminCard title="Source preview" description="Read-only sample · Original workbook row numbers">
            <AdminTable headers={["Row", "Matric no", "Full name", "Course"]} rows={[
              ["2 · Header", "Matric No", "Full Name", <span className="font-semibold text-[#008577]" key="course">Course</span>],
              ["3", "CSC/2023/0142", "Tolu Adeyemi", <span className="font-semibold text-[#008577]" key="course">CSC 401</span>],
              ["4", "CSC/2023/0081", "Amina Bello", <span className="font-semibold text-[#008577]" key="course">CSC 403</span>],
              ["5", "CSC/2023/0104", "Daniel Eze", <span className="font-semibold text-[#008577]" key="course">CSC 401</span>],
            ]} />
          </AdminCard>
          <div className="flex flex-wrap gap-3"><AdminButton href="/admin/imports" variant="secondary">Back to upload</AdminButton><AdminButton href="/admin/imports/map">Use this sheet <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
        </div>
        <div className="grid gap-4">
          <div className="pt-2"><h2 className="m-0 text-[17px] font-semibold text-[#173e43]">Reading this workbook</h2><div className="mt-4 grid gap-3"><DetailRow label="3 sheets found" value="Registrations · Notes · Archive. Only the selected sheet is used." /><DetailRow label="Hidden or filtered rows" value="The preview includes all data rows in the selected sheet, including hidden rows." /><DetailRow label="Merged or formula cells" value="Unmerge data cells and paste fixed values into identifiers before re-uploading." /></div></div>
          <AdminNotice title="480 data rows detected">Blank trailing rows are ignored. This is a file preview, not a registration change.</AdminNotice>
        </div>
      </div>
    </div>
  );
}

function MappingView() {
  return (
    <div>
      <ImportHeader title="Map the spreadsheet fields" description="cs_s1_2026.xlsx · Registrations · Headers on row 2 · 480 source rows" action={<AdminButton href="/admin/imports/spreadsheet-preview" variant="secondary">Review file preview</AdminButton>} />
      <ImportProgress current={3} completed={[1, 2]} />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Column mapping" description="Assign each required destination exactly once.">
            <AdminTable headers={["Source", "Example", "Destination", "Match"]} rows={[
              ["Matric No", "CSC/2023/0142", <SelectInline value="Matric number *" key="destination" />, <span className="font-semibold text-[#008577]" key="match">Exact header</span>],
              ["Full Name", "Tolu Adeyemi", <SelectInline value="Student name *" key="destination" />, <span className="font-semibold text-[#008577]" key="match">Suggested · Review</span>],
              ["Course", "CSC 401", <SelectInline value="Course code *" key="destination" />, <span className="font-semibold text-[#008577]" key="match">Exact header</span>],
              ["Email Address", "tolu@university.edu.ng", <SelectInline value="School email" key="destination" />, <span className="font-semibold text-[#008577]" key="match">Exact header</span>],
              ["Remarks", "New registration", <SelectInline value="Ignore column" key="destination" />, <span className="font-semibold text-[#008577]" key="match">Ignored</span>],
            ]} />
          </AdminCard>
          <AdminCard>
            <label className="flex items-start gap-2 text-xs font-medium text-[#26494e]"><input className="mt-0.5 accent-[#008577]" defaultChecked type="checkbox" />I reviewed the required fields and explicitly accepted the suggestion.</label>
            <div className="mt-3 flex flex-wrap gap-3"><AdminButton href="/admin/imports/spreadsheet-preview" variant="secondary">Back to file preview</AdminButton><AdminButton href="/admin/imports/validate">Validate 480 rows <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
          </AdminCard>
        </div>
        <div className="grid gap-4">
          <AdminNotice title="Suggestions are advisory">Suggestions never write data or merge people. Exact matric identity takes precedence over name similarity.</AdminNotice>
          <AdminCard title="Mapping rules">
            <div className="grid gap-3"><DetailRow label="Required destinations" value="Matric number, student name and course code." /><DetailRow label="One source, one destination" value="Remove duplicate mappings before validation." /><DetailRow label="Unmapped fields" value="Ignored columns do not enter the import." /></div>
          </AdminCard>
          <AdminBadge tone="green">3 required mapped</AdminBadge>
        </div>
      </div>
    </div>
  );
}

function ValidationView() {
  return (
    <div>
      <ImportHeader title="Validate before you import" description="cs_s1_2026.xlsx · Preview only · Checked against current academic records" action={<AdminDownloadButton filename="IMP-027-issues.csv" contents={"row,identifier,issue,status\n18,CSC/2023/0104,Identifier format,Error\n64,Amina Bello,Name differs from directory,Identity conflict\n129,CSC/2023/0240,Unknown offering CSC 409,Error\n201,Tolu Adeyemi,Already registered to CSC 401,Existing match"}>Download issue report</AdminDownloadButton>} />
      <ImportProgress current={4} completed={[1, 2, 3]} />
      <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard label="Ready" value="462" note="New registrations" />
        <AdminMetricCard label="Errors" value="12" note="Require correction or exclusion" />
        <AdminMetricCard label="Needs review" value="6" note="Identity or registration conflicts" />
        <AdminMetricCard label="Source rows" value="480" note="Original row numbers retained" />
      </div>
      <AdminCard title="Review rows that need attention">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#617b80]"><span>All 480　·　Ready 462　·　Errors 12　·　Needs review 6</span><span aria-hidden="true">|</span><input className="min-h-7 min-w-[240px] flex-1 border-0 text-xs outline-none placeholder:text-[#607b80]" placeholder="Search source row, code or student" /></div>
        <AdminTable headers={["Row", "Student / ID", "Issue", "Check", "Action"]} rows={[
          ["18", "CSC/2023/0104", "Identifier format", "Error", <AdminAction href="/admin/imports/fix-registration-row" key="fix">Correct row</AdminAction>],
          ["64", "Amina Bello", "Name differs from directory", "Identity conflict", <AdminAction href="/admin/imports/resolve-identity-conflict" key="review">Review identity</AdminAction>],
          ["129", "CSC/2023/0240", "Unknown offering CSC 409", "Error", <AdminAction href="/admin/imports/fix-registration-row" key="offering">Choose offering</AdminAction>],
          ["201", "Tolu Adeyemi", "Already registered to CSC 401", "Existing match", <AdminAction href="/admin/imports/existing-registration" key="existing">Review no-op</AdminAction>],
        ]} />
      </AdminCard>
      <div className="mt-4 grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <AdminNotice title="No rows have been written" tone="amber">Fix and revalidate rows, or explicitly exclude unresolved rows from the changes preview. No uncertain match is silently accepted.</AdminNotice>
        <div className="flex flex-wrap justify-end gap-2"><AdminButton href="/admin/imports/validate" variant="secondary">Revalidate</AdminButton><AdminButton href="/admin/imports/preview">Preview 462 ready <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
      </div>
    </div>
  );
}

function ChangesPreviewView() {
  return (
    <div>
      <ImportHeader title="Review exactly what will change" description="Preview P-027.2 · Read-only snapshot · Computer Science · 2026/27 · Semester 1" action={<AdminDownloadButton filename="IMP-027-preview.csv" contents={"action,course,record_count\nAdd registration,CSC 401,150\nAdd registration,CSC 403,145\nAdd registration,CSC 405,167\nNo change,CSC 401,1"}>Download preview</AdminDownloadButton>} />
      <ImportProgress current={5} completed={[1, 2, 3, 4]} />
      <div className="mb-4 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetricCard label="New registrations" value="462" note="Ready for this commit" />
        <AdminMetricCard label="Excluded rows" value="18" note="12 errors + 6 unresolved" />
        <AdminMetricCard label="Updates or removals" value="0" note="Add-only workflow" />
        <AdminMetricCard label="Total rows" value="480" note="Every row is accounted for" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <div className="grid gap-4">
          <AdminCard title="Changes grouped by offering">
            <AdminTable headers={["Offering", "Add", "Excluded"]} rows={[
              ["CSC 401 · Artificial Intelligence", "150", <strong className="text-[#008577]" key="excluded">7</strong>],
              ["CSC 403 · Computer Networks", "145", <strong className="text-[#008577]" key="excluded">6</strong>],
              ["CSC 405 · Machine Learning", "167", <strong className="text-[#008577]" key="excluded">5</strong>],
            ]} />
          </AdminCard>
          <AdminCard>
            <div className="grid gap-2 text-xs text-[#24494e]">
              <label className="flex items-center gap-2"><input className="accent-[#008577]" defaultChecked type="checkbox" />Exclude the 18 unresolved rows from this commit.</label>
              <label className="flex items-center gap-2"><input className="accent-[#008577]" defaultChecked type="checkbox" />I reviewed the exact offerings and counts shown above.</label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3"><AdminButton href="/admin/imports/validate" variant="secondary">Back to validation</AdminButton><AdminButton href="/admin/imports/confirm">Continue to confirm <ArrowRight aria-hidden="true" size={13} /></AdminButton></div>
          </AdminCard>
        </div>
        <AdminCard title="What this commit does">
          <div className="grid gap-3">
            <DetailRow label="Adds only eligible registrations" value="Student identities stay unchanged. No users, roles, attendance records or grades are modified." />
            <DetailRow label="Keeps excluded rows separate" value="Download issues and correct them in a separate validated draft." />
            <DetailRow label="Checks the snapshot again" value="If permissions or records change, revalidation and a new approval are required." />
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

function CommitConfirmationView() {
  return (
    <div>
      <ImportHeader title="Confirm registration import" description="Final approval · Preview P-027.2 · Computer Science · 2026/27 · Semester 1" />
      <div className="mt-4 grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <AdminCard title="Add 462 registrations?">
          <p className="mb-4 text-sm text-[#607a80]">This action queues the exact approved snapshot. Existing records will not be edited or deleted.</p>
          <AdminNotice className="mb-3" title="18 rows will be excluded">You can download these rows from the final receipt. They are not retried automatically.</AdminNotice>
          <label className={label}>Commit reason *<input className={`${field} mt-1`} defaultValue="Approved semester registration file from the Computer Science registrar." /></label>
          <div className="mt-3 flex flex-wrap gap-3"><AdminButton href="/admin/imports/preview" variant="secondary">Back to preview</AdminButton><AdminButton href="/admin/imports/import-running">Commit 462 registrations</AdminButton></div>
        </AdminCard>
        <AdminCard title="Commit details">
          <div className="grid gap-3">
            <DetailRow label="Import declaration" value="Add new registrations only." />
            <DetailRow label="Source" value="cs_s1_2026.xlsx · Registrations" />
            <DetailRow label="Approval actor" value="Institution administrator · recorded in the audit trail" />
            <DetailRow label="Retry safety" value="Resubmitting this confirmation cannot start a second job for the same approved snapshot." />
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

function SelectInline({ value }: { value: string }) {
  return (
    <Select
      ariaLabel={`Destination ${value}`}
      className="max-w-[180px]"
      defaultValue={value}
      options={value === "Ignore column" ? ["Ignore column"] : [value, "Ignore column"]}
      size="inline"
    />
  );
}
