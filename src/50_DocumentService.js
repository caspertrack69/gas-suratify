var SU = typeof SU !== 'undefined' ? SU : {};

SU.resolveTemplate_ = function (row, config, catalog) {
  var rowTemplateId = String(row[config.templateIdColumn] || '').trim();
  var templateKey = SU.normalizeKey_(row[config.templateKeyColumn] || 'default');
  var template = catalog[templateKey] || null;
  var templateId = rowTemplateId || (template && template.templateId) || config.defaultTemplateId;

  return {
    templateKey: templateKey || 'default',
    templateId: templateId,
    template: template,
  };
};

SU.resolveOutputFolder_ = function (row, config, template) {
  var folderId = SU.coalesce_(
    row[config.outputFolderIdColumn],
    template && template.outputFolderId,
    config.defaultOutputFolderId
  );

  if (folderId) return DriveApp.getFolderById(String(folderId).trim());
  return SU.getSpreadsheetParentFolder_();
};

SU.resolveSendEmail_ = function (row, config, template) {
  var rowValue = row[config.sendEmailColumn];
  if (!SU.isBlank_(rowValue)) return SU.parseBoolean_(rowValue, false);
  if (template && !SU.isBlank_(template.sendEmail))
    return SU.parseBoolean_(template.sendEmail, false);
  return config.sendEmailByDefault;
};

SU.buildVerification_ = function (config, documentNumber, dataHash) {
  if (!config.verificationEnabled) return { verificationId: '', verificationUrl: '' };
  var seed = documentNumber + ':' + dataHash + ':' + SU.randomId_('');
  var verificationId = 'stfy_' + SU.hash_(seed).slice(0, 20);
  return {
    verificationId: verificationId,
    verificationUrl: SU.buildWebAppUrl_(config.verifyWebAppUrl, verificationId),
  };
};

SU.generateFromRow_ = function (row, config, catalog, state) {
  var resolved = SU.resolveTemplate_(row, config, catalog);
  var template = resolved.template;
  SU.assertTemplateReady_(resolved.templateId);

  var dataHash = SU.buildDataHash_(row, config);
  var existingNumber = String(row[config.documentNumberColumn] || '').trim();
  var documentNumber = existingNumber || SU.nextDocumentNumber_(config, resolved.templateKey);
  var verification = SU.buildVerification_(config, documentNumber, dataHash);

  var baseTokens = SU.buildTokens_(row, config, {
    run_id: state.runId,
    spreadsheet_row: row._rowNumber,
    source_sheet: SU.SHEETS.DATA,
    template_key: resolved.templateKey,
    template_id: resolved.templateId,
    document_number: documentNumber,
    verification_id: verification.verificationId,
    verification_url: verification.verificationUrl,
    verification_qr_url: verification.verificationUrl
      ? 'https://quickchart.io/qr?size=180&text=' + encodeURIComponent(verification.verificationUrl)
      : '',
  });

  var filenamePattern = SU.coalesce_(
    template && template.filenamePattern,
    config.filenamePattern,
    '{{document_number}} - {{name}}'
  );
  var filename = SU.sanitizeFileName_(SU.replaceTextTokens_(filenamePattern, baseTokens, false));
  var folder = SU.resolveOutputFolder_(row, config, template);
  var templateFile = DriveApp.getFileById(resolved.templateId);
  var docFile = templateFile.makeCopy(filename, folder);
  var document = DocumentApp.openById(docFile.getId());

  SU.applyTokensToDocument_(document, baseTokens);
  var leftovers = SU.findUnreplacedPlaceholders_(document);
  if (leftovers.length > 0) {
    var message = 'Unreplaced placeholders found: ' + leftovers.join(', ');
    if (config.unreplacedPlaceholderPolicy === 'FAIL') throw new Error(message);
    SU.log_('WARN', 'document.unreplaced_placeholders', message, {
      documentNumber: documentNumber,
      fileId: docFile.getId(),
    });
  }

  document.saveAndClose();

  var pdfFile = null;
  var pdfBlob = null;
  if (config.createPdf) {
    pdfBlob = docFile.getAs(MimeType.PDF).setName(filename + '.pdf');
    pdfFile = folder.createFile(pdfBlob);
  }

  var emailedAt = '';
  var recipientEmail = String(row[config.emailColumn] || '').trim();
  var shouldEmail = SU.resolveSendEmail_(row, config, template);
  if (shouldEmail) {
    if (!recipientEmail) throw new Error('send_email is TRUE but recipient email is empty.');
    SU.sendGeneratedEmail_(recipientEmail, row, config, template, baseTokens, pdfBlob);
    emailedAt = SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone);
    state.emailed++;
  }

  if (!config.retainDocs && pdfFile) {
    docFile.setTrashed(true);
  }

  var result = {
    generatedAt: SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone),
    runId: state.runId,
    sourceSheet: SU.SHEETS.DATA,
    sourceRow: row._rowNumber,
    templateKey: resolved.templateKey,
    templateId: resolved.templateId,
    documentNumber: documentNumber,
    verificationId: verification.verificationId,
    verificationUrl: verification.verificationUrl,
    docFileId: docFile.getId(),
    docUrl: docFile.getUrl(),
    pdfFileId: pdfFile ? pdfFile.getId() : '',
    pdfUrl: pdfFile ? pdfFile.getUrl() : '',
    recipientEmail: recipientEmail,
    emailedAt: emailedAt,
    status: 'GENERATED',
    dataHash: dataHash,
    errorMessage: '',
  };

  return result;
};

SU.generatedResultToRow_ = function (result) {
  return [
    result.generatedAt,
    result.runId,
    result.sourceSheet,
    result.sourceRow,
    result.templateKey,
    result.templateId,
    result.documentNumber,
    result.verificationId,
    result.verificationUrl,
    result.docFileId,
    result.docUrl,
    result.pdfFileId,
    result.pdfUrl,
    result.recipientEmail,
    result.emailedAt,
    result.status,
    result.dataHash,
    result.errorMessage,
  ];
};
