var SU = typeof SU !== 'undefined' ? SU : {};

SU.deleteTriggersByHandler_ = function (handlerName) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction && trigger.getHandlerFunction() === handlerName) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
};

SU.deleteResumeTriggers_ = function () {
  SU.deleteTriggersByHandler_(SU.RESUME_TRIGGER_HANDLER);
};

SU.scheduleResumeTrigger_ = function (afterMinutes) {
  SU.deleteResumeTriggers_();
  ScriptApp.newTrigger(SU.RESUME_TRIGGER_HANDLER)
    .timeBased()
    .after(Math.max(1, afterMinutes) * 60 * 1000)
    .create();
};

SU.installDailyTrigger = function () {
  SU.setupWorkbook();
  var config = SU.readConfig_();
  SU.deleteTriggersByHandler_(SU.SCHEDULED_TRIGGER_HANDLER);
  ScriptApp.newTrigger(SU.SCHEDULED_TRIGGER_HANDLER)
    .timeBased()
    .everyDays(1)
    .atHour(config.dailyTriggerHour)
    .create();
  SU.log_('INFO', 'trigger.daily_installed', 'Daily Suratify trigger installed', {
    hour: config.dailyTriggerHour,
  });
  return 'Daily Suratify trigger installed at hour ' + config.dailyTriggerHour + '.';
};

SU.uninstallTriggers = function () {
  SU.deleteTriggersByHandler_(SU.SCHEDULED_TRIGGER_HANDLER);
  SU.deleteTriggersByHandler_(SU.RESUME_TRIGGER_HANDLER);
  SU.log_('INFO', 'trigger.uninstalled', 'Suratify triggers removed', {});
  return 'Suratify triggers removed.';
};
