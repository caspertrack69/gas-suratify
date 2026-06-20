# Security Notes

## OAuth scopes

Suratify uses explicit OAuth scopes in `appsscript.json`:

| Scope                      | Reason                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `spreadsheets.currentonly` | Read and write the bound workbook.                                                        |
| `drive`                    | Copy templates, create generated files, export PDFs, and optionally trash generated Docs. |
| `documents`                | Open and modify generated Google Docs copies.                                             |
| `script.send_mail`         | Send generated PDFs and completion summaries.                                             |
| `script.scriptapp`         | Create and delete time-based triggers.                                                    |
| `userinfo.email`           | Identify the active user for logs and sequence updates.                                   |

`drive` is broader than ideal, but it is required for reliable template copying and file creation across folders the user can access. Use a dedicated Google account for production if the generated documents are sensitive.

## Data exposure

- The public verification Web App only shows a minimal subset of generated metadata.
- Keep `LOG_RAW_ROW_DATA=FALSE` in production.
- Do not place sensitive private fields in `document_number` or `template_key` if the verification page is public.
- Generated file access is still controlled by Google Drive sharing settings.

## Email safety

- Suratify sends email only when `send_email` resolves to TRUE.
- Test with `SEND_EMAIL_BY_DEFAULT=FALSE` before enabling bulk delivery.
- Use small batches first to avoid accidental mass emails.

## Template safety

- Store production templates in a controlled Drive folder.
- Avoid using a personal template file mixed with private comments or revision notes.
- Verify generated output before enabling scheduled triggers.

## Public verification deployment

For public certificate validation, deploy the Web App as:

```text
Execute as: Me
Who has access: Anyone
```

For internal document validation, restrict access to the organization instead.

## Operational recommendations

- Use a dedicated spreadsheet per organization or document workflow.
- Limit editors of the workbook.
- Protect the `Config`, `Generated`, `Sequences`, and `AuditLog` sheets in Google Sheets.
- Keep output folders organized by project or year.
- Review failed rows before re-queuing them.
