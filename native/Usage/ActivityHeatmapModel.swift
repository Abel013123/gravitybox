import Cocoa
import SwiftUI

// MARK: - Activity Heatmap Data Model & Store (Shared by Main Window Usage & Menu Bar Quick-View)

enum ActivityHeatmapPresentationStyle: Equatable {
    case regular
    case compactMenu
}

enum InsightsHeatmapMetric: String, CaseIterable, Identifiable {
    case tokens
    case requests
    case activeSeconds

    var id: String { rawValue }

    var label: String {
        switch self {
        case .tokens:
            return L10n.t("insights.heatmap.metric.tokens", fallback: "Tokens")
        case .requests:
            return L10n.t("insights.heatmap.metric.requests", fallback: "请求")
        case .activeSeconds:
            return L10n.t("insights.heatmap.metric.duration", fallback: "时长")
        }
    }
}

struct InsightsHeatmapDayCell: Identifiable, Equatable {
    let index: Int
    let column: Int
    let row: Int
    let dateKey: String
    let month: Int
    let dayOfMonth: Int
    let tokens: Double
    let requests: Int
    let activeSeconds: Double

    var id: String { dateKey }

    func value(for metric: InsightsHeatmapMetric) -> Double {
        switch metric {
        case .tokens: return tokens
        case .requests: return Double(requests)
        case .activeSeconds: return activeSeconds
        }
    }

    var isActive: Bool {
        requests > 0 || tokens > 0 || activeSeconds > 0
    }
}

struct InsightsHeatmapSnapshot: Equatable {
    let weeks: Int
    let startDate: String
    let endDate: String
    let cells: [InsightsHeatmapDayCell]
    let activeDays: Int
    let longestStreakDays: Int
    let currentStreakDays: Int
    let totalTokens: Double
    let totalRequests: Int
    let totalActiveSeconds: Double
    let peakTokensDate: String?
    let peakTokensValue: Double
    let peakRequestsDate: String?
    let peakRequestsValue: Int
    let peakDurationDate: String?
    let peakDurationValue: Double
    let p95Tokens: Double
    let p95Requests: Double
    let p95Duration: Double
    let hasData: Bool

    static func empty(now: Date = Date()) -> InsightsHeatmapSnapshot {
        let cal = Calendar.current
        let today = cal.startOfDay(for: now)
        let weekday = cal.component(.weekday, from: today) // 1=Sun..7=Sat
        let todayDow = max(0, min(6, weekday - 1))
        let totalSlots = 52 * 7 + todayDow + 1
        let start = cal.date(byAdding: .day, value: -(totalSlots - 1), to: today) ?? today
        return buildGrid(
            startDay: start,
            totalSlots: totalSlots,
            dayMap: [:],
            activeDays: 0,
            longestStreak: 0,
            currentStreak: 0,
            totalTokens: 0,
            totalRequests: 0,
            totalActiveSeconds: 0,
            peakTokens: nil,
            peakRequests: nil,
            peakDuration: nil,
            p95Tokens: 0,
            p95Requests: 0,
            p95Duration: 0
        )
    }

    static func parse(from raw: [String: Any]?) -> InsightsHeatmapSnapshot {
        guard let raw else { return .empty() }
        let startStr = (raw["start_date"] as? String) ?? ""
        let totalSlotsRaw = (raw["total_slots"] as? NSNumber)?.intValue ?? 0
        guard let startDay = parseLocalYmd(startStr), totalSlotsRaw >= 7, totalSlotsRaw <= 378 else {
            return .empty()
        }

        var dayMap: [String: (tokens: Double, requests: Int, activeSeconds: Double)] = [:]
        if let rawDays = raw["days"] as? [[String: Any]] {
            for item in rawDays {
                guard let key = item["date"] as? String, !key.isEmpty else { continue }
                let tok = max(0, (item["tokens"] as? NSNumber)?.doubleValue ?? 0)
                let req = max(0, (item["requests"] as? NSNumber)?.intValue ?? 0)
                let sec = max(0, (item["active_seconds"] as? NSNumber)?.doubleValue ?? 0)
                dayMap[key] = (tok, req, sec)
            }
        }

        let summary = raw["summary"] as? [String: Any] ?? [:]
        let activeDays = max(0, (summary["active_days"] as? NSNumber)?.intValue ?? dayMap.count)
        let longestStreak = max(0, (summary["longest_streak_days"] as? NSNumber)?.intValue ?? 0)
        let currentStreak = max(0, (summary["current_streak_days"] as? NSNumber)?.intValue ?? 0)
        let totalTokens = max(0, (summary["total_tokens"] as? NSNumber)?.doubleValue ?? 0)
        let totalRequests = max(0, (summary["total_requests"] as? NSNumber)?.intValue ?? 0)
        let totalActiveSeconds = max(0, (summary["total_active_seconds"] as? NSNumber)?.doubleValue ?? 0)

        let parsePeak: (String) -> (String, Double)? = { key in
            guard let p = summary[key] as? [String: Any],
                  let d = p["date"] as? String, !d.isEmpty,
                  let v = (p["value"] as? NSNumber)?.doubleValue, v > 0 else { return nil }
            return (d, v)
        }

        let peakTok = parsePeak("peak_tokens")
        let peakReq = parsePeak("peak_requests")
        let peakDur = parsePeak("peak_active_seconds")
        let p95Tok = max(0, (summary["p95_tokens"] as? NSNumber)?.doubleValue ?? 0)
        let p95Req = max(0, (summary["p95_requests"] as? NSNumber)?.doubleValue ?? 0)
        let p95Dur = max(0, (summary["p95_active_seconds"] as? NSNumber)?.doubleValue ?? 0)

        return buildGrid(
            startDay: startDay,
            totalSlots: totalSlotsRaw,
            dayMap: dayMap,
            activeDays: activeDays,
            longestStreak: longestStreak,
            currentStreak: currentStreak,
            totalTokens: totalTokens,
            totalRequests: totalRequests,
            totalActiveSeconds: totalActiveSeconds,
            peakTokens: peakTok,
            peakRequests: peakReq.map { ($0.0, Int($0.1.rounded())) },
            peakDuration: peakDur,
            p95Tokens: p95Tok,
            p95Requests: p95Req,
            p95Duration: p95Dur
        )
    }

    static func computeRobustP95(_ values: [Double]) -> Double {
        let clean = values.filter { $0.isFinite && $0 > 0 }.sorted()
        guard !clean.isEmpty else { return 0 }
        if clean.count < 4 { return clean.last ?? 0 }
        let pos = Double(clean.count - 1) * 0.95
        let lo = Int(floor(pos))
        let hi = min(clean.count - 1, Int(ceil(pos)))
        let weight = pos - Double(lo)
        return clean[lo] + (clean[hi] - clean[lo]) * weight
    }

    /// Slices the trailing `maxWeeks` Sunday-aligned columns (used by the compact menu bar popover)
    /// and recomputes summary stats & P95 thresholds over the displayed window so cells and counters stay consistent.
    func trailingWeeks(_ maxWeeks: Int) -> InsightsHeatmapSnapshot {
        guard maxWeeks > 0, weeks > maxWeeks else { return self }
        let startCol = weeks - maxWeeks
        let filtered = cells.filter { $0.column >= startCol }
        guard !filtered.isEmpty else { return self }

        var sliced: [InsightsHeatmapDayCell] = []
        sliced.reserveCapacity(filtered.count)
        var activeDays = 0
        var longestStreak = 0
        var runningStreak = 0
        var totalTokens = 0.0
        var totalRequests = 0
        var totalActiveSeconds = 0.0
        var peakTok: (String, Double)? = nil
        var peakReq: (String, Int)? = nil
        var peakDur: (String, Double)? = nil
        var tokPos: [Double] = []
        var reqPos: [Double] = []
        var durPos: [Double] = []

        for (idx, cell) in filtered.enumerated() {
            let reindexed = InsightsHeatmapDayCell(
                index: idx,
                column: cell.column - startCol,
                row: cell.row,
                dateKey: cell.dateKey,
                month: cell.month,
                dayOfMonth: cell.dayOfMonth,
                tokens: cell.tokens,
                requests: cell.requests,
                activeSeconds: cell.activeSeconds
            )
            sliced.append(reindexed)
            if reindexed.isActive {
                activeDays += 1
                runningStreak += 1
                if runningStreak > longestStreak { longestStreak = runningStreak }
                totalTokens += reindexed.tokens
                totalRequests += reindexed.requests
                totalActiveSeconds += reindexed.activeSeconds
                if reindexed.tokens > 0 {
                    tokPos.append(reindexed.tokens)
                    if peakTok == nil || reindexed.tokens > peakTok!.1 { peakTok = (reindexed.dateKey, reindexed.tokens) }
                }
                if reindexed.requests > 0 {
                    reqPos.append(Double(reindexed.requests))
                    if peakReq == nil || reindexed.requests > peakReq!.1 { peakReq = (reindexed.dateKey, reindexed.requests) }
                }
                if reindexed.activeSeconds > 0 {
                    durPos.append(reindexed.activeSeconds)
                    if peakDur == nil || reindexed.activeSeconds > peakDur!.1 { peakDur = (reindexed.dateKey, reindexed.activeSeconds) }
                }
            } else {
                runningStreak = 0
            }
        }

        var currentStreak = 0
        var tail = sliced.count - 1
        if tail >= 0 && !sliced[tail].isActive && tail - 1 >= 0 && sliced[tail - 1].isActive {
            tail -= 1
        }
        while tail >= 0 && sliced[tail].isActive {
            currentStreak += 1
            tail -= 1
        }

        return InsightsHeatmapSnapshot(
            weeks: maxWeeks,
            startDate: sliced.first?.dateKey ?? startDate,
            endDate: sliced.last?.dateKey ?? endDate,
            cells: sliced,
            activeDays: activeDays,
            longestStreakDays: longestStreak,
            currentStreakDays: currentStreak,
            totalTokens: totalTokens,
            totalRequests: totalRequests,
            totalActiveSeconds: totalActiveSeconds,
            peakTokensDate: peakTok?.0,
            peakTokensValue: peakTok?.1 ?? 0,
            peakRequestsDate: peakReq?.0,
            peakRequestsValue: peakReq?.1 ?? 0,
            peakDurationDate: peakDur?.0,
            peakDurationValue: peakDur?.1 ?? 0,
            p95Tokens: Self.computeRobustP95(tokPos),
            p95Requests: Self.computeRobustP95(reqPos),
            p95Duration: Self.computeRobustP95(durPos),
            hasData: activeDays > 0
        )
    }

    private static func parseLocalYmd(_ ymd: String) -> Date? {
        let parts = ymd.split(separator: "-")
        guard parts.count == 3,
              let y = Int(parts[0]),
              let m = Int(parts[1]),
              let d = Int(parts[2]) else { return nil }
        var comps = DateComponents()
        comps.calendar = Calendar.current
        comps.timeZone = TimeZone.current
        comps.year = y
        comps.month = m
        comps.day = d
        comps.hour = 0
        comps.minute = 0
        comps.second = 0
        return comps.date
    }

    private static func buildGrid(
        startDay: Date,
        totalSlots: Int,
        dayMap: [String: (tokens: Double, requests: Int, activeSeconds: Double)],
        activeDays: Int,
        longestStreak: Int,
        currentStreak: Int,
        totalTokens: Double,
        totalRequests: Int,
        totalActiveSeconds: Double,
        peakTokens: (String, Double)?,
        peakRequests: (String, Int)?,
        peakDuration: (String, Double)?,
        p95Tokens: Double,
        p95Requests: Double,
        p95Duration: Double
    ) -> InsightsHeatmapSnapshot {
        let cal = Calendar.current
        var cells: [InsightsHeatmapDayCell] = []
        cells.reserveCapacity(totalSlots)
        var firstKey = ""
        var lastKey = ""
        for idx in 0..<totalSlots {
            let date = cal.date(byAdding: .day, value: idx, to: startDay) ?? startDay
            let comps = cal.dateComponents([.year, .month, .day], from: date)
            let y = comps.year ?? 2026
            let m = comps.month ?? 1
            let d = comps.day ?? 1
            let key = String(format: "%04d-%02d-%02d", y, m, d)
            if idx == 0 { firstKey = key }
            lastKey = key
            let entry = dayMap[key]
            cells.append(
                InsightsHeatmapDayCell(
                    index: idx,
                    column: idx / 7,
                    row: idx % 7,
                    dateKey: key,
                    month: m,
                    dayOfMonth: d,
                    tokens: entry?.tokens ?? 0,
                    requests: entry?.requests ?? 0,
                    activeSeconds: entry?.activeSeconds ?? 0
                )
            )
        }
        let weeks = max(1, (totalSlots + 6) / 7)
        return InsightsHeatmapSnapshot(
            weeks: weeks,
            startDate: firstKey,
            endDate: lastKey,
            cells: cells,
            activeDays: activeDays,
            longestStreakDays: longestStreak,
            currentStreakDays: currentStreak,
            totalTokens: totalTokens,
            totalRequests: totalRequests,
            totalActiveSeconds: totalActiveSeconds,
            peakTokensDate: peakTokens?.0,
            peakTokensValue: peakTokens?.1 ?? 0,
            peakRequestsDate: peakRequests?.0,
            peakRequestsValue: peakRequests?.1 ?? 0,
            peakDurationDate: peakDuration?.0,
            peakDurationValue: peakDuration?.1 ?? 0,
            p95Tokens: p95Tokens,
            p95Requests: p95Requests,
            p95Duration: p95Duration,
            hasData: activeDays > 0
        )
    }

    func robustCap(for metric: InsightsHeatmapMetric) -> Double {
        switch metric {
        case .tokens:
            return p95Tokens > 0 ? p95Tokens : peakTokensValue
        case .requests:
            return p95Requests > 0 ? p95Requests : Double(peakRequestsValue)
        case .activeSeconds:
            return p95Duration > 0 ? p95Duration : peakDurationValue
        }
    }

    func intensityLevel(for cell: InsightsHeatmapDayCell, metric: InsightsHeatmapMetric) -> Int {
        let val = cell.value(for: metric)
        guard val > 0 else { return 0 }
        let cap = robustCap(for: metric)
        guard cap > 0 else { return 1 }
        // Perceptual sqrt curve anchored at P95 so single extreme outlier days never flatten normal activity.
        let normalized = sqrt(min(val, cap) / cap)
        if normalized <= 0.28 { return 1 }
        if normalized <= 0.54 { return 2 }
        if normalized <= 0.78 { return 3 }
        return 4
    }

    func peakText(for metric: InsightsHeatmapMetric) -> String {
        switch metric {
        case .tokens:
            guard peakTokensValue > 0 else { return "—" }
            return Self.formatTokens(peakTokensValue)
        case .requests:
            guard peakRequestsValue > 0 else { return "—" }
            return L10n.t("insights.heatmap.requests_value", ["count": "\(peakRequestsValue)"], fallback: "\(peakRequestsValue) 次")
        case .activeSeconds:
            guard peakDurationValue > 0 else { return "—" }
            return Self.formatDuration(peakDurationValue)
        }
    }

    func peakDate(for metric: InsightsHeatmapMetric) -> String? {
        switch metric {
        case .tokens: return peakTokensDate
        case .requests: return peakRequestsDate
        case .activeSeconds: return peakDurationDate
        }
    }

    static func formatMetricValue(_ cell: InsightsHeatmapDayCell, metric: InsightsHeatmapMetric) -> String {
        let val = cell.value(for: metric)
        guard val > 0 else {
            return L10n.t("insights.heatmap.no_activity_day", fallback: "无活跃记录")
        }
        switch metric {
        case .tokens:
            return "\(formatTokens(val)) tokens"
        case .requests:
            return L10n.t("insights.heatmap.requests_value", ["count": "\(cell.requests)"], fallback: "\(cell.requests) 次")
        case .activeSeconds:
            return formatDuration(cell.activeSeconds)
        }
    }

    static func formatTokens(_ value: Double) -> String {
        if value >= 1_000_000_000 { return String(format: "%.2fB", value / 1_000_000_000) }
        if value >= 1_000_000 { return String(format: "%.1fM", value / 1_000_000) }
        if value >= 1_000 { return String(format: "%.1fK", value / 1_000) }
        return "\(Int(value.rounded()))"
    }

    static func formatDuration(_ seconds: Double) -> String {
        let total = max(0, Int(seconds.rounded()))
        if total < 60 { return "\(total)s" }
        let hours = total / 3600
        let mins = (total % 3600) / 60
        if hours > 0 {
            return mins > 0 ? "\(hours)h \(mins)m" : "\(hours)h"
        }
        return "\(mins)m"
    }
}

final class InsightsHeatmapStore: ObservableObject {
    let style: ActivityHeatmapPresentationStyle
    @Published var snapshot: InsightsHeatmapSnapshot = .empty()
    @Published var selectedMetric: InsightsHeatmapMetric = .tokens
    @Published var isSkeleton: Bool = false
    @Published var hoveredCellIndex: Int? = nil
    @Published var pinnedCellIndex: Int? = nil
    @Published var localeRevision: Int = 0

    init(style: ActivityHeatmapPresentationStyle = .regular) {
        self.style = style
    }

    var displayedSnapshot: InsightsHeatmapSnapshot {
        style == .compactMenu ? snapshot.trailingWeeks(32) : snapshot
    }
}
