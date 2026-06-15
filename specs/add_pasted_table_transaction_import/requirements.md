R1. WHEN an operator pastes tabular transaction data into the transactions import flow THEN the system SHALL generate the same structured preview currently available for CSV/XLSX imports.

R2. IF pasted rows contain tab-separated spreadsheet data or comma-separated values THEN the system SHALL detect the delimiter automatically without requiring manual format selection.

R3. IF pasted rows include a recognized header row THEN the system SHALL map the supported columns by header name before validating transaction rows.

R4. IF pasted rows omit required transaction fields or contain invalid date or numeric values THEN the system SHALL report row-level validation errors and SHALL NOT include those rows in the executable import set.

R5. WHEN an operator confirms a valid pasted-data preview THEN the system SHALL persist the non-duplicate valid rows through the same execution path used by file-based transaction imports.

R6. WHERE the clipboard payload comes from spreadsheet tools that emit plain text tabular data THEN the system SHALL support direct paste without requiring an intermediate file export.

R7. WHEN verifying the pasted import feature THEN the system SHALL provide executable coverage for preview parsing and real import execution, and `./init.sh` SHALL remain green.
