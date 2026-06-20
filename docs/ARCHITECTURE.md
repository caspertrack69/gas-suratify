# Architecture

## Runtime

Suratify runs inside Google Apps Script V8 and is designed to be bound to a Google Sheet.

## Data model

| Sheet             | Purpose                                               |
| ----------------- | ----------------------------------------------------- |
| `Config`          | Runtime settings.                                     |
| `Data`            | Source rows for generation.                           |
| `Templates`       | Template catalog and per-template overrides.          |
| `Generated`       | Registry of generated Docs/PDFs and verification IDs. |
| `GenerationQueue` | Hidden queue for resumable batch generation.          |
| `Sequences`       | Document numbering counters.                          |
| `AuditLog`        | Operational logs.                                     |

## Generation lifecycle

```text
Run generation
  ↓
Create run state
  ↓
Queue Data rows with eligible status
  ↓
Read pending queue item
  ↓
Resolve template and output folder
  ↓
Generate document number
  ↓
Create verification ID and URL
  ↓
Copy Google Docs template
  ↓
Replace {{placeholders}}
  ↓
Export PDF
  ↓
Optionally email PDF attachment
  ↓
Update Data row
  ↓
Append Generated registry row
  ↓
Mark queue item done
  ↓
Auto-resume if queue remains
```

## Why queue sheet?

Apps Script executions can stop because of runtime limits. A persisted queue makes generation resumable and auditable. If a batch stops halfway, `Resume current generation` or the auto-resume trigger can continue from the remaining pending queue rows.

## State management

Short run counters are stored in `PropertiesService` under `SURATIFY_GENERATION_STATE`. The queue itself is stored in `GenerationQueue` because it can grow beyond property-size limits.

## Idempotency model

Suratify uses status-based idempotency:

- rows start as `PENDING`;
- queued rows become `QUEUED`;
- rows in progress become `PROCESSING`;
- successful rows become `GENERATED`;
- failed rows become `FAILED`.

The generator only queues statuses listed in `Config.QUEUE_STATUS_VALUES`. This avoids accidental duplicate generation.

## Template engine

The template engine builds a token map from Data columns and system fields. Google Docs placeholders use this syntax:

```text
{{placeholder_name}}
```

Header names are normalized, so `Recipient Name`, `recipient-name`, and `recipient_name` resolve to the same placeholder key.

## Verification

Each generated document gets a verification ID stored in `Generated.verification_id`. The Web App endpoint reads this registry and renders a minimal verification page. It intentionally does not display all row data.

## Limitations

- Public verification requires a Web App deployment.
- QR is provided as a URL placeholder, not as an embedded image by default.
- This project uses Drive and Docs scopes because it copies templates, creates files, exports PDFs, and optionally trashes generated Docs.
- Apps Script, Drive, Docs, and Gmail quotas apply.
