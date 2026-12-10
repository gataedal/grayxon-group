const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const mailbox = fs.readFileSync(path.join(root, 'mailbox.js'), 'utf8');
const portal = fs.readFileSync(path.join(root, 'portal.html'), 'utf8');
const trabajo = fs.readFileSync(path.join(root, 'grayxon-trabajo.js'), 'utf8');
const agenda = fs.readFileSync(path.join(root, 'creator-home-agenda.js'), 'utf8');

test('the existing manager form supports per-mission dates and multi-creator assignment', () => {
  assert.match(app, /data-mission-recipient/);
  assert.match(app, /data-mission-start/);
  assert.match(app, /data-mission-end/);
  assert.match(app, /data-add-metric/);
  assert.match(app, /data-add-checklist/);
  assert.match(app, /data-add-battle/);
  assert.match(app, /data-remove-optional-section/);
  assert.match(app, /refreshDailyPreviews/);
});

test('creator mission view supports structured details and a direct mission target', () => {
  assert.match(app, /data-mission-card-id/);
  assert.match(app, /gx-mission-details/);
  assert.match(app, /data-mission-checklist-toggle/);
  assert.match(app, /pendingNotificationTarget = \{ type:'missions', missionId/);
  assert.match(app, /nav\('space'\)/);
});

test('manager progress editor and mission history are connected', () => {
  assert.match(app, /data-manager-save-progress/);
  assert.match(app, /mission_progress_history/);
  assert.match(app, /GXMissionCalculations\.progressPercent/);
});

test('mission delivery reuses the existing mailbox and deep-links to the mission', () => {
  assert.match(mailbox, /sendMissionNotice/);
  assert.match(mailbox, /related_mission_id/);
  assert.match(mailbox, /data-mail-open-mission/);
  assert.match(mailbox, /gx:open-mission/);
  assert.match(app, /window\.GXMailbox\?\.sendMissionNotice/);
  assert.match(app, /n\.link_page === 'mailbox'/);
});

test('Mis creadores reuses the existing Gestión reports page instead of duplicating reports', () => {
  assert.match(app, /data-manager-creators-tab="creators"/);
  assert.match(app, /data-manager-creators-tab="missions"/);
  assert.match(app, /data-manager-creators-tab="reports"/);
  assert.match(app, /grayxon-trabajo\.html\?tab=reports&embedded=1/);
  assert.match(trabajo, /requestedTab/);
  assert.match(agenda, /AGENDA_CACHE_TTL=300000/);
  assert.match(agenda, /IntersectionObserver/);
  assert.match(app, /gxHandleCreatorAgendaRealtimeChange/);
  assert.match(portal, /grayxon-mission-calculations\.js/);
});


test('the existing manager mission form closes its header before rendering recipient controls', () => {
  assert.ok(app.includes("id=\"cancelCreatorMission\">Cerrar</button></div>'+creatorPicker+'<div id=\"missionBatchList\">"));
});
