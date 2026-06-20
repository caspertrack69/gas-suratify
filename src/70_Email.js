var SU = typeof SU !== 'undefined' ? SU : {};

SU.sendGeneratedEmail_ = function (recipientEmail, row, config, template, tokens, pdfBlob) {
  var subjectPattern = SU.coalesce_(template && template.emailSubject, config.defaultEmailSubject);
  var bodyPattern = SU.coalesce_(template && template.emailBody, config.defaultEmailBody);
  var subject = SU.replaceTextTokens_(subjectPattern, tokens, true);
  var body = SU.replaceTextTokens_(bodyPattern, tokens, true);
  var attachments = [];
  if (pdfBlob) attachments.push(pdfBlob);

  MailApp.sendEmail({
    to: recipientEmail,
    subject: subject,
    body: body,
    name: config.senderName || SU.APP_NAME,
    attachments: attachments,
  });

  SU.log_('INFO', 'email.sent', 'Generated document email sent', {
    recipientEmail: recipientEmail,
    rowNumber: row._rowNumber,
    documentNumber: tokens.document_number,
  });
};

SU.sendCompletionEmailToOwner_ = function (state, config) {
  var owner = SU.getUserEmail_();
  if (!owner) return;
  var subject = '[' + SU.APP_NAME + '] Generation completed: ' + state.generated + ' generated';
  var body = SU.buildCompletionEmailBody_(state);
  MailApp.sendEmail({
    to: owner,
    subject: subject,
    body: body,
    name: config.senderName || SU.APP_NAME,
  });
};

SU.buildCompletionEmailBody_ = function (state) {
  var lines = [];
  lines.push('Suratify generation completed.');
  lines.push('');
  lines.push('Run ID: ' + state.runId);
  lines.push('Status: ' + state.status);
  lines.push('Started At: ' + state.startedAt);
  lines.push('Finished At: ' + (state.finishedAt || ''));
  lines.push('Queued: ' + state.queued);
  lines.push('Processed: ' + state.processed);
  lines.push('Generated: ' + state.generated);
  lines.push('Failed: ' + state.failed);
  lines.push('Emailed: ' + state.emailed);

  if (state.errors && state.errors.length > 0) {
    lines.push('');
    lines.push('Recent errors:');
    state.errors.slice(-10).forEach(function (error) {
      lines.push('- ' + error.event + ': ' + error.message);
    });
  }

  lines.push('');
  lines.push('Open the Generated and AuditLog sheets for details.');
  return lines.join('\n');
};
