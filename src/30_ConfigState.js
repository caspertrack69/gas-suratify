var SU = typeof SU !== 'undefined' ? SU : {};

SU.readConfig_ = function () {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.CONFIG);
  if (!sheet) throw new Error('Config sheet not found. Run setup first.');

  var rows = SU.readSheetObjects_(sheet).rows;
  var raw = {};
  Object.keys(SU.DEFAULT_CONFIG).forEach(function (key) {
    raw[key] = SU.DEFAULT_CONFIG[key];
  });

  rows.forEach(function (row) {
    if (!SU.isBlank_(row.key)) raw[String(row.key).trim()] = row.value;
  });

  var queueValues = SU.splitCsv_(raw.QUEUE_STATUS_VALUES).map(function (value) {
    return String(value).trim().toUpperCase();
  });

  return {
    raw: raw,
    defaultTemplateId: String(raw.DEFAULT_TEMPLATE_ID || '').trim(),
    defaultOutputFolderId: String(raw.DEFAULT_OUTPUT_FOLDER_ID || '').trim(),
    verifyWebAppUrl: String(raw.VERIFY_WEB_APP_URL || '').trim(),
    emailColumn: SU.normalizeKey_(raw.EMAIL_COLUMN),
    sendEmailColumn: SU.normalizeKey_(raw.SEND_EMAIL_COLUMN),
    statusColumn: SU.normalizeKey_(raw.STATUS_COLUMN),
    errorColumn: SU.normalizeKey_(raw.ERROR_COLUMN),
    templateKeyColumn: SU.normalizeKey_(raw.TEMPLATE_KEY_COLUMN),
    templateIdColumn: SU.normalizeKey_(raw.TEMPLATE_ID_COLUMN),
    outputFolderIdColumn: SU.normalizeKey_(raw.OUTPUT_FOLDER_ID_COLUMN),
    documentNumberColumn: SU.normalizeKey_(raw.DOCUMENT_NUMBER_COLUMN),
    docUrlColumn: SU.normalizeKey_(raw.DOC_URL_COLUMN),
    pdfUrlColumn: SU.normalizeKey_(raw.PDF_URL_COLUMN),
    verifyUrlColumn: SU.normalizeKey_(raw.VERIFY_URL_COLUMN),
    generatedAtColumn: SU.normalizeKey_(raw.GENERATED_AT_COLUMN),
    queueStatusValues: queueValues.length > 0 ? queueValues : ['PENDING'],
    processBlankStatus: SU.parseBoolean_(raw.PROCESS_BLANK_STATUS, false),
    successStatusValue: String(raw.SUCCESS_STATUS_VALUE || 'GENERATED').trim(),
    failedStatusValue: String(raw.FAILED_STATUS_VALUE || 'FAILED').trim(),
    batchSize: SU.parseInteger_(raw.BATCH_SIZE, 10, 1, 100),
    maxRuntimeMs: SU.parseInteger_(raw.MAX_RUNTIME_SECONDS, 240, 30, 330) * 1000,
    autoResumeUntilDone: SU.parseBoolean_(raw.AUTO_RESUME_UNTIL_DONE, true),
    resumeAfterMinutes: SU.parseInteger_(raw.RESUME_AFTER_MINUTES, 5, 1, 60),
    dailyTriggerHour: SU.parseInteger_(raw.DAILY_TRIGGER_HOUR, 7, 0, 23),
    numberSequenceKey: String(raw.NUMBER_SEQUENCE_KEY || 'DEFAULT').trim() || 'DEFAULT',
    numberPrefix: String(raw.NUMBER_PREFIX || ''),
    numberPadding: SU.parseInteger_(raw.NUMBER_PADDING, 5, 1, 12),
    filenamePattern: String(raw.FILENAME_PATTERN || '{{document_number}} - {{name}}'),
    createPdf: SU.parseBoolean_(raw.CREATE_PDF, true),
    retainDocs: SU.parseBoolean_(raw.RETAIN_DOCS, true),
    sendEmailByDefault: SU.parseBoolean_(raw.SEND_EMAIL_BY_DEFAULT, false),
    defaultEmailSubject: String(raw.DEFAULT_EMAIL_SUBJECT || 'Your document {{document_number}}'),
    defaultEmailBody: String(raw.DEFAULT_EMAIL_BODY || ''),
    senderName: String(raw.SENDER_NAME || SU.APP_NAME),
    timezone: String(raw.TIMEZONE || 'Asia/Jakarta'),
    dateFormat: String(raw.DATE_FORMAT || 'yyyy-MM-dd'),
    datetimeFormat: String(raw.DATETIME_FORMAT || 'yyyy-MM-dd HH:mm:ss'),
    unreplacedPlaceholderPolicy: String(raw.UNREPLACED_PLACEHOLDER_POLICY || 'WARN').toUpperCase(),
    logRawRowData: SU.parseBoolean_(raw.LOG_RAW_ROW_DATA, false),
    verificationEnabled: SU.parseBoolean_(raw.VERIFICATION_ENABLED, true),
  };
};

SU.readTemplateCatalog_ = function () {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.TEMPLATES);
  var rows = SU.readSheetObjects_(sheet).rows;
  var catalog = {};

  rows.forEach(function (row) {
    var key = SU.normalizeKey_(row.template_key);
    if (!key) return;
    var active = SU.parseBoolean_(row.active, true);
    if (!active) return;

    catalog[key] = {
      templateKey: key,
      templateId: String(row.template_id || '').trim(),
      outputFolderId: String(row.output_folder_id || '').trim(),
      filenamePattern: String(row.filename_pattern || '').trim(),
      emailSubject: String(row.email_subject || '').trim(),
      emailBody: String(row.email_body || '').trim(),
      sendEmail: row.send_email,
    };
  });

  return catalog;
};

SU.loadState_ = function () {
  var raw = PropertiesService.getScriptProperties().getProperty(SU.STATE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    return null;
  }
};

SU.saveState_ = function (state) {
  PropertiesService.getScriptProperties().setProperty(SU.STATE_KEY, JSON.stringify(state));
};

SU.clearState_ = function () {
  PropertiesService.getScriptProperties().deleteProperty(SU.STATE_KEY);
};

SU.createState_ = function (source) {
  var state = {
    runId:
      'run_' +
      SU.formatDate_(SU.now_(), 'yyyyMMdd_HHmmss', 'Asia/Jakarta') +
      '_' +
      SU.randomId_(''),
    source: source || 'manual',
    status: 'RUNNING',
    startedAt: SU.formatDate_(SU.now_(), 'yyyy-MM-dd HH:mm:ss', 'Asia/Jakarta'),
    finishedAt: '',
    queued: 0,
    processed: 0,
    generated: 0,
    failed: 0,
    emailed: 0,
    skipped: 0,
    errors: [],
    message: '',
  };
  SU.saveState_(state);
  return state;
};

SU.addStateError_ = function (state, event, err, context) {
  state.errors = state.errors || [];
  state.errors.push({
    event: event,
    message: err && err.message ? err.message : String(err),
    context: context || {},
    at: SU.formatDate_(SU.now_(), 'yyyy-MM-dd HH:mm:ss', 'Asia/Jakarta'),
  });
  if (state.errors.length > 20) state.errors = state.errors.slice(state.errors.length - 20);
};

SU.ensureSequenceRow_ = function (sequenceKey, currentValue) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.SEQUENCES);
  var rows = SU.readSheetObjects_(sheet).rows;
  var normalized = String(sequenceKey || 'DEFAULT').trim() || 'DEFAULT';
  for (var index = 0; index < rows.length; index++) {
    if (String(rows[index].sequence_key || '').trim() === normalized) return rows[index]._rowNumber;
  }
  sheet.appendRow([
    normalized,
    currentValue || 0,
    SU.formatDate_(SU.now_(), 'yyyy-MM-dd HH:mm:ss', 'Asia/Jakarta'),
    SU.getUserEmail_(),
  ]);
  return sheet.getLastRow();
};

SU.nextDocumentNumber_ = function (config, sequenceKeyOverride) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.SEQUENCES);
  var sequenceKey =
    String(sequenceKeyOverride || config.numberSequenceKey || 'DEFAULT').trim() || 'DEFAULT';
  var rowNumber = SU.ensureSequenceRow_(sequenceKey, 0);
  var current = sheet.getRange(rowNumber, 2).getValue();
  var next = SU.parseInteger_(current, 0, 0) + 1;
  sheet
    .getRange(rowNumber, 2, 1, 3)
    .setValues([
      [next, SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone), SU.getUserEmail_()],
    ]);
  return config.numberPrefix + ('000000000000' + next).slice(-config.numberPadding);
};

SU.resetGenerationState = function () {
  SU.clearState_();
  SU.clearDataRows_(SU.SHEETS.QUEUE);
  SU.deleteResumeTriggers_();
  SU.log_('INFO', 'state.reset', 'Generation state and queue reset', {});
  return 'Suratify generation state and queue were reset.';
};
