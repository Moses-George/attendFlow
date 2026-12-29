"use client";

import { useMemo, useState, type DragEvent } from "react";
import { Download, FileCheck2, FileSpreadsheet, Upload } from "lucide-react";
import {
  AdminButton,
  AdminCard,
  AdminMetricCard,
  AdminNotice,
  AdminPageHeader,
  AdminTable,
} from "./admin-ui";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/toast-provider";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import {
  useGetAcademicPeriodsQuery,
} from "@/store/api/academic-api";
import {
  useGetAcademicYearsQuery,
  useGetCurrentAcademicPeriodQuery,
} from "@/store/api/reference-api";
import {
  useCommitRegistrationImportMutation,
  useGetRegistrationImportsQuery,
  usePreviewRegistrationImportMutation,
  type RegistrationImportPreview,
} from "@/store/api/registration-api";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";

const labelClass = "grid gap-1.5 text-[12px] font-medium text-[#0f2426]";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const CSV_TEMPLATE = "Matric number,Course code\nCSC/2023/0142,CSC 401\n";

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export function AdminImportView({ state = "" }: { state?: string }) {
  void state;
  const { data: user } = useGetSessionQuery();
  const { showError, showSuccess } = useToast();
  const { data: years = [] } = useGetAcademicYearsQuery();
  const { data: currentPeriod } = useGetCurrentAcademicPeriodQuery();
  const [selectedYearId, setSelectedYearId] = useState("");
  const [selectedPeriodId, setSelectedPeriodId] = useState("");
  const yearId =
    selectedYearId ||
    currentPeriod?.academic_year_id ||
    years.find((year) => year.is_current)?.id ||
    years[0]?.id ||
    "";
  const { data: periods = [], isLoading: periodsLoading } =
    useGetAcademicPeriodsQuery(yearId ? { academic_year_id: yearId } : undefined, {
      skip: !yearId,
    });
  const periodId =
    periods.some((period) => period.id === selectedPeriodId)
      ? selectedPeriodId
      : periods.find((period) => period.id === currentPeriod?.id)?.id ||
        periods[0]?.id ||
        "";

  const { data: importHistory = [], isLoading: historyLoading } =
    useGetRegistrationImportsQuery(undefined, {
      skip: user?.active_role !== "school_admin" && user?.active_role !== "department_admin",
    });
  const [previewImport, { isLoading: previewing }] = usePreviewRegistrationImportMutation();
  const [commitImport, { isLoading: committing }] = useCommitRegistrationImportMutation();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<RegistrationImportPreview | null>(null);
  const [committedCount, setCommittedCount] = useState<number | null>(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const isSchoolAdmin = user?.active_role === "school_admin";
  const period = periods.find((item) => item.id === periodId);
  const canImport = isSchoolAdmin || user?.active_role === "department_admin";

  function handleSelectedFile(nextFile: File | null) {
    setFileError("");
    if (!nextFile) {
      setFile(null);
      return;
    }
    const extension = nextFile.name.toLowerCase().split(".").pop();
    if (extension !== "csv" && extension !== "xlsx") {
      setFile(null);
      setFileError("Only UTF-8 CSV and Excel .xlsx files are supported.");
      return;
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      setFile(null);
      setFileError("Files must be 5 MB or smaller.");
      return;
    }
    setFile(nextFile);
    setPreview(null);
    setCommittedCount(null);
  }

  function handleFileDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files.length > 1) {
      handleSelectedFile(null);
      setFileError("Choose one registration file at a time.");
      return;
    }
    handleSelectedFile(event.dataTransfer.files[0] ?? null);
  }

  const previewRows = useMemo(
    () =>
      (preview?.rows ?? []).map((row) => [
        row.row_number,
        <span className="font-mono text-[11px]" key="matric">{row.matric_number || "—"}</span>,
        <span className="font-mono text-[11px]" key="course">{row.course_code || "—"}</span>,
        <span
          className={`text-[11px] font-medium ${
            row.outcome === "ready" ? "text-[#0e6f56]" : "text-[#9b5b13]"
          }`}
          key="outcome"
        >
          {row.outcome === "ready"
            ? "Ready"
            : row.outcome === "already_registered"
              ? "Already registered"
              : row.outcome === "duplicate_in_file"
                ? "Duplicate row"
                : "Needs correction"}
          {row.issue ? <span className="block font-normal text-[#78898c]">{row.issue}</span> : null}
        </span>,
      ]),
    [preview],
  );

  async function handlePreview() {
    setFileError("");
    if (!periodId || !period) {
      setFileError("Configure a teaching period before importing registrations.");
      return;
    }
    if (!file) {
      setFileError("Choose a CSV or Excel .xlsx file first.");
      return;
    }
    const extension = file.name.toLowerCase().split(".").pop();
    if (extension !== "csv" && extension !== "xlsx") {
      setFileError("Only UTF-8 CSV and Excel .xlsx files are supported.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("Files must be 5 MB or smaller.");
      return;
    }
    try {
      const fileBytes = new Uint8Array(await file.arrayBuffer());
      let fileContent: string;
      let contentEncoding: "utf-8" | "base64";
      if (extension === "xlsx") {
        fileContent = encodeBase64(fileBytes);
        contentEncoding = "base64";
      } else {
        try {
          fileContent = new TextDecoder("utf-8", { fatal: true }).decode(fileBytes);
        } catch {
          setFileError("This CSV is not valid UTF-8. Export the registration sheet as UTF-8 CSV.");
          return;
        }
        contentEncoding = "utf-8";
      }
      const result = await previewImport({
        academic_period_id: periodId,
        file_name: file.name,
        file_content: fileContent,
        content_encoding: contentEncoding,
      }).unwrap();
      setPreview(result);
      setCommittedCount(null);
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to validate this registration file."));
    }
  }

  async function handleCommit() {
    if (!preview) return;
    try {
      const result = await commitImport(preview.id).unwrap();
      setCommittedCount(result.created_registrations);
      showSuccess(`Imported ${result.created_registrations} student-course registration(s).`);
    } catch (error) {
      showError(getApiErrorMessage(error, "Unable to import these registrations."));
    }
  }

  function startNewImport() {
    setPreview(null);
    setCommittedCount(null);
    setFile(null);
    setFileError("");
  }

  return (
    <div>
      <AdminPageHeader
        description="Import the school-approved student course list for one teaching period. Registrations are written only after reviewing the validation preview."
        eyebrow="Access / Data"
        title="Import registrations"
        action={
          <a
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
            download="attendflow-registration-template.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`}
          >
            <Download aria-hidden="true" size={14} />
            Download CSV template
          </a>
        }
      />

      {!canImport ? (
        <AdminNotice title="Registration import unavailable" tone="red">
          Only school administrators and department administrators can import course registrations.
        </AdminNotice>
      ) : (
        <div className="grid gap-4">
          {committedCount !== null ? (
            <AdminCard title="Import complete">
              <div className="grid gap-4">
                <AdminNotice title={`${committedCount} registrations added`}>
                  Existing registrations were left unchanged. This import is recorded in the recent import history.
                </AdminNotice>
                <AdminButton className="justify-self-start" onClick={startNewImport}>
                  Import another file
                </AdminButton>
              </div>
            </AdminCard>
          ) : preview ? (
            <div className="grid gap-4">
              <AdminNotice
                title={`${preview.file_name} · ${preview.academic_year_label} · ${preview.semester}`}
                tone={preview.ready_rows ? "green" : "amber"}
              >
                The preview found {preview.ready_rows} new registration(s), {preview.error_rows} row(s) that need correction, and {preview.total_rows - preview.ready_rows - preview.error_rows} duplicate or already-registered row(s). Only new, valid rows will be imported.
              </AdminNotice>
              <div className="grid gap-3 sm:grid-cols-3">
                <AdminMetricCard
                  label="Ready to import"
                  note="New valid registrations"
                  value={String(preview.ready_rows)}
                />
                <AdminMetricCard
                  label="Needs correction"
                  note="Excluded from import"
                  value={String(preview.error_rows)}
                />
                <AdminMetricCard
                  label="Source rows"
                  note="File data records"
                  value={String(preview.total_rows)}
                />
              </div>
              <AdminCard title="Validated source rows">
                <AdminTable
                  headers={["Row", "Matric number", "Course code", "Validation"]}
                  rows={previewRows}
                />
              </AdminCard>
              <div className="flex flex-wrap justify-end gap-2">
                <AdminButton onClick={startNewImport} variant="secondary">
                  Choose another file
                </AdminButton>
                <AdminButton
                  disabled={!preview.ready_rows || committing}
                  onClick={() => void handleCommit()}
                >
                  <FileCheck2 aria-hidden="true" size={14} />
                  {committing ? "Importing…" : `Import ${preview.ready_rows} registrations`}
                </AdminButton>
              </div>
            </div>
          ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.8fr)]">
          <div className="grid gap-4">
            <AdminCard
              description="Use one row per student-course registration. The import identifies existing student accounts by matric number and does not create accounts."
              title="Select target semester and registration file"
            >
              <div className="grid gap-3.5">
                <label className={labelClass}>
                  Academic year
                  <Select
                    ariaLabel="Academic year for registration import"
                    disabled={years.length === 0 || periodsLoading}
                    onValueChange={(value) => {
                      setSelectedYearId(value);
                      setSelectedPeriodId("");
                    }}
                    options={years.map((year) => ({
                      value: year.id,
                      label: year.label,
                    }))}
                    placeholder="Select academic year"
                    value={yearId}
                  />
                </label>
                <label className={labelClass}>
                  Teaching period
                  <Select
                    ariaLabel="Teaching period for registration import"
                    disabled={!yearId || periodsLoading}
                    onValueChange={setSelectedPeriodId}
                    options={periods.map((item) => ({
                      value: item.id,
                      label: `${item.semester} · ${item.academic_year_label}`,
                    }))}
                    placeholder={periodsLoading ? "Loading periods…" : "Select teaching period"}
                    value={periodId}
                  />
                </label>
                <div className={labelClass}>
                  <span>Registration file</span>
                  <label
                    className={`flex min-h-[196px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center transition-colors ${
                      isDragging
                        ? "border-[#0d7c6e] bg-[#ebf6f3]"
                        : "border-[#b6d4cc] bg-[#f4faf8] hover:border-[#0d7c6e] hover:bg-[#ebf6f3]"
                    }`}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDrop={handleFileDrop}
                  >
                    <span className="grid size-11 place-items-center rounded-full border border-[#cde8df] bg-white text-[#0d7c6e]">
                      <Upload aria-hidden="true" size={19} />
                    </span>
                    <span className="mt-3 text-[15px] font-semibold text-[#0f2426]">
                      Drop a CSV or XLSX file here
                    </span>
                    <span className="mt-1 text-[12px] text-[#5a6d70]">
                      One file at a time · Up to 5 MB · Excel uses the active worksheet
                    </span>
                    <span className="mt-3.5 inline-flex h-9 items-center justify-center rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-medium text-white shadow-[0_1px_2px_rgba(12,36,38,0.12)]">
                      Browse files
                    </span>
                    <input
                      accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      className="sr-only"
                      onChange={(event) => {
                        handleSelectedFile(event.currentTarget.files?.[0] ?? null);
                        event.currentTarget.value = "";
                      }}
                      type="file"
                    />
                  </label>
                  {file ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f0f6f5] px-3 py-2 text-[12px] text-[#36585e]">
                      <span className="flex min-w-0 items-center gap-2">
                        <FileSpreadsheet aria-hidden="true" className="shrink-0 text-[#0d7c6e]" size={16} />
                        <span className="truncate">
                          {file.name} · {(file.size / 1024).toFixed(0)} KB
                        </span>
                      </span>
                      <button
                        className="shrink-0 text-[11px] font-medium text-[#0d7c6e] hover:underline"
                        onClick={() => handleSelectedFile(null)}
                        type="button"
                      >
                        Remove file
                      </button>
                    </div>
                  ) : null}
                  <span className="font-normal text-[#78898c]">
                    Up to 5,000 rows. Required columns: Matric number, Course code. Keep matric numbers as text to preserve leading zeroes. Password-protected workbooks are not supported.
                  </span>
                </div>
                {fileError ? (
                  <p className="m-0 text-[12px] font-medium text-[#b42334]" role="alert">
                    {fileError}
                  </p>
                ) : null}
                <AdminButton
                  className="justify-self-start"
                  disabled={!periodId || !file || previewing}
                  onClick={() => void handlePreview()}
                >
                  <Upload aria-hidden="true" size={14} />
                  {previewing ? "Checking file…" : "Upload and preview"}
                </AdminButton>
                {!periodId ? (
                  <p className="m-0 text-[12px] text-[#9b5b13]">
                    No configured teaching period is available. Ask a school administrator to set up the target academic year and semester.
                  </p>
                ) : null}
              </div>
            </AdminCard>
            <AdminNotice title="Nothing changes until you confirm">
              Rows are matched by exact matric number and active offering code in the selected semester. Unknown students, missing courses, and out-of-scope offerings are excluded and reported. Existing registrations are never overwritten.
            </AdminNotice>
          </div>
          <AdminCard title="Recent import history">
            {historyLoading ? (
              <p className="m-0 py-5 text-center text-[12px] text-[#78898c]">Loading imports…</p>
            ) : importHistory.length === 0 ? (
              <p className="m-0 py-5 text-center text-[12px] text-[#78898c]">
                No registration imports yet.
              </p>
            ) : (
              <AdminTable
                headers={["File / period", "Added"]}
                rows={importHistory.map((batch) => [
                  <span className="block min-w-0" key="source">
                    <span className="block truncate text-[12px] font-medium text-[#0f2426]">{batch.file_name}</span>
                    <span className="text-[11px] text-[#78898c]">
                      {batch.academic_year_label} · {batch.semester} · {batch.status}
                    </span>
                  </span>,
                  batch.created_registrations,
                ])}
              />
            )}
          </AdminCard>
        </div>
          )}
        </div>
      )}
    </div>
  );
}
