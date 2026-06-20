var SU = typeof SU !== 'undefined' ? SU : {};

SU.runGenerationNow = function () {
  return SU.withLock_('Suratify generation', function () {
    SU.setupWorkbook();
    var config = SU.readConfig_();
    var state = SU.createState_('manual');
    var queued = SU.seedQueueFromPendingRows_(config, state);
    state.queued = queued;
    SU.saveState_(state);

    if (queued === 0) {
      state.status = 'COMPLETED';
      state.finishedAt = SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone);
      state.message = 'No pending rows found.';
      SU.saveState_(state);
      SU.log_('INFO', 'generation.no_pending', state.message, { runId: state.runId });
      return state.message;
    }

    return SU.runGenerationBatch_({ source: 'manual' });
  });
};

SU.resumeGeneration = function () {
  return SU.withLock_('Suratify resume', function () {
    SU.setupWorkbook();
    var state = SU.loadState_();
    if (!state) return 'No active Suratify generation state found.';
    return SU.runGenerationBatch_({ source: 'manual_resume' });
  });
};

SU.runScheduledGeneration = function () {
  return SU.withLock_('Suratify scheduled generation', function () {
    SU.setupWorkbook();
    var config = SU.readConfig_();
    var state = SU.loadState_();
    if (!state || state.status === 'COMPLETED' || state.status === 'FAILED') {
      state = SU.createState_('scheduled');
      state.queued = SU.seedQueueFromPendingRows_(config, state);
      SU.saveState_(state);
      if (state.queued === 0) return 'No pending rows found for scheduled generation.';
    }
    return SU.runGenerationBatch_({ source: 'scheduled' });
  });
};

SU.runResumeGeneration = function () {
  return SU.withLock_('Suratify auto-resume generation', function () {
    SU.deleteResumeTriggers_();
    SU.setupWorkbook();
    return SU.runGenerationBatch_({ source: 'auto_resume' });
  });
};

SU.generateSelectedRows = function () {
  return SU.withLock_('Suratify selected generation', function () {
    SU.setupWorkbook();
    var config = SU.readConfig_();
    var sheet = SU.getSpreadsheet_().getActiveSheet();
    if (!sheet || sheet.getName() !== SU.SHEETS.DATA) {
      return 'Open the Data sheet and select rows before using this action.';
    }
    var range = sheet.getActiveRange();
    if (!range) return 'Select at least one Data row first.';

    var rows = [];
    var start = Math.max(2, range.getRow());
    var end = range.getRow() + range.getNumRows() - 1;
    for (var rowNumber = start; rowNumber <= end; rowNumber++) rows.push(rowNumber);
    if (rows.length === 0) return 'No data rows selected.';

    var state = SU.createState_('selected_rows');
    var queued = SU.seedQueueFromRowNumbers_(config, state, rows, true);
    state.queued = queued;
    SU.saveState_(state);
    if (queued === 0) return 'No selected rows could be queued.';
    return SU.runGenerationBatch_({ source: 'selected_rows' });
  });
};

SU.runGenerationBatch_ = function (options) {
  var config = SU.readConfig_();
  var state =
    SU.loadState_() || SU.createState_(options && options.source ? options.source : 'batch');
  var catalog = SU.readTemplateCatalog_();
  var startedMs = Date.now();
  var deadlineMs = startedMs + config.maxRuntimeMs;
  var processedThisBatch = 0;

  state.status = 'RUNNING';
  state.message =
    'Processing batch from ' + (options && options.source ? options.source : 'unknown');
  SU.saveState_(state);

  while (Date.now() < deadlineMs && processedThisBatch < config.batchSize) {
    var queueItem = SU.getNextQueueItem_(state.runId);
    if (!queueItem) break;

    processedThisBatch++;
    state.processed++;
    SU.markQueueItem_(
      queueItem.rowNumber,
      SU.QUEUE_STATUS.PROCESSING,
      queueItem.attempts + 1,
      '',
      ''
    );

    try {
      var dataSheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.DATA);
      var dataRow = SU.readDataRow_(dataSheet, queueItem.sourceRow);
      SU.updateRowByHeaders_(dataSheet, queueItem.sourceRow, {
        [config.statusColumn]: SU.DATA_STATUS.PROCESSING,
        [config.errorColumn]: '',
      });

      var result = SU.generateFromRow_(dataRow, config, catalog, state);
      SU.appendRows_(SU.SHEETS.GENERATED, [SU.generatedResultToRow_(result)]);
      SU.updateRowByHeaders_(dataSheet, queueItem.sourceRow, {
        [config.statusColumn]: config.successStatusValue,
        [config.errorColumn]: '',
        [config.documentNumberColumn]: result.documentNumber,
        [config.docUrlColumn]: result.docUrl,
        [config.pdfUrlColumn]: result.pdfUrl,
        [config.verifyUrlColumn]: result.verificationUrl,
        [config.generatedAtColumn]: result.generatedAt,
      });
      SU.markQueueItem_(
        queueItem.rowNumber,
        SU.QUEUE_STATUS.DONE,
        queueItem.attempts + 1,
        '',
        result.generatedAt
      );
      state.generated++;
    } catch (err) {
      state.failed++;
      SU.addStateError_(state, 'generation.row_failed', err, {
        queueRow: queueItem.rowNumber,
        sourceRow: queueItem.sourceRow,
      });
      SU.handleGenerationError_(queueItem, config, err);
    }

    SU.saveState_(state);
  }

  if (SU.queueHasPending_(state.runId)) {
    state.message = 'Batch paused; queue still has pending rows.';
    SU.saveState_(state);
    if (config.autoResumeUntilDone) SU.scheduleResumeTrigger_(config.resumeAfterMinutes);
    return SU.buildBatchMessage_(state, true);
  }

  state.status = state.failed > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED';
  state.finishedAt = SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone);
  state.message = 'Generation completed.';
  SU.saveState_(state);
  SU.deleteResumeTriggers_();
  SU.sendCompletionEmailToOwner_(state, config);
  SU.log_('INFO', 'generation.completed', 'Suratify generation completed', state);
  return SU.buildBatchMessage_(state, false);
};

SU.seedQueueFromPendingRows_ = function (config, state) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.DATA);
  var table = SU.readSheetObjects_(sheet);
  var rows = [];

  table.rows.forEach(function (row) {
    var status = String(row[config.statusColumn] || '')
      .trim()
      .toUpperCase();
    var isEligible = config.queueStatusValues.indexOf(status) !== -1;
    if (!status && config.processBlankStatus) isEligible = true;
    if (isEligible) rows.push(row._rowNumber);
  });

  return SU.seedQueueFromRowNumbers_(config, state, rows, false);
};

SU.seedQueueFromRowNumbers_ = function (config, state, rowNumbers, force) {
  SU.clearDataRows_(SU.SHEETS.QUEUE);
  var dataSheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.DATA);
  var rows = [];
  var queuedAt = SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone);

  rowNumbers.forEach(function (rowNumber) {
    if (rowNumber < 2 || rowNumber > dataSheet.getLastRow()) return;
    var row = SU.readDataRow_(dataSheet, rowNumber);
    var status = String(row[config.statusColumn] || '')
      .trim()
      .toUpperCase();
    var eligible =
      force ||
      config.queueStatusValues.indexOf(status) !== -1 ||
      (!status && config.processBlankStatus);
    if (!eligible) return;

    rows.push([
      state.runId,
      queuedAt,
      SU.SHEETS.DATA,
      rowNumber,
      SU.QUEUE_STATUS.PENDING,
      0,
      '',
      '',
    ]);

    SU.updateRowByHeaders_(dataSheet, rowNumber, {
      [config.statusColumn]: SU.DATA_STATUS.QUEUED,
      [config.errorColumn]: '',
    });
  });

  SU.appendRows_(SU.SHEETS.QUEUE, rows);
  SU.log_('INFO', 'queue.seeded', 'Generation queue seeded', {
    runId: state.runId,
    queued: rows.length,
  });
  return rows.length;
};

SU.readDataRow_ = function (sheet, rowNumber) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var values = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
  var row = { _rowNumber: rowNumber, _rawValues: values };
  headers.forEach(function (header, index) {
    var normalized = SU.normalizeKey_(header);
    if (normalized) row[normalized] = values[index];
  });
  return row;
};

SU.getNextQueueItem_ = function (runId) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.QUEUE);
  var rows = SU.readSheetObjects_(sheet).rows;
  for (var index = 0; index < rows.length; index++) {
    var row = rows[index];
    if (row.run_id === runId && row.status === SU.QUEUE_STATUS.PENDING) {
      return {
        rowNumber: row._rowNumber,
        sourceSheet: row.source_sheet,
        sourceRow: SU.parseInteger_(row.row_number, 0, 0),
        attempts: SU.parseInteger_(row.attempts, 0, 0),
      };
    }
  }
  return null;
};

SU.queueHasPending_ = function (runId) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.QUEUE);
  var rows = SU.readSheetObjects_(sheet).rows;
  return rows.some(function (row) {
    return row.run_id === runId && row.status === SU.QUEUE_STATUS.PENDING;
  });
};

SU.markQueueItem_ = function (rowNumber, status, attempts, error, processedAt) {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.QUEUE);
  SU.updateRowByHeaders_(sheet, rowNumber, {
    status: status,
    attempts: attempts,
    last_error: error || '',
    processed_at: processedAt || '',
  });
};

SU.handleGenerationError_ = function (queueItem, config, err) {
  var message = err && err.message ? err.message : String(err);
  var dataSheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.DATA);
  SU.updateRowByHeaders_(dataSheet, queueItem.sourceRow, {
    [config.statusColumn]: config.failedStatusValue,
    [config.errorColumn]: message,
  });
  SU.markQueueItem_(
    queueItem.rowNumber,
    SU.QUEUE_STATUS.FAILED,
    queueItem.attempts + 1,
    message,
    SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone)
  );
  SU.log_('ERROR', 'generation.row_failed', message, {
    sourceRow: queueItem.sourceRow,
    logRawRowData: config.logRawRowData,
  });
};

SU.buildBatchMessage_ = function (state, paused) {
  var lines = [];
  lines.push(paused ? 'Suratify batch paused.' : 'Suratify generation completed.');
  lines.push('Run ID: ' + state.runId);
  lines.push('Queued: ' + state.queued);
  lines.push('Processed: ' + state.processed);
  lines.push('Generated: ' + state.generated);
  lines.push('Failed: ' + state.failed);
  lines.push('Emailed: ' + state.emailed);
  if (paused) lines.push('Auto-resume will continue if enabled.');
  return lines.join('\n');
};
