var SU = typeof SU !== 'undefined' ? SU : {};

SU.getSpreadsheet_ = function () {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Suratify must be bound to a Google Spreadsheet.');
  return ss;
};

SU.getUserEmail_ = function () {
  try {
    return Session.getActiveUser().getEmail() || '';
  } catch (err) {
    return '';
  }
};

SU.now_ = function () {
  return new Date();
};

SU.formatDate_ = function (date, pattern, timezone) {
  if (!date) return '';
  return Utilities.formatDate(new Date(date), timezone || 'Asia/Jakarta', pattern || 'yyyy-MM-dd');
};

SU.toDisplayValue_ = function (value, config) {
  if (value === null || value === undefined) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return SU.formatDate_(value, config.dateFormat, config.timezone);
  }
  return String(value);
};

SU.parseBoolean_ = function (value, fallback) {
  if (value === null || value === undefined || String(value).trim() === '') return !!fallback;
  var normalized = String(value).trim().toLowerCase();
  if (['true', 'yes', 'y', '1', 'on'].indexOf(normalized) !== -1) return true;
  if (['false', 'no', 'n', '0', 'off'].indexOf(normalized) !== -1) return false;
  return !!fallback;
};

SU.parseInteger_ = function (value, fallback, min, max) {
  var parsed = parseInt(value, 10);
  if (isNaN(parsed)) parsed = fallback;
  if (min !== undefined && parsed < min) parsed = min;
  if (max !== undefined && parsed > max) parsed = max;
  return parsed;
};

SU.splitCsv_ = function (value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map(function (item) {
      return item.trim();
    })
    .filter(function (item) {
      return item !== '';
    });
};

SU.normalizeKey_ = function (value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
};

SU.escapeRegExp_ = function (value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

SU.sanitizeFileName_ = function (value) {
  var out = String(value || '')
    .replace(/[\\/:*?"<>|#%{}~&]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return out || 'generated-document';
};

SU.safeJson_ = function (value) {
  try {
    return JSON.stringify(value || {});
  } catch (err) {
    return JSON.stringify({ jsonError: err.message });
  }
};

SU.hash_ = function (value) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value));
  return raw
    .map(function (byte) {
      var normalized = byte < 0 ? byte + 256 : byte;
      return ('0' + normalized.toString(16)).slice(-2);
    })
    .join('');
};

SU.randomId_ = function (prefix) {
  return (prefix || '') + Utilities.getUuid().replace(/-/g, '').slice(0, 18);
};

SU.htmlEscape_ = function (value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

SU.withLock_ = function (name, callback) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    throw new Error(name + ' is already running. Try again after the current execution finishes.');
  }
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
};

SU.getSpreadsheetParentFolder_ = function () {
  try {
    var spreadsheetFile = DriveApp.getFileById(SU.getSpreadsheet_().getId());
    var parents = spreadsheetFile.getParents();
    if (parents.hasNext()) return parents.next();
  } catch (err) {
    SU.log_('WARN', 'folder.parent_fallback', 'Could not resolve spreadsheet parent folder', {
      error: err.message,
    });
  }
  return DriveApp.getRootFolder();
};

SU.buildWebAppUrl_ = function (baseUrl, verificationId) {
  if (!baseUrl) return '';
  var separator = String(baseUrl).indexOf('?') === -1 ? '?' : '&';
  return baseUrl + separator + 'v=' + encodeURIComponent(verificationId);
};

SU.isBlank_ = function (value) {
  return value === null || value === undefined || String(value).trim() === '';
};

SU.coalesce_ = function () {
  for (var index = 0; index < arguments.length; index++) {
    if (!SU.isBlank_(arguments[index])) return arguments[index];
  }
  return '';
};
