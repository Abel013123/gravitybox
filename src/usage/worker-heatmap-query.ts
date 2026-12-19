import type { DatabaseSync } from 'node:sqlite';
import { buildEventIndexFilterWhere, type EventIndexFilter } from './aggregate-index-query.js';
import { matchesUsageAccountFilter } from './aggregate-identity.js';
import type { ActivityHeatmapData, ActivityHeatmapDay, ActivityHeatmapPeak } from '../usage-types.js';
import type { InsightEventSample } from '../insights/types.js';
import { resolveActiveEventsSource } from './ledger-schema-v3.js';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function matchesHeatmapEnvironmentFilter(envKind: 'local' | 'ssh', envId: string, filterEnvId: string): boolean {
  if (filterEnvId === 'all') return true;
  if (filterEnvId === 'local') return envKind === 'local';
  if (filterEnvId === 'ssh') return envKind === 'ssh';
  return envId === filterEnvId;
}

const HEATMAP_PRIOR_FULL_WEEKS = 52;
const MAX_SINGLE_TURN_SECONDS = 86_400;
const MAX_DAILY_ACTIVE_SECONDS = 86_400;

export interface HeatmapWindowBounds {
  weeks: number;
  totalSlots: number;
  startYear: number;
  startMonth: number;
  startDayOfMonth: number;
  startDate: string;
  endDate: string;
  startSec: number;
  endExclusiveSec: number;
  timezoneOffsetMin: number;
}

function formatYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

/**
 * Resolve the Sunday-aligned 52–53 week local calendar window ending on local `today`.
 * Uses local calendar arithmetic (`new Date(y, m, d)`) so DST transitions never shift day keys.
 */
export function resolveActivityHeatmapWindow(nowMs: number): HeatmapWindowBounds {
  const safeNowMs = Number.isFinite(nowMs) && nowMs > 0 ? nowMs : Date.now();
  const now = new Date(safeNowMs);
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const todayDay = now.getDate();
  const todayMidnight = new Date(todayYear, todayMonth, todayDay, 0, 0, 0, 0);
  const todayDow = todayMidnight.getDay(); // 0=Sun..6=Sat
  const totalSlots = HEATMAP_PRIOR_FULL_WEEKS * 7 + todayDow + 1;
  const startMidnight = new Date(todayYear, todayMonth, todayDay - (totalSlots - 1), 0, 0, 0, 0);
  const tomorrowMidnight = new Date(todayYear, todayMonth, todayDay + 1, 0, 0, 0, 0);
  const asOfExclusiveSec = Math.floor(safeNowMs / 1000) + 1;

  return {
    weeks: HEATMAP_PRIOR_FULL_WEEKS + 1,
    totalSlots,
    startYear: startMidnight.getFullYear(),
    startMonth: startMidnight.getMonth(),
    startDayOfMonth: startMidnight.getDate(),
    startDate: formatYmd(startMidnight.getFullYear(), startMidnight.getMonth(), startMidnight.getDate()),
    endDate: formatYmd(todayYear, todayMonth, todayDay),
    startSec: Math.floor(startMidnight.getTime() / 1000),
    endExclusiveSec: Math.min(Math.floor(tomorrowMidnight.getTime() / 1000), asOfExclusiveSec),
    timezoneOffsetMin: -now.getTimezoneOffset(),
  };
}

/**
 * Outlier-resistant 95th percentile cap over positive daily values.
 * For small datasets (< 4 active days), returns the observed max so every bucket remains distinct.
 */
export function computeRobustHeatmapP95(positiveValues: number[]): number {
  const clean = positiveValues.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (clean.length === 0) return 0;
  if (clean.length < 4) return clean[clean.length - 1] ?? 0;
  const pos = (clean.length - 1) * 0.95;
  const lo = Math.floor(pos);
  const hi = Math.min(clean.length - 1, Math.ceil(pos));
  const weight = pos - lo;
  const loVal = clean[lo] ?? 0;
  const hiVal = clean[hi] ?? loVal;
  return loVal + (hiVal - loVal) * weight;
}

function localDateKeyFromEpochSec(sec: number, cache: Map<number, string>): string {
  // Every standard & DST IANA timezone offset is a multiple of 15 minutes (900s),
  // so flooring to 900s preserves the exact local YYYY-MM-DD while caching lookups.
  const q = Math.floor(sec / 900);
  const cached = cache.get(q);
  if (cached !== undefined) return cached;
  const d = new Date(q * 900 * 1000);
  const key = formatYmd(d.getFullYear(), d.getMonth(), d.getDate());
  cache.set(q, key);
  return key;
}

function finalizeHeatmapFromDailyMap(
  bounds: HeatmapWindowBounds,
  dailyMap: Map<string, { tokens: number; requests: number; activeSeconds: number }>,
): ActivityHeatmapData {
  const days: ActivityHeatmapDay[] = [];
  let activeDays = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let totalTokens = 0;
  let totalRequests = 0;
  let totalActiveSeconds = 0;
  let peakTokens: ActivityHeatmapPeak | null = null;
  let peakRequests: ActivityHeatmapPeak | null = null;
  let peakActiveSeconds: ActivityHeatmapPeak | null = null;
  const tokenPositives: number[] = [];
  const requestPositives: number[] = [];
  const durationPositives: number[] = [];

  const activeBySlot: boolean[] = new Array(bounds.totalSlots).fill(false);

  for (let i = 0; i < bounds.totalSlots; i++) {
    const slotDate = new Date(bounds.startYear, bounds.startMonth, bounds.startDayOfMonth + i, 0, 0, 0, 0);
    const key = formatYmd(slotDate.getFullYear(), slotDate.getMonth(), slotDate.getDate());
    const entry = dailyMap.get(key);
    const tokens = entry ? Math.max(0, Math.round(entry.tokens)) : 0;
    const requests = entry ? Math.max(0, Math.round(entry.requests)) : 0;
    const activeSec = entry ? Math.min(MAX_DAILY_ACTIVE_SECONDS, Math.max(0, Math.round(entry.activeSeconds))) : 0;
    const isActive = requests > 0 || tokens > 0 || activeSec > 0;
    activeBySlot[i] = isActive;

    if (isActive) {
      activeDays += 1;
      runningStreak += 1;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
      totalTokens += tokens;
      totalRequests += requests;
      totalActiveSeconds += activeSec;
      days.push({
        date: key,
        tokens,
        requests,
        active_seconds: activeSec,
      });
      if (tokens > 0) {
        tokenPositives.push(tokens);
        if (!peakTokens || tokens > peakTokens.value) peakTokens = { date: key, value: tokens };
      }
      if (requests > 0) {
        requestPositives.push(requests);
        if (!peakRequests || requests > peakRequests.value) peakRequests = { date: key, value: requests };
      }
      if (activeSec > 0) {
        durationPositives.push(activeSec);
        if (!peakActiveSeconds || activeSec > peakActiveSeconds.value) {
          peakActiveSeconds = { date: key, value: activeSec };
        }
      }
    } else {
      runningStreak = 0;
    }
  }

  let currentStreak = 0;
  let idx = bounds.totalSlots - 1;
  if (idx >= 0 && !activeBySlot[idx] && idx - 1 >= 0 && activeBySlot[idx - 1]) {
    idx -= 1;
  }
  while (idx >= 0 && activeBySlot[idx]) {
    currentStreak += 1;
    idx -= 1;
  }

  return {
    weeks: bounds.weeks,
    start_date: bounds.startDate,
    end_date: bounds.endDate,
    total_slots: bounds.totalSlots,
    timezone_offset_min: bounds.timezoneOffsetMin,
    has_data: activeDays > 0,
    days,
    summary: {
      active_days: activeDays,
      longest_streak_days: longestStreak,
      current_streak_days: currentStreak,
      total_tokens: totalTokens,
      total_requests: totalRequests,
      total_active_seconds: totalActiveSeconds,
      peak_tokens: peakTokens,
      peak_requests: peakRequests,
      peak_active_seconds: peakActiveSeconds,
      p95_tokens: Math.round(computeRobustHeatmapP95(tokenPositives)),
      p95_requests: Math.round(computeRobustHeatmapP95(requestPositives)),
      p95_active_seconds: Math.round(computeRobustHeatmapP95(durationPositives)),
    },
  };
}

export function buildEmptyActivityHeatmap(nowMs: number): ActivityHeatmapData {
  const bounds = resolveActivityHeatmapWindow(nowMs);
  return finalizeHeatmapFromDailyMap(bounds, new Map());
}

/**
 * Read-only SQLite 52–53 week daily activity heatmap query (runs inside caller's read transaction).
 * Reuses active v3 `events` or synced v2 `event_index` without opening extra connections.
 */
export function queryActivityHeatmapFromIndex(
  conn: DatabaseSync,
  filter: EventIndexFilter,
  nowMs: number,
  excludeLiveFiles?: ReadonlySet<string> | null,
): ActivityHeatmapData {
  const bounds = resolveActivityHeatmapWindow(nowMs);
  if (bounds.endExclusiveSec <= bounds.startSec) {
    return buildEmptyActivityHeatmap(nowMs);
  }

  const src = resolveActiveEventsSource(conn);
  const activeNonSynth = src.nonSyntheticActiveCond();
  const filt = buildEventIndexFilterWhere(filter, '', conn);
  const extraClauses = [...filt.clauses];
  const extraParams: Array<string | number> = [...filt.params];
  if (excludeLiveFiles && excludeLiveFiles.size > 0) {
    const liveList = [...excludeLiveFiles];
    extraClauses.push(`(source_id<>'' OR db_file NOT IN (${liveList.map(() => '?').join(',')}))`);
    extraParams.push(...liveList);
  }
  const extraWhere = extraClauses.length > 0 ? ` AND ${extraClauses.join(' AND ')}` : '';
  const baseWhere = `${activeNonSynth} AND timestamp >= ? AND timestamp < ?${extraWhere}`;
  const baseParams = [bounds.startSec, bounds.endExclusiveSec, ...extraParams];

  const qDateCache = new Map<number, string>();
  const dailyMap = new Map<string, { tokens: number; requests: number; activeSeconds: number }>();
  const touchDay = (dayKey: string) => {
    let entry = dailyMap.get(dayKey);
    if (!entry) {
      entry = { tokens: 0, requests: 0, activeSeconds: 0 };
      dailyMap.set(dayKey, entry);
    }
    return entry;
  };

  // 1. Aggregate total_tokens & request_count per 15-minute epoch bucket (exact local date boundary)
  // Cast to REAL so SQLite sums exceeding Number.MAX_SAFE_INTEGER never throw RangeError in node:sqlite.
  const bucketRows = conn
    .prepare(
      `SELECT CAST(timestamp / 900 AS INTEGER) AS q_bucket,
              COALESCE(SUM(CAST(total_tokens AS REAL)), 0.0) AS tok,
              COUNT(*) AS req
       FROM ${src.table}
       WHERE ${baseWhere}
       GROUP BY q_bucket`,
    )
    .all(...baseParams) as Array<{ q_bucket?: unknown; tok?: unknown; req?: unknown }>;

  for (const row of bucketRows) {
    const q = Number(row.q_bucket ?? 0);
    if (!Number.isFinite(q) || q <= 0) continue;
    const dayKey = localDateKeyFromEpochSec(q * 900, qDateCache);
    const entry = touchDay(dayKey);
    entry.tokens += Math.max(0, Number(row.tok ?? 0));
    entry.requests += Math.max(0, Number(row.req ?? 0));
  }

  // 2. Deduplicated per-turn active duration for events with turn_index (mirrors InsightsAccumulator semantics)
  const turnRows = conn
    .prepare(
      `SELECT MIN(timestamp) AS ts,
              MAX(CASE WHEN turn_active_seconds > 0 AND turn_active_seconds <= ${MAX_SINGLE_TURN_SECONDS}
                       THEN turn_active_seconds ELSE 0 END) AS turn_sec,
              SUM(
                (CASE WHEN ttft_seconds > 0 THEN MIN(3600.0, ttft_seconds) ELSE 0 END) +
                (CASE WHEN streaming_duration_seconds > 0 THEN MIN(14400.0, streaming_duration_seconds) ELSE 0 END)
              ) AS fallback_sec
       FROM ${src.table}
       WHERE ${baseWhere} AND turn_index IS NOT NULL
       GROUP BY env_kind, env_id, trajectory_id, db_file, source_id, turn_index`,
    )
    .all(...baseParams) as Array<{ ts?: unknown; turn_sec?: unknown; fallback_sec?: unknown }>;

  for (const row of turnRows) {
    const ts = Number(row.ts ?? 0);
    if (!Number.isFinite(ts) || ts <= 0) continue;
    const reported = Math.max(0, Number(row.turn_sec ?? 0));
    const fallback = Math.min(MAX_SINGLE_TURN_SECONDS, Math.max(0, Number(row.fallback_sec ?? 0)));
    const sec = reported > 0 ? Math.min(MAX_SINGLE_TURN_SECONDS, reported) : fallback;
    if (sec <= 0) continue;
    const dayKey = localDateKeyFromEpochSec(ts, qDateCache);
    touchDay(dayKey).activeSeconds += sec;
  }

  // 3. Events without turn_index (legacy/CLI rows)
  const nonTurnRows = conn
    .prepare(
      `SELECT CAST(timestamp / 900 AS INTEGER) AS q_bucket,
              SUM(
                CASE WHEN turn_active_seconds > 0 AND turn_active_seconds <= ${MAX_SINGLE_TURN_SECONDS}
                     THEN turn_active_seconds
                     ELSE MIN(14400.0,
                       (CASE WHEN ttft_seconds > 0 THEN MIN(3600.0, ttft_seconds) ELSE 0 END) +
                       (CASE WHEN streaming_duration_seconds > 0 THEN MIN(14400.0, streaming_duration_seconds) ELSE 0 END)
                     )
                END
              ) AS sec
       FROM ${src.table}
       WHERE ${baseWhere} AND turn_index IS NULL
       GROUP BY q_bucket`,
    )
    .all(...baseParams) as Array<{ q_bucket?: unknown; sec?: unknown }>;

  for (const row of nonTurnRows) {
    const q = Number(row.q_bucket ?? 0);
    const sec = Math.max(0, Number(row.sec ?? 0));
    if (!Number.isFinite(q) || q <= 0 || sec <= 0) continue;
    const dayKey = localDateKeyFromEpochSec(q * 900, qDateCache);
    touchDay(dayKey).activeSeconds += sec;
  }

  return finalizeHeatmapFromDailyMap(bounds, dailyMap);
}

/**
 * Streaming fallback accumulator for legacy v2 ledgers where `event_index` is not yet synced.
 */
export interface HeatmapEventSampleLike {
  timestamp: number;
  total_tokens: number;
  account_id: string;
  account_email_lower: string;
  env_kind: 'local' | 'ssh';
  env_id: string;
  trajectory_id?: string | null;
  db_file: string;
  source_id: string;
  turn_index?: number | null;
  turn_active_seconds?: number | null;
  ttft_seconds?: number | null;
  streaming_duration_seconds?: number | null;
}

export function createFallbackHeatmapAccumulator(
  nowMs: number,
  filter: { accountId?: string; accountEmail?: string; environmentId?: string },
) {
  const bounds = resolveActivityHeatmapWindow(nowMs);
  const filterAccId = (filter.accountId ?? 'all').trim() || 'all';
  const filterAccEmail = (filter.accountEmail ?? '').trim().toLowerCase();
  const filterEnvId = (filter.environmentId ?? 'all').trim() || 'all';
  const qDateCache = new Map<number, string>();
  const dailyMap = new Map<string, { tokens: number; requests: number; activeSeconds: number }>();
  const turnStats = new Map<string, { minTs: number; reportedSec: number; fallbackSec: number }>();

  const touchDay = (dayKey: string) => {
    let entry = dailyMap.get(dayKey);
    if (!entry) {
      entry = { tokens: 0, requests: 0, activeSeconds: 0 };
      dailyMap.set(dayKey, entry);
    }
    return entry;
  };

  return {
    add(sample: InsightEventSample | HeatmapEventSampleLike): void {
      if (!(sample.timestamp >= bounds.startSec && sample.timestamp < bounds.endExclusiveSec)) return;
      if (!matchesUsageAccountFilter(sample.account_id, sample.account_email_lower, filterAccId, filterAccEmail)) {
        return;
      }
      if (!matchesHeatmapEnvironmentFilter(sample.env_kind, sample.env_id, filterEnvId)) {
        return;
      }
      const dayKey = localDateKeyFromEpochSec(sample.timestamp, qDateCache);
      const entry = touchDay(dayKey);
      entry.tokens += Math.max(0, sample.total_tokens);
      entry.requests += 1;

      const reported =
        typeof sample.turn_active_seconds === 'number' &&
        Number.isFinite(sample.turn_active_seconds) &&
        sample.turn_active_seconds > 0 &&
        sample.turn_active_seconds <= MAX_SINGLE_TURN_SECONDS
          ? sample.turn_active_seconds
          : 0;
      const ttft =
        typeof sample.ttft_seconds === 'number' && Number.isFinite(sample.ttft_seconds) && sample.ttft_seconds > 0
          ? Math.min(3600, sample.ttft_seconds)
          : 0;
      const stream =
        typeof sample.streaming_duration_seconds === 'number' &&
        Number.isFinite(sample.streaming_duration_seconds) &&
        sample.streaming_duration_seconds > 0
          ? Math.min(14400, sample.streaming_duration_seconds)
          : 0;

      if (typeof sample.turn_index === 'number' && Number.isFinite(sample.turn_index)) {
        const key = `${sample.env_kind}\0${sample.env_id}\0${sample.trajectory_id ?? ''}\0${sample.db_file}\0${sample.source_id}\0${sample.turn_index}`;
        const prev = turnStats.get(key);
        if (prev) {
          if (sample.timestamp < prev.minTs) prev.minTs = sample.timestamp;
          if (reported > prev.reportedSec) prev.reportedSec = reported;
          prev.fallbackSec += ttft + stream;
        } else {
          turnStats.set(key, {
            minTs: sample.timestamp,
            reportedSec: reported,
            fallbackSec: ttft + stream,
          });
        }
      } else {
        const sec = reported > 0 ? reported : Math.min(14400, ttft + stream);
        if (sec > 0) entry.activeSeconds += sec;
      }
    },
    finalize(): ActivityHeatmapData {
      for (const turn of turnStats.values()) {
        const sec = turn.reportedSec > 0 ? turn.reportedSec : Math.min(MAX_SINGLE_TURN_SECONDS, turn.fallbackSec);
        if (sec <= 0) continue;
        const dayKey = localDateKeyFromEpochSec(turn.minTs, qDateCache);
        touchDay(dayKey).activeSeconds += sec;
      }
      return finalizeHeatmapFromDailyMap(bounds, dailyMap);
    },
  };
}
