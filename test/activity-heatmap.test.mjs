import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  V3_EVENTS_TABLE_SQL,
  V3_SECONDARY_TABLES_SQL,
  V3_INDEXES_AND_TRIGGERS_SQL,
} from '../dist/usage/ledger-schema-v3.js';
import {
  resolveActivityHeatmapWindow,
  computeRobustHeatmapP95,
  buildEmptyActivityHeatmap,
  queryActivityHeatmapFromIndex,
} from '../dist/usage/worker-heatmap-query.js';
import { handleQueryInsightsOp } from '../dist/usage/worker-insights-query.js';
import { aggregateLedger } from '../dist/usage/aggregate-ledger.js';
import { projectUsagePeriodSummary } from '../dist/ipc/projections/usage-period.js';

function createV3MemoryDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(V3_EVENTS_TABLE_SQL);
  for (const sql of V3_SECONDARY_TABLES_SQL) db.exec(sql);
  for (const sql of V3_INDEXES_AND_TRIGGERS_SQL) db.exec(sql);
  db.exec('PRAGMA user_version = 3;');
  return db;
}

function insertV3Event(db, overrides) {
  const row = {
    event_key: `ev-${Math.random().toString(36).slice(2)}`,
    timestamp: Math.floor(Date.now() / 1000),
    source_id: 'src-desktop',
    account_id: 'acc-1',
    account_email: 'user@example.invalid',
    account_email_lower: 'user@example.invalid',
    env_kind: 'local',
    env_id: 'local',
    trajectory_id: 'traj-1',
    model: 'claude-sonnet-4-6',
    input_tokens: 1000,
    output_tokens: 500,
    cached_tokens: 0,
    cache_write_tokens: 0,
    total_tokens: 1500,
    streaming_duration_seconds: 4.0,
    ttft_seconds: 1.0,
    turn_index: null,
    turn_active_seconds: null,
    db_file: 'conv-1.pb',
    is_synthetic: 0,
    is_superseded: 0,
    ...overrides,
  };
  db.prepare(
    `INSERT INTO events (
      event_key, timestamp, source_id, account_id, account_email, account_email_lower,
      env_kind, env_id, trajectory_id, model,
      input_tokens, output_tokens, cached_tokens, cache_write_tokens, total_tokens,
      streaming_duration_seconds, ttft_seconds, turn_index, turn_active_seconds,
      db_file, is_synthetic, is_superseded
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.event_key,
    row.timestamp,
    row.source_id,
    row.account_id,
    row.account_email,
    row.account_email_lower,
    row.env_kind,
    row.env_id,
    row.trajectory_id,
    row.model,
    row.input_tokens,
    row.output_tokens,
    row.cached_tokens,
    row.cache_write_tokens,
    row.total_tokens,
    row.streaming_duration_seconds,
    row.ttft_seconds,
    row.turn_index,
    row.turn_active_seconds,
    row.db_file,
    row.is_synthetic,
    row.is_superseded,
  );
}

function localEpochSec(year, month1, day, hour = 12, minute = 0, second = 0) {
  return Math.floor(new Date(year, month1 - 1, day, hour, minute, second, 0).getTime() / 1000);
}

test('resolveActivityHeatmapWindow aligns 53 Sunday-based weeks ending on local today', () => {
  const nowMs = new Date(2026, 5, 17, 15, 30, 0, 0).getTime(); // Wed 2026-06-17 local
  const w = resolveActivityHeatmapWindow(nowMs);
  assert.equal(w.weeks, 53);
  assert.equal(w.endDate, '2026-06-17');
  assert.equal(w.totalSlots, 52 * 7 + 3 + 1); // Wed is dow 3 -> 368 days
  const start = new Date(w.startYear, w.startMonth, w.startDayOfMonth, 0, 0, 0, 0);
  assert.equal(start.getDay(), 0, 'start date must be Sunday');
});

test('empty database produces valid 53-week empty heatmap with zero stats', () => {
  const nowMs = new Date(2026, 5, 17, 15, 30, 0, 0).getTime();
  const empty = buildEmptyActivityHeatmap(nowMs);
  assert.equal(empty.has_data, false);
  assert.equal(empty.days.length, 0);
  assert.equal(empty.weeks, 53);
  assert.equal(empty.summary.active_days, 0);
  assert.equal(empty.summary.longest_streak_days, 0);
  assert.equal(empty.summary.current_streak_days, 0);
  assert.equal(empty.summary.peak_tokens, null);
  assert.equal(empty.summary.peak_requests, null);
  assert.equal(empty.summary.peak_active_seconds, null);

  const db = createV3MemoryDb();
  const report = handleQueryInsightsOp(db, { range: '90d', nowMs });
  assert.ok(report.activity_heatmap);
  assert.equal(report.activity_heatmap.has_data, false);
  assert.equal(report.activity_heatmap.days.length, 0);
  db.close();
});

test('queryActivityHeatmapFromIndex aggregates tokens, requests, deduplicated active duration, streaks, and outlier-resistant P95', () => {
  const db = createV3MemoryDb();
  const nowMs = new Date(2026, 5, 17, 20, 0, 0, 0).getTime(); // 2026-06-17 20:00 local

  // 4-day streak ending yesterday (June 13..16), plus an older 2-day run (June 1..2)
  // On June 16: multi-step turn_index=1 with 3 rows repeating turn_active_seconds=120 -> must count 120s once!
  for (let step = 0; step < 3; step++) {
    insertV3Event(db, {
      event_key: `turn1-step-${step}`,
      timestamp: localEpochSec(2026, 6, 16, 10, step * 2),
      total_tokens: 100_000,
      turn_index: 1,
      turn_active_seconds: 120,
      ttft_seconds: 2,
      streaming_duration_seconds: 8,
    });
  }
  // Plus a CLI event (turn_index NULL) on June 16 with 30s duration
  insertV3Event(db, {
    event_key: 'cli-day16',
    source_id: 'agy-cli',
    timestamp: localEpochSec(2026, 6, 16, 18, 0),
    total_tokens: 50_000,
    turn_index: null,
    turn_active_seconds: null,
    ttft_seconds: 5,
    streaming_duration_seconds: 25,
  });

  // June 15, 14, 13 normal days
  insertV3Event(db, {
    event_key: 'd15',
    timestamp: localEpochSec(2026, 6, 15, 9, 0),
    total_tokens: 200_000,
    turn_active_seconds: 60,
  });
  insertV3Event(db, {
    event_key: 'd14',
    timestamp: localEpochSec(2026, 6, 14, 9, 0),
    total_tokens: 180_000,
    turn_active_seconds: 45,
  });
  insertV3Event(db, {
    event_key: 'd13',
    timestamp: localEpochSec(2026, 6, 13, 9, 0),
    total_tokens: 220_000,
    turn_active_seconds: 50,
  });

  // 15 more normal days in May (100k..300k tokens) + 1 extreme single-day spike (80M tokens on May 10)
  for (let day = 1; day <= 15; day++) {
    insertV3Event(db, {
      event_key: `may-${day}`,
      timestamp: localEpochSec(2026, 5, day, 14, 0),
      total_tokens: day === 10 ? 80_000_000 : 100_000 + day * 10_000,
      turn_active_seconds: 90,
    });
  }

  // Superseded & synthetic events must be ignored
  insertV3Event(db, {
    event_key: 'superseded-ev',
    timestamp: localEpochSec(2026, 6, 17, 11, 0),
    total_tokens: 9_999_999,
    is_superseded: 1,
  });
  insertV3Event(db, {
    event_key: 'synthetic-ev',
    timestamp: localEpochSec(2026, 6, 17, 11, 5),
    total_tokens: 9_999_999,
    is_synthetic: 1,
  });

  // Event belonging to another account & SSH environment (to test filtering)
  insertV3Event(db, {
    event_key: 'other-acc',
    account_id: 'acc-2',
    account_email: 'other@example.invalid',
    account_email_lower: 'other@example.invalid',
    env_kind: 'ssh',
    env_id: 'ssh:remote-box',
    timestamp: localEpochSec(2026, 6, 17, 12, 0),
    total_tokens: 500_000,
    turn_active_seconds: 300,
  });

  const allHeatmap = queryActivityHeatmapFromIndex(db, {}, nowMs);
  assert.equal(allHeatmap.has_data, true);
  assert.equal(allHeatmap.summary.active_days, 20); // May 1..15 (15) + June 13..17 (5)
  assert.equal(allHeatmap.summary.longest_streak_days, 15); // May 1..15
  assert.equal(allHeatmap.summary.current_streak_days, 5); // June 13..17

  const day16 = allHeatmap.days.find((d) => d.date === '2026-06-16');
  assert.ok(day16);
  assert.equal(day16.tokens, 350_000);
  assert.equal(day16.requests, 4);
  assert.equal(day16.active_seconds, 150, 'multi-step turn must be deduplicated (120s) + CLI (30s) = 150s');

  // Extreme spike preserved in peak_tokens, while p95_tokens stays robust against 80M outlier
  assert.deepEqual(allHeatmap.summary.peak_tokens, { date: '2026-05-10', value: 80_000_000 });
  assert.ok(
    allHeatmap.summary.p95_tokens < 10_000_000,
    `expected p95 (${allHeatmap.summary.p95_tokens}) to resist single 80M spike`,
  );

  // Account scope filter isolates acc-1 (today June 17 has no acc-1 events -> current streak still 4 ending yesterday!)
  const acc1Heatmap = queryActivityHeatmapFromIndex(db, { accountId: 'acc-1' }, nowMs);
  assert.equal(acc1Heatmap.summary.active_days, 19);
  assert.equal(acc1Heatmap.summary.current_streak_days, 4);
  assert.equal(
    acc1Heatmap.days.find((d) => d.date === '2026-06-17'),
    undefined,
  );

  // Environment scope filter isolates ssh:remote-box
  const sshHeatmap = queryActivityHeatmapFromIndex(db, { environmentId: 'ssh:remote-box' }, nowMs);
  assert.equal(sshHeatmap.summary.active_days, 1);
  assert.equal(sshHeatmap.days[0].date, '2026-06-17');
  assert.equal(sshHeatmap.days[0].tokens, 500_000);

  db.close();
});

test('local midnight boundary attributes 23:55 and 00:05 to separate local calendar days', () => {
  const db = createV3MemoryDb();
  const nowMs = new Date(2026, 5, 17, 12, 0, 0, 0).getTime();
  insertV3Event(db, {
    event_key: 'late-night',
    timestamp: localEpochSec(2026, 6, 15, 23, 55, 0),
    total_tokens: 11_000,
  });
  insertV3Event(db, {
    event_key: 'early-morning',
    timestamp: localEpochSec(2026, 6, 16, 0, 5, 0),
    total_tokens: 22_000,
  });

  const hm = queryActivityHeatmapFromIndex(db, {}, nowMs);
  assert.equal(hm.days.length, 2);
  assert.equal(hm.days[0].date, '2026-06-15');
  assert.equal(hm.days[0].tokens, 11_000);
  assert.equal(hm.days[1].date, '2026-06-16');
  assert.equal(hm.days[1].tokens, 22_000);
  db.close();
});

test('computeRobustHeatmapP95 handles empty, tiny, and outlier distributions cleanly', () => {
  assert.equal(computeRobustHeatmapP95([]), 0);
  assert.equal(computeRobustHeatmapP95([100, 300]), 300);
  const vals = [...Array.from({ length: 19 }, (_, i) => (i + 1) * 1000), 50_000_000];
  const p95 = computeRobustHeatmapP95(vals);
  assert.ok(p95 > 15_000 && p95 < 5_000_000, `unexpected p95: ${p95}`);
});

test('aggregateLedger and projectUsagePeriodSummary expose activity_heatmap once at top level for Usage & Menu Bar', () => {
  const db = createV3MemoryDb();
  const nowSec = localEpochSec(2026, 6, 17, 15, 0, 0);
  insertV3Event(db, {
    event_key: 'u-1',
    timestamp: localEpochSec(2026, 6, 16, 10, 0, 0),
    total_tokens: 120_000,
    turn_active_seconds: 90,
  });
  insertV3Event(db, {
    event_key: 'u-2',
    timestamp: localEpochSec(2026, 6, 17, 11, 0, 0),
    total_tokens: 240_000,
    turn_active_seconds: 120,
  });

  const usage = aggregateLedger(db, {
    prices: {},
    accounts: [],
    now: nowSec,
  });
  assert.ok(usage.activity_heatmap);
  assert.equal(usage.activity_heatmap.has_data, true);
  assert.equal(usage.activity_heatmap.summary.active_days, 2);
  assert.equal(usage.activity_heatmap.summary.longest_streak_days, 2);

  const projected = projectUsagePeriodSummary(usage, 'today', { includeAllPeriods: true });
  assert.ok(projected.activity_heatmap);
  assert.equal(projected.activity_heatmap.summary.active_days, 2);
  assert.equal(projected.summary.activity_heatmap, undefined, 'must not duplicate activity_heatmap inside summary');
  assert.equal(
    projected.periods?.today?.activity_heatmap,
    undefined,
    'must not repeat activity_heatmap across all 4 period snapshots',
  );
  assert.equal(projected.periods?.all?.activity_heatmap, undefined);
  db.close();
});
