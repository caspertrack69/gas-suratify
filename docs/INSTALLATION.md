# Installation

## Requirements

- Google account
- Google Sheets
- Google Docs template
- Node.js 20 or newer for local development
- `@google/clasp` for Apps Script deployment

## Local setup

```bash
git clone <repo-url> gas-suratify
cd gas-suratify
npm install
npm run check
npm run lint
npm run format:check
```

## Create Apps Script project

```bash
clasp login
clasp create --type sheets --title "Suratify Documents"
```

This creates a Google Sheet and a bound Apps Script project.

## Push source code

```bash
npm run push
npm run open
```

## First run

Open the generated Google Sheet, reload the browser tab, then run:

```text
Suratify → 1. Setup workbook
```

The first run asks for OAuth permissions.

## Prepare template

1. Create a Google Docs file.
2. Add placeholders such as `{{name}}`, `{{document_number}}`, and `{{verification_url}}`.
3. Copy the file ID from the Google Docs URL.
4. Put the file ID in `Config.DEFAULT_TEMPLATE_ID` or `Templates.template_id`.

## Generate documents

1. Add rows to the `Data` sheet.
2. Set `status` to `PENDING`.
3. Run:

```text
Suratify → Generate pending rows now
```

Suratify writes generated document links back into the Data sheet and appends a registry row in the Generated sheet.

## Deploy verification Web App

1. Open Apps Script editor.
2. Click **Deploy → New deployment**.
3. Select **Web app**.
4. Execute as: **Me**.
5. Access: choose **Anyone** for public certificate validation, or restrict to your organization.
6. Copy the Web App URL.
7. Paste it into `Config.VERIFY_WEB_APP_URL`.
8. Generate a new row to test the verification link.
