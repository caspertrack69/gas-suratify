var SU = typeof SU !== 'undefined' ? SU : {};

SU.setupWorkbook = function () {
  var ss = SU.getSpreadsheet_();

  SU.ensureSheet_(SU.SHEETS.CONFIG, SU.CONFIG_HEADERS);
  SU.ensureConfigRows_();
  SU.ensureSheet_(SU.SHEETS.DATA, SU.DATA_HEADERS);
  SU.ensureSheet_(SU.SHEETS.TEMPLATES, SU.TEMPLATE_HEADERS);
  SU.ensureSheet_(SU.SHEETS.GENERATED, SU.GENERATED_HEADERS);
  SU.ensureSheet_(SU.SHEETS.QUEUE, SU.QUEUE_HEADERS);
  SU.ensureSheet_(SU.SHEETS.SEQUENCES, SU.SEQUENCE_HEADERS);
  SU.ensureSheet_(SU.SHEETS.LOG, SU.LOG_HEADERS);

  SU.seedExampleRows_();
  SU.ensureSequenceRow_(SU.DEFAULT_CONFIG.NUMBER_SEQUENCE_KEY, 0);

  var queueSheet = ss.getSheetByName(SU.SHEETS.QUEUE);
  if (queueSheet && !queueSheet.isSheetHidden()) queueSheet.hideSheet();

  SU.log_('INFO', 'setup.complete', 'Suratify workbook setup completed', {
    version: SU.VERSION,
  });
  return 'Suratify workbook is ready.';
};

SU.ensureSheet_ = function (name, headers) {
  var ss = SU.getSpreadsheet_();
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  SU.ensureHeaders_(sheet, headers);
  sheet.setFrozenRows(1);
  try {
    sheet.autoResizeColumns(1, Math.max(headers.length, sheet.getLastColumn()));
  } catch (err) {
    // autoResize may fail on protected or very new sheets. It is cosmetic only.
  }
  return sheet;
};

SU.ensureHeaders_ = function (sheet, headers) {
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }

  var current = [];
  if (sheet.getLastRow() >= 1 && sheet.getLastColumn() >= 1) {
    current = sheet
      .getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length))
      .getValues()[0];
  }

  if (sheet.getLastRow() === 0 || current.filter(String).length === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    return;
  }

  var existing = {};
  current.forEach(function (header) {
    if (!SU.isBlank_(header)) existing[SU.normalizeKey_(header)] = true;
  });

  var append = [];
  headers.forEach(function (header) {
    if (!existing[SU.normalizeKey_(header)]) append.push(header);
  });

  if (append.length > 0) {
    var startCol = sheet.getLastColumn() + 1;
    sheet.getRange(1, startCol, 1, append.length).setValues([append]);
    sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold');
  }
};

SU.ensureConfigRows_ = function () {
  var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.CONFIG);
  var table = SU.readSheetObjects_(sheet);
  var existing = {};
  table.rows.forEach(function (row) {
    if (row.key) existing[String(row.key).trim()] = true;
  });

  var rows = [];
  Object.keys(SU.DEFAULT_CONFIG).forEach(function (key) {
    if (!existing[key]) {
      rows.push([key, SU.DEFAULT_CONFIG[key], SU.CONFIG_DESCRIPTIONS[key] || '']);
    }
  });

  if (rows.length > 0) {
    sheet
      .getRange(sheet.getLastRow() + 1, 1, rows.length, SU.CONFIG_HEADERS.length)
      .setValues(rows);
  }
};

SU.seedExampleRows_ = function () {
  var dataSheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.DATA);
  if (dataSheet.getLastRow() < 2) {
    dataSheet.appendRow([
      'sample-001',
      'default',
      '',
      '',
      'Recipient Name',
      'recipient@example.com',
      'Recipient Name',
      SU.formatDate_(SU.now_(), 'yyyy-MM-dd', 'Asia/Jakarta'),
      'FALSE',
      'PENDING',
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
  }

  var templateSheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.TEMPLATES);
  if (templateSheet.getLastRow() < 2) {
    templateSheet.appendRow([
      'default',
      '',
      '',
      '{{document_number}} - {{name}}',
      'Your document {{document_number}}',
      'Hello {{recipient_name}},\n\nAttached is your document.\n\nVerification URL: {{verification_url}}',
      '',
      'TRUE',
      'Fill template_id with a Google Docs template ID before running production generation.',
    ]);
  }
};

SU.getHeaderMap_ = function (sheet) {
  if (sheet.getLastColumn() === 0) return {};
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var map = {};
  headers.forEach(function (header, index) {
    if (!SU.isBlank_(header)) map[SU.normalizeKey_(header)] = index + 1;
  });
  return map;
};

SU.readSheetObjects_ = function (sheet) {
  var lastRow = sheet.getLastRow();
  var lastColumn = sheet.getLastColumn();
  if (lastRow < 1 || lastColumn < 1) return { headers: [], rows: [] };

  var values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  var headers = values[0].map(function (header) {
    return SU.normalizeKey_(header);
  });
  var rows = [];

  for (var rowIndex = 1; rowIndex < values.length; rowIndex++) {
    var raw = values[rowIndex];
    var object = { _rowNumber: rowIndex + 1, _rawValues: raw };
    headers.forEach(function (header, colIndex) {
      if (header) object[header] = raw[colIndex];
    });
    rows.push(object);
  }

  return { headers: headers, rows: rows };
};

SU.updateRowByHeaders_ = function (sheet, rowNumber, updates) {
  var map = SU.getHeaderMap_(sheet);
  Object.keys(updates).forEach(function (key) {
    var col = map[SU.normalizeKey_(key)];
    if (col) sheet.getRange(rowNumber, col).setValue(updates[key]);
  });
};

SU.appendRows_ = function (sheetName, rows) {
  if (!rows || rows.length === 0) return;
  var sheet = SU.getSpreadsheet_().getSheetByName(sheetName);
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
};

SU.clearDataRows_ = function (sheetName) {
  var sheet = SU.getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
};

SU.log_ = function (level, event, message, context) {
  try {
    var sheet = SU.getSpreadsheet_().getSheetByName(SU.SHEETS.LOG);
    if (!sheet) return;
    sheet.appendRow([
      SU.formatDate_(SU.now_(), 'yyyy-MM-dd HH:mm:ss', 'Asia/Jakarta'),
      level,
      event,
      message,
      SU.safeJson_(context || {}),
    ]);
  } catch (err) {
    console.log(level + ' ' + event + ' ' + message + ' ' + err.message);
  }
};
