export const importStatusStates = [
  "csv-parsing-recovery",
  "fix-registration-row",
  "resolve-identity-conflict",
  "existing-registration",
  "scope-permission-changed",
  "preview-expired",
  "validation-in-progress",
  "no-eligible-registrations",
  "uploading-reading-file",
  "mapping-incomplete",
  "import-running",
  "reconnecting-import",
  "partial-import-result",
  "retry-failed-rows",
  "import-complete",
  "import-audit-detail",
  "import-stopped-before-writing",
  "review-row-outcomes",
  "confirm-source-replacement",
] as const;

export type ImportStatusState = typeof importStatusStates[number];

export function isImportStatusState(state: string): state is ImportStatusState {
  return importStatusStates.some((knownState) => knownState === state);
}

export function isAdminImportRoute(state: string) {
  return ["", "map", "validate", "preview", "preview-changes", "confirm", "confirm-import", "file-rejected", "spreadsheet-preview", ...importStatusStates].includes(state);
}
