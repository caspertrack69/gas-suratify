var SU = typeof SU !== 'undefined' ? SU : {};

SU.buildTokens_ = function (row, config, systemTokens) {
  var tokens = {};

  Object.keys(row).forEach(function (key) {
    if (key.charAt(0) === '_') return;
    tokens[key] = SU.toDisplayValue_(row[key], config);
    tokens[SU.normalizeKey_(key)] = SU.toDisplayValue_(row[key], config);
  });

  Object.keys(systemTokens || {}).forEach(function (key) {
    tokens[key] = SU.toDisplayValue_(systemTokens[key], config);
    tokens[SU.normalizeKey_(key)] = SU.toDisplayValue_(systemTokens[key], config);
  });

  tokens.generated_date = SU.formatDate_(SU.now_(), config.dateFormat, config.timezone);
  tokens.generated_at = SU.formatDate_(SU.now_(), config.datetimeFormat, config.timezone);
  tokens.app_name = SU.APP_NAME;
  tokens.app_version = SU.VERSION;

  return tokens;
};

SU.replaceTextTokens_ = function (text, tokens, keepUnknown) {
  return String(text || '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, function (full, key) {
    var normalized = SU.normalizeKey_(key);
    if (Object.prototype.hasOwnProperty.call(tokens, key)) return tokens[key];
    if (Object.prototype.hasOwnProperty.call(tokens, normalized)) return tokens[normalized];
    return keepUnknown ? full : '';
  });
};

SU.applyTokensToDocument_ = function (document, tokens) {
  var containers = [];
  if (document.getBody()) containers.push(document.getBody());
  if (document.getHeader()) containers.push(document.getHeader());
  if (document.getFooter()) containers.push(document.getFooter());

  containers.forEach(function (container) {
    SU.replacePlaceholdersInContainer_(container, tokens);
  });
};

SU.replacePlaceholdersInContainer_ = function (container, tokens) {
  var pattern = '\\{\\{\\s*[^}]+?\\s*\\}\\}';
  var range = container.findText(pattern);
  var guard = 0;

  while (range && guard < 5000) {
    guard++;
    var textElement = range.getElement().asText();
    var start = range.getStartOffset();
    var end = range.getEndOffsetInclusive();
    var matched = textElement.getText().slice(start, end + 1);
    var key = matched.replace(/^\{\{\s*/, '').replace(/\s*\}\}$/, '');
    var normalized = SU.normalizeKey_(key);
    var hasExact = Object.prototype.hasOwnProperty.call(tokens, key);
    var hasNormalized = Object.prototype.hasOwnProperty.call(tokens, normalized);

    if (hasExact || hasNormalized) {
      var value = hasExact ? tokens[key] : tokens[normalized];
      var replacement = String(value === null || value === undefined ? '' : value);
      textElement.deleteText(start, end);
      if (replacement) textElement.insertText(start, replacement);
      range = container.findText(pattern);
    } else {
      range = container.findText(pattern, range);
    }
  }
};

SU.findUnreplacedPlaceholders_ = function (document) {
  var found = [];
  var containers = [];
  if (document.getBody()) containers.push(document.getBody());
  if (document.getHeader()) containers.push(document.getHeader());
  if (document.getFooter()) containers.push(document.getFooter());

  containers.forEach(function (container) {
    var search = container.findText('\\{\\{[^}]+\\}\\}');
    while (search) {
      try {
        found.push(
          search
            .getElement()
            .asText()
            .getText()
            .slice(search.getStartOffset(), search.getEndOffsetInclusive() + 1)
        );
      } catch (err) {
        found.push('{{unknown_placeholder}}');
      }
      search = container.findText('\\{\\{[^}]+\\}\\}', search);
      if (found.length >= 20) break;
    }
  });

  return found;
};

SU.buildDataHash_ = function (row, config) {
  var excluded = {};
  [
    config.statusColumn,
    config.errorColumn,
    config.documentNumberColumn,
    config.docUrlColumn,
    config.pdfUrlColumn,
    config.verifyUrlColumn,
    config.generatedAtColumn,
  ].forEach(function (key) {
    if (key) excluded[key] = true;
  });

  var payload = {};
  Object.keys(row)
    .sort()
    .forEach(function (key) {
      if (key.charAt(0) === '_' || excluded[key]) return;
      payload[key] = SU.toDisplayValue_(row[key], config);
    });

  return SU.hash_(SU.safeJson_(payload));
};

SU.assertTemplateReady_ = function (templateId) {
  if (!templateId)
    throw new Error('Template ID is empty. Fill DEFAULT_TEMPLATE_ID or Templates.template_id.');
  try {
    DriveApp.getFileById(templateId).getName();
  } catch (err) {
    throw new Error('Cannot access template ID ' + templateId + ': ' + err.message);
  }
};
