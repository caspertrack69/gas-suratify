# Suratify

Open-source Google Docs, PDF, and certificate generator built with Google Apps Script.

Suratify turns rows in Google Sheets into generated Google Docs and PDFs using Google Docs templates. It supports batch generation, document numbering, email delivery, audit logs, and public verification links through an Apps Script Web App.

## Use cases

- School certificates
- Village or community letters
- Event certificates
- Training certificates
- Internal HR letters
- Simple agreements and official documents
- Batch PDF generation from spreadsheet data

## Core features

- Google Sheet custom menu
- Config-driven setup
- Google Docs template merge using `{{placeholders}}`
- Data sheet based generation
- Template catalog with multiple templates
- Queue-based batch generation
- Auto-resume trigger for large batches
- Google Docs copy generation
- PDF export
- Optional generated Google Docs retention
- Optional email delivery with PDF attachment
- Document numbering with sequence tracking
- Verification ID and verification URL generation
- Public verification Web App
- Generated document registry
- Audit log sheet
- Daily scheduled pending-row generation
- CI-ready lint, syntax check, and Prettier setup

## Repository structure

```text
.
├── src/
│   ├── appsscript.json
│   ├── 00_Constants.js
│   ├── 10_Utils.js
│   ├── 20_Sheets.js
│   ├── 30_ConfigState.js
│   ├── 40_TemplateEngine.js
│   ├── 50_DocumentService.js
│   ├── 60_Generator.js
│   ├── 70_Email.js
│   ├── 80_Triggers.js
│   ├── 90_WebApp.js
│   └── Code.js
├── docs/
│   ├── INSTALLATION.md
│   ├── CONFIGURATION.md
│   ├── ARCHITECTURE.md
│   └── SECURITY.md
├── scripts/
│   └── check-syntax.mjs
├── .github/workflows/quality.yml
├── .clasp.json.example
├── package.json
└── README.md
```

## Quick start

### 1. Install clasp

```bash
npm install -g @google/clasp
clasp login
```

### 2. Create a Google Sheets-bound Apps Script project

```bash
clasp create --type sheets --title "Suratify Documents"
```

Copy the generated `.clasp.json` values or use `.clasp.json.example` as a template.

### 3. Push the script

```bash
npm install
npm run check
npm run lint
npm run format:check
npm run push
npm run open
```

### 4. Prepare a Google Docs template

Create a Google Docs file and add placeholders such as:

```text
Certificate Number: {{document_number}}
Name: {{name}}
Date: {{document_date}}
Verification: {{verification_url}}
```

Copy the Google Docs file ID and put it in either:

- `Config.DEFAULT_TEMPLATE_ID`, or
- `Templates.template_id` for a specific `template_key`.

### 5. Setup the workbook

Open the bound Google Sheet, reload the page, then run:

```text
Suratify → 1. Setup workbook
Suratify → Smoke test
Suratify → Generate pending rows now
```

## Minimal Data sheet example

| id        | template_key | recipient_name | recipient_email   | name         | document_date | send_email | status  |
| --------- | ------------ | -------------- | ----------------- | ------------ | ------------- | ---------- | ------- |
| cert-0001 | default      | Abdul          | abdul@example.com | Abdul Rohman | 2026-06-21    | FALSE      | PENDING |
| cert-0002 | default      | Siti           | siti@example.com  | Siti Aminah  | 2026-06-21    | TRUE       | PENDING |

Only rows with status matching `Config.QUEUE_STATUS_VALUES` are queued. The default value is `PENDING`.

## Placeholder rules

A placeholder is written as:

```text
{{column_name}}
```

Suratify normalizes headers, so these are equivalent:

```text
{{recipient_name}}
{{Recipient Name}}
{{recipient-name}}
```

System placeholders are also available:

| Placeholder               | Description                         |
| ------------------------- | ----------------------------------- |
| `{{document_number}}`     | Generated sequence number.          |
| `{{verification_id}}`     | Generated verification ID.          |
| `{{verification_url}}`    | Public verification URL.            |
| `{{verification_qr_url}}` | QR image URL for verification link. |
| `{{generated_date}}`      | Current date.                       |
| `{{generated_at}}`        | Current timestamp.                  |
| `{{run_id}}`              | Current batch run ID.               |
| `{{spreadsheet_row}}`     | Source row number in Data sheet.    |

`{{verification_qr_url}}` is a URL string, not an embedded image. It is provided so users can create QR codes externally or use it in generated content where URL text is acceptable.

## Template catalog

The `Templates` sheet allows multiple templates.

| template_key | template_id | output_folder_id | filename_pattern                 | send_email | active |
| ------------ | ----------- | ---------------- | -------------------------------- | ---------- | ------ |
| certificate  | `doc-id`    | `folder-id`      | `{{document_number}} - {{name}}` | TRUE       | TRUE   |
| letter       | `doc-id`    | `folder-id`      | `Letter - {{name}}`              | FALSE      | TRUE   |

A row in `Data` can choose a template using `template_key`.

## Verification Web App

Suratify includes `doGet(e)` for document verification.

Deploy it from Apps Script:

1. Open Apps Script editor.
2. Select **Deploy → New deployment**.
3. Choose **Web app**.
4. Execute as: **Me**.
5. Who has access: choose according to your use case.
6. Copy the Web App URL.
7. Paste it into `Config.VERIFY_WEB_APP_URL`.

Generated rows will then contain links like:

```text
https://script.google.com/macros/s/.../exec?v=stfy_xxxxx
```

## Local quality checks

```bash
npm run check
npm run lint
npm run format:check
```

To auto-format:

```bash
npm run format
```

## Production notes

- Use a dedicated Google account for production generation.
- Keep template and output folders in controlled Drive folders.
- Start with small batches before processing thousands of rows.
- Keep `MAX_RUNTIME_SECONDS` below Apps Script hard limits.
- Prefer `PENDING → GENERATED/FAILED` status flow to avoid accidental duplicate generation.
- Review OAuth scopes before public distribution.
- Public verification pages should expose only minimal fields.

## License

MIT
