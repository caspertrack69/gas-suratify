var SU = typeof SU !== 'undefined' ? SU : {};

function onOpen() {
  SU.onOpen_();
}

function doGet(e) {
  return SU.handleVerifyRequest_(e);
}

function SU_setupWorkbook() {
  var message = SU.setupWorkbook();
  SU.alert_(message);
}

function SU_runGenerationNow() {
  var message = SU.runGenerationNow();
  SU.alert_(message);
}

function SU_resumeGeneration() {
  var message = SU.resumeGeneration();
  SU.alert_(message);
}

function SU_generateSelectedRows() {
  var message = SU.generateSelectedRows();
  SU.alert_(message);
}

function SU_runScheduledGeneration() {
  return SU.runScheduledGeneration();
}

function SU_runResumeGeneration() {
  return SU.runResumeGeneration();
}

function SU_installDailyTrigger() {
  var message = SU.installDailyTrigger();
  SU.alert_(message);
}

function SU_uninstallTriggers() {
  var message = SU.uninstallTriggers();
  SU.alert_(message);
}

function SU_resetGenerationState() {
  var message = SU.resetGenerationState();
  SU.alert_(message);
}

function SU_smokeTest() {
  SU.setupWorkbook();
  var config = SU.readConfig_();
  if (!config.defaultTemplateId) {
    SU.alert_(
      'Smoke test passed. Add DEFAULT_TEMPLATE_ID or Templates.template_id before generation.'
    );
    return;
  }
  SU.assertTemplateReady_(config.defaultTemplateId);
  SU.alert_('Suratify smoke test passed. Template is accessible.');
}

SU.onOpen_ = function () {
  SpreadsheetApp.getUi()
    .createMenu('Suratify')
    .addItem('1. Setup workbook', 'SU_setupWorkbook')
    .addSeparator()
    .addItem('Generate pending rows now', 'SU_runGenerationNow')
    .addItem('Generate selected Data rows', 'SU_generateSelectedRows')
    .addItem('Resume current generation', 'SU_resumeGeneration')
    .addItem('Smoke test', 'SU_smokeTest')
    .addSeparator()
    .addItem('Install daily trigger', 'SU_installDailyTrigger')
    .addItem('Remove Suratify triggers', 'SU_uninstallTriggers')
    .addSeparator()
    .addItem('Reset generation state', 'SU_resetGenerationState')
    .addToUi();
};

SU.alert_ = function (message) {
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (err) {
    console.log(message);
  }
};
