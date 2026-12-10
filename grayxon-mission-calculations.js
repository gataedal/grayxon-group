(function attachMissionCalculations(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GXMissionCalculations = api;
})(typeof window !== 'undefined' ? window : globalThis, function createMissionCalculations() {
  'use strict';
  const DAY_MS = 86400000;

  function dateMs(value) {
    if (!value) return null;
    const match = String(value).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const timestamp = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isFinite(timestamp) ? timestamp : null;
  }

  function dateSpanDays(start, end) {
    const startMs = dateMs(start), endMs = dateMs(end);
    if (startMs === null || endMs === null || endMs < startMs) return 0;
    return Math.floor((endMs - startMs) / DAY_MS) + 1;
  }

  function todayInBogota(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return values.year + '-' + values.month + '-' + values.day;
  }

  function dailyTarget(total, days) {
    const target = Math.max(0, Number(total) || 0);
    const span = Math.max(1, Number(days) || 1);
    return Math.ceil(target / span);
  }

  function metricIcon(metric = {}) {
    const text = (String(metric.label || '') + ' ' + String(metric.unit || '')).toLowerCase();
    if (/diamant|diamond|moneda|coin/.test(text)) return '💎';
    if (/\bd[ií]as?\b|days?|jornadas?/.test(text)) return '📅';
    if (/\bhoras?\b|hours?|tiempo/.test(text)) return '⏱️';
    if (/club|fans?|miembros|followers|seguidores/.test(text)) return '👥';
    if (/live|transmisi|directo|stream/.test(text)) return '🎥';
    if (/batalla|battle/.test(text)) return '⚔️';
    return '🎯';
  }

  function metricSummary(metric, progress = {}, start, end, today, index = 0) {
    const totalDays = Math.max(1, dateSpanDays(start, end) || 1);
    const startMs = dateMs(start), endMs = dateMs(end);
    const todayMs = dateMs(today) ?? dateMs(todayInBogota());
    const values = progress.metric_values || {};
    const current = Math.max(0, Number(values[metric?.id] ?? (index === 0 ? progress.value : 0)) || 0);
    const target = Math.max(0, Number(metric?.target) || 0);
    const remaining = Math.max(0, target - current);
    const daysRemaining = endMs !== null && endMs >= todayMs
      ? Math.max(0, Math.floor((endMs - todayMs) / DAY_MS) + 1)
      : 0;
    const elapsedDays = startMs !== null
      ? Math.max(1, Math.min(totalDays, Math.floor((todayMs - startMs) / DAY_MS) + 1))
      : 1;
    return {
      current,
      target,
      remaining,
      totalDays,
      elapsedDays,
      daysRemaining,
      dailyTarget: Math.max(0, Number(metric?.daily_target) || dailyTarget(target, totalDays)),
      actualAverage: current / elapsedDays,
      requiredAverage: daysRemaining ? Math.ceil(remaining / daysRemaining) : (remaining === 0 ? 0 : null),
      percent: target ? Math.min(100, Math.round(current / target * 100)) : 0
    };
  }

  function progressPercent(mission, progress = {}) {
    const data = mission?.mission_data || {};
    const metrics = Array.isArray(data.metrics) ? data.metrics : [];
    const checklist = Array.isArray(data.checklist) ? data.checklist : [];
    const values = progress.metric_values || {};
    const checks = progress.checklist_values || {};
    const parts = [
      ...metrics.map((metric, index) => {
        const target = Number(metric?.target) || 0;
        if (target <= 0) return 0;
        const value = Math.max(0, Number(values[metric.id] ?? (index === 0 ? progress.value : 0)) || 0);
        return Math.min(100, Math.round(value / target * 100));
      }),
      ...checklist.map(item => checks[item.id] === true ? 100 : 0)
    ];
    if (parts.length) return Math.round(parts.reduce((sum, value) => sum + value, 0) / parts.length);
    if (mission?.type === 'checkbox') return progress.completed ? 100 : 0;
    const target = Number(mission?.target) || 0;
    return target > 0 ? Math.min(100, Math.round((Number(progress.value) || 0) / target * 100)) : 0;
  }

  return Object.freeze({ dateSpanDays, dailyTarget, todayInBogota, metricIcon, metricSummary, progressPercent });
});
