const test = require('node:test');
const assert = require('node:assert/strict');
const mission = require('../grayxon-mission-calculations.js');

test('calcula días inclusivos del periodo', () => {
  assert.equal(mission.dateSpanDays('2026-12-01', '2026-12-15'), 15);
  assert.equal(mission.dateSpanDays('2026-12-09', '2026-12-09'), 1);
  assert.equal(mission.dateSpanDays('2026-12-10', '2026-12-09'), 0);
});

test('usa la fecha local de Colombia para los periodos', () => {
  assert.equal(mission.todayInBogota(new Date('2026-12-10T02:00:00.000Z')), '2026-12-09');
  assert.equal(mission.todayInBogota(new Date('2026-12-10T05:00:00.000Z')), '2026-12-10');
});

test('redondea hacia arriba la meta diaria', () => {
  assert.equal(mission.dailyTarget(80000, 15), 5334);
  assert.equal(mission.dailyTarget(0, 15), 0);
  assert.equal(mission.dailyTarget(100, 0), 100);
});

test('resume avance, pendiente y ritmo necesario', () => {
  const result = mission.metricSummary(
    { id: 'diamonds', label: 'Diamantes', target: 80000, daily_target: 5334 },
    { metric_values: { diamonds: 30000 } },
    '2026-12-01',
    '2026-12-15',
    '2026-12-05'
  );
  assert.equal(result.current, 30000);
  assert.equal(result.remaining, 50000);
  assert.equal(result.totalDays, 15);
  assert.equal(result.daysRemaining, 11);
  assert.equal(result.dailyTarget, 5334);
  assert.equal(result.actualAverage, 6000);
  assert.equal(result.requiredAverage, 4546);
  assert.equal(result.percent, 38);
  const expired = mission.metricSummary({ id: 'diamonds', target: 80000 }, { metric_values: { diamonds: 30000 } }, '2026-12-01', '2026-12-05', '2026-12-06');
  assert.equal(expired.requiredAverage, null);
});

test('calcula porcentaje de misiones con varias metas y checklist', () => {
  const result = mission.progressPercent(
    { mission_data: {
      metrics: [{ id: 'diamonds', target: 1000 }],
      checklist: [{ id: 'live-plan' }, { id: 'training' }]
    } },
    { metric_values: { diamonds: 500 }, checklist_values: { 'live-plan': true } }
  );
  assert.equal(result, 50);
});

test('mantiene compatibilidad con misiones heredadas', () => {
  assert.equal(mission.progressPercent({ type: 'numeric', target: 100 }, { value: 45 }), 45);
  assert.equal(mission.progressPercent({ type: 'checkbox' }, { completed: true }), 100);
  assert.equal(mission.progressPercent({ type: 'checkbox' }, { completed: false }), 0);
});

test('asigna iconos según el tipo de métrica', () => {
  assert.equal(mission.metricIcon({ label: 'Diamantes' }), '💎');
  assert.equal(mission.metricIcon({ label: 'Días válidos' }), '📅');
  assert.equal(mission.metricIcon({ label: 'Horas válidas' }), '⏱️');
  assert.equal(mission.metricIcon({ label: 'Miembros del club de fans' }), '👥');
  assert.equal(mission.metricIcon({ label: 'Sesiones LIVE' }), '🎥');
  assert.equal(mission.metricIcon({ label: 'Objetivo personalizado' }), '🎯');
});
