var SU = typeof SU !== 'undefined' ? SU : {};

SU.APP_NAME = 'Suratify';
SU.VERSION = '1.0.0';
SU.STATE_KEY = 'SURATIFY_GENERATION_STATE';
SU.RESUME_TRIGGER_HANDLER = 'SU_runResumeGeneration';
SU.SCHEDULED_TRIGGER_HANDLER = 'SU_runScheduledGeneration';

SU.SHEETS = {
  CONFIG: 'Config',
  DATA: 'Data',
  TEMPLATES: 'Templates',
  GENERATED: 'Generated',
  QUEUE: 'GenerationQueue',
  SEQUENCES: 'Sequences',
  LOG: 'AuditLog',
};

SU.QUEUE_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  DONE: 'DONE',
  FAILED: 'FAILED',
};

SU.DATA_STATUS = {
  PENDING: 'PENDING',
  QUEUED: 'QUEUED',
  PROCESSING: 'PROCESSING',
  GENERATED: 'GENERATED',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
};

SU.DEFAULT_CONFIG = {
  DEFAULT_TEMPLATE_ID: '',
  DEFAULT_OUTPUT_FOLDER_ID: '',
  VERIFY_WEB_APP_URL: '',
  EMAIL_COLUMN: 'recipient_email',
  SEND_EMAIL_COLUMN: 'send_email',
  STATUS_COLUMN: 'status',
  ERROR_COLUMN: 'error_message',
  TEMPLATE_KEY_COLUMN: 'template_key',
  TEMPLATE_ID_COLUMN: 'template_id',
  OUTPUT_FOLDER_ID_COLUMN: 'output_folder_id',
  DOCUMENT_NUMBER_COLUMN: 'document_number',
  DOC_URL_COLUMN: 'doc_url',
  PDF_URL_COLUMN: 'pdf_url',
  VERIFY_URL_COLUMN: 'verification_url',
  GENERATED_AT_COLUMN: 'generated_at',
  QUEUE_STATUS_VALUES: 'PENDING',
  PROCESS_BLANK_STATUS: 'FALSE',
  SUCCESS_STATUS_VALUE: 'GENERATED',
  FAILED_STATUS_VALUE: 'FAILED',
  BATCH_SIZE: '10',
  MAX_RUNTIME_SECONDS: '240',
  AUTO_RESUME_UNTIL_DONE: 'TRUE',
  RESUME_AFTER_MINUTES: '5',
  DAILY_TRIGGER_HOUR: '7',
  NUMBER_SEQUENCE_KEY: 'DEFAULT',
  NUMBER_PREFIX: 'STFY-',
  NUMBER_PADDING: '5',
  FILENAME_PATTERN: '{{document_number}} - {{name}}',
  CREATE_PDF: 'TRUE',
  RETAIN_DOCS: 'TRUE',
  SEND_EMAIL_BY_DEFAULT: 'FALSE',
  DEFAULT_EMAIL_SUBJECT: 'Your document {{document_number}}',
  DEFAULT_EMAIL_BODY:
    'Hello {{recipient_name}},\n\nAttached is your document.\n\nVerification URL: {{verification_url}}\n\nRegards,\nSuratify',
  SENDER_NAME: 'Suratify',
  TIMEZONE: 'Asia/Jakarta',
  DATE_FORMAT: 'yyyy-MM-dd',
  DATETIME_FORMAT: 'yyyy-MM-dd HH:mm:ss',
  UNREPLACED_PLACEHOLDER_POLICY: 'WARN',
  LOG_RAW_ROW_DATA: 'FALSE',
  VERIFICATION_ENABLED: 'TRUE',
};

SU.CONFIG_DESCRIPTIONS = {
  DEFAULT_TEMPLATE_ID:
    'Fallback Google Docs template ID when no template_key/template_id is provided.',
  DEFAULT_OUTPUT_FOLDER_ID:
    'Fallback Drive folder ID for generated Docs and PDFs. Blank means spreadsheet parent folder.',
  VERIFY_WEB_APP_URL: 'Apps Script Web App URL used to build public verification links.',
  EMAIL_COLUMN: 'Data sheet column that contains recipient email address.',
  SEND_EMAIL_COLUMN:
    'Data sheet column that controls sending. TRUE/FALSE; blank uses template/config default.',
  STATUS_COLUMN: 'Data sheet status column used by the queue.',
  ERROR_COLUMN: 'Data sheet error column.',
  TEMPLATE_KEY_COLUMN: 'Data sheet column matching Templates.template_key.',
  TEMPLATE_ID_COLUMN: 'Optional Data sheet column with direct Google Docs template ID.',
  OUTPUT_FOLDER_ID_COLUMN: 'Optional Data sheet column with direct output folder ID.',
  DOCUMENT_NUMBER_COLUMN: 'Data sheet column where generated document number is written.',
  DOC_URL_COLUMN: 'Data sheet column where generated Google Docs URL is written.',
  PDF_URL_COLUMN: 'Data sheet column where generated PDF URL is written.',
  VERIFY_URL_COLUMN: 'Data sheet column where verification URL is written.',
  GENERATED_AT_COLUMN: 'Data sheet column where generated timestamp is written.',
  QUEUE_STATUS_VALUES: 'Comma-separated status values that are eligible for generation.',
  PROCESS_BLANK_STATUS: 'If TRUE, blank status rows are also queued.',
  SUCCESS_STATUS_VALUE: 'Status written after successful generation.',
  FAILED_STATUS_VALUE: 'Status written after failed generation.',
  BATCH_SIZE: 'Maximum queue items processed per execution.',
  MAX_RUNTIME_SECONDS: 'Soft runtime cap per execution. Keep below Apps Script hard runtime.',
  AUTO_RESUME_UNTIL_DONE:
    'If TRUE, installs short-lived resume triggers while queue still has pending rows.',
  RESUME_AFTER_MINUTES: 'Delay before auto-resume trigger runs.',
  DAILY_TRIGGER_HOUR: 'Hour used by the optional daily pending-row trigger.',
  NUMBER_SEQUENCE_KEY: 'Default key in the Sequences sheet used for auto numbering.',
  NUMBER_PREFIX: 'Prefix for generated document numbers.',
  NUMBER_PADDING: 'Zero-padding length for generated sequence numbers.',
  FILENAME_PATTERN: 'Default output filename pattern using {{placeholders}}.',
  CREATE_PDF: 'If TRUE, creates a PDF copy from each generated Google Doc.',
  RETAIN_DOCS: 'If FALSE, generated Google Docs copies are trashed after PDF creation.',
  SEND_EMAIL_BY_DEFAULT: 'Default email behavior when row/template send_email is blank.',
  DEFAULT_EMAIL_SUBJECT: 'Fallback email subject pattern.',
  DEFAULT_EMAIL_BODY: 'Fallback plain-text email body pattern.',
  SENDER_NAME: 'Sender display name for MailApp.',
  TIMEZONE: 'Timezone for date formatting.',
  DATE_FORMAT: 'Date format used for system placeholders.',
  DATETIME_FORMAT: 'Datetime format used for system placeholders.',
  UNREPLACED_PLACEHOLDER_POLICY: 'WARN or FAIL when placeholders remain in generated docs.',
  LOG_RAW_ROW_DATA: 'If TRUE, writes raw row values into logs on failure. Keep FALSE for privacy.',
  VERIFICATION_ENABLED: 'If TRUE, generates verification IDs and verification URLs.',
};

SU.CONFIG_HEADERS = ['key', 'value', 'description'];
SU.DATA_HEADERS = [
  'id',
  'template_key',
  'template_id',
  'output_folder_id',
  'recipient_name',
  'recipient_email',
  'name',
  'document_date',
  'send_email',
  'status',
  'error_message',
  'document_number',
  'doc_url',
  'pdf_url',
  'verification_url',
  'generated_at',
];
SU.TEMPLATE_HEADERS = [
  'template_key',
  'template_id',
  'output_folder_id',
  'filename_pattern',
  'email_subject',
  'email_body',
  'send_email',
  'active',
  'notes',
];
SU.GENERATED_HEADERS = [
  'generated_at',
  'run_id',
  'source_sheet',
  'source_row',
  'template_key',
  'template_id',
  'document_number',
  'verification_id',
  'verification_url',
  'doc_file_id',
  'doc_url',
  'pdf_file_id',
  'pdf_url',
  'recipient_email',
  'emailed_at',
  'status',
  'data_hash',
  'error_message',
];
SU.QUEUE_HEADERS = [
  'run_id',
  'queued_at',
  'source_sheet',
  'row_number',
  'status',
  'attempts',
  'last_error',
  'processed_at',
];
SU.SEQUENCE_HEADERS = ['sequence_key', 'current_value', 'updated_at', 'updated_by'];
SU.LOG_HEADERS = ['timestamp', 'level', 'event', 'message', 'context_json'];
