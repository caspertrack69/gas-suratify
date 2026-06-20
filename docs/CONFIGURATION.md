# Configuration Reference

All runtime settings are stored in the `Config` sheet.

| Key                             | Default                             | Description                                                                |
| ------------------------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| `DEFAULT_TEMPLATE_ID`           | blank                               | Fallback Google Docs template ID.                                          |
| `DEFAULT_OUTPUT_FOLDER_ID`      | blank                               | Fallback output Drive folder ID. Blank uses the spreadsheet parent folder. |
| `VERIFY_WEB_APP_URL`            | blank                               | Web App URL used to build verification links.                              |
| `EMAIL_COLUMN`                  | `recipient_email`                   | Data sheet recipient email column.                                         |
| `SEND_EMAIL_COLUMN`             | `send_email`                        | Data sheet send email control column.                                      |
| `STATUS_COLUMN`                 | `status`                            | Data sheet status column.                                                  |
| `ERROR_COLUMN`                  | `error_message`                     | Data sheet error message column.                                           |
| `TEMPLATE_KEY_COLUMN`           | `template_key`                      | Data sheet template key column.                                            |
| `TEMPLATE_ID_COLUMN`            | `template_id`                       | Optional direct template ID column.                                        |
| `OUTPUT_FOLDER_ID_COLUMN`       | `output_folder_id`                  | Optional direct output folder ID column.                                   |
| `DOCUMENT_NUMBER_COLUMN`        | `document_number`                   | Generated document number output column.                                   |
| `DOC_URL_COLUMN`                | `doc_url`                           | Generated Google Docs URL output column.                                   |
| `PDF_URL_COLUMN`                | `pdf_url`                           | Generated PDF URL output column.                                           |
| `VERIFY_URL_COLUMN`             | `verification_url`                  | Generated verification URL output column.                                  |
| `GENERATED_AT_COLUMN`           | `generated_at`                      | Generated timestamp output column.                                         |
| `QUEUE_STATUS_VALUES`           | `PENDING`                           | Comma-separated values eligible for generation.                            |
| `PROCESS_BLANK_STATUS`          | `FALSE`                             | Whether blank status rows should be queued.                                |
| `SUCCESS_STATUS_VALUE`          | `GENERATED`                         | Data status after successful generation.                                   |
| `FAILED_STATUS_VALUE`           | `FAILED`                            | Data status after failed generation.                                       |
| `BATCH_SIZE`                    | `10`                                | Maximum rows processed per execution.                                      |
| `MAX_RUNTIME_SECONDS`           | `240`                               | Soft runtime cap per execution.                                            |
| `AUTO_RESUME_UNTIL_DONE`        | `TRUE`                              | Whether to install short-lived resume triggers while queue remains.        |
| `RESUME_AFTER_MINUTES`          | `5`                                 | Delay for auto-resume trigger.                                             |
| `DAILY_TRIGGER_HOUR`            | `7`                                 | Hour used by optional daily trigger.                                       |
| `NUMBER_SEQUENCE_KEY`           | `DEFAULT`                           | Default sequence key.                                                      |
| `NUMBER_PREFIX`                 | `STFY-`                             | Prefix for document numbers.                                               |
| `NUMBER_PADDING`                | `5`                                 | Zero padding length.                                                       |
| `FILENAME_PATTERN`              | `{{document_number}} - {{name}}`    | Default filename pattern.                                                  |
| `CREATE_PDF`                    | `TRUE`                              | Whether PDF files are created.                                             |
| `RETAIN_DOCS`                   | `TRUE`                              | Whether generated Google Docs copies are retained.                         |
| `SEND_EMAIL_BY_DEFAULT`         | `FALSE`                             | Default email behavior.                                                    |
| `DEFAULT_EMAIL_SUBJECT`         | `Your document {{document_number}}` | Fallback email subject.                                                    |
| `DEFAULT_EMAIL_BODY`            | see Config                          | Fallback email body.                                                       |
| `SENDER_NAME`                   | `Suratify`                          | Mail sender display name.                                                  |
| `TIMEZONE`                      | `Asia/Jakarta`                      | Date formatting timezone.                                                  |
| `DATE_FORMAT`                   | `yyyy-MM-dd`                        | Date placeholder format.                                                   |
| `DATETIME_FORMAT`               | `yyyy-MM-dd HH:mm:ss`               | Datetime placeholder format.                                               |
| `UNREPLACED_PLACEHOLDER_POLICY` | `WARN`                              | Use `WARN` or `FAIL`.                                                      |
| `LOG_RAW_ROW_DATA`              | `FALSE`                             | Keep `FALSE` to avoid logging personal data.                               |
| `VERIFICATION_ENABLED`          | `TRUE`                              | Whether verification IDs and URLs are generated.                           |

## Template-level overrides

The `Templates` sheet can override these values per template:

- `template_id`
- `output_folder_id`
- `filename_pattern`
- `email_subject`
- `email_body`
- `send_email`

## Row-level overrides

The `Data` sheet can override these values per row:

- `template_id`
- `output_folder_id`
- `send_email`

Precedence order:

```text
Data row override → Templates row override → Config default
```
