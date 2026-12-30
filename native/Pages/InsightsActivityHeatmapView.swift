import Cocoa
import SwiftUI

// MARK: - Native SwiftUI Activity Heatmap (Usage Page 52-53w & Menu Bar Quick-View 32w)

private struct HeatmapRGBA {
    let r: Double
    let g: Double
    let b: Double
    let a: Double

    var color: Color {
        Color(red: r, green: g, blue: b, opacity: a)
    }

    static func cell(level: Int, isDark: Bool) -> HeatmapRGBA {
        switch level {
        case 0:
            return isDark
                ? HeatmapRGBA(r: 1.0, g: 1.0, b: 1.0, a: 0.065)
                : HeatmapRGBA(r: 0.0, g: 0.0, b: 0.0, a: 0.055)
        case 1:
            return isDark
                ? HeatmapRGBA(r: 0.08, g: 0.34, b: 0.25, a: 1.0)
                : HeatmapRGBA(r: 0.77, g: 0.93, b: 0.85, a: 1.0)
        case 2:
            return isDark
                ? HeatmapRGBA(r: 0.09, g: 0.50, b: 0.34, a: 1.0)
                : HeatmapRGBA(r: 0.45, g: 0.81, b: 0.64, a: 1.0)
        case 3:
            return isDark
                ? HeatmapRGBA(r: 0.14, g: 0.67, b: 0.44, a: 1.0)
                : HeatmapRGBA(r: 0.16, g: 0.65, b: 0.44, a: 1.0)
        default:
            return isDark
                ? HeatmapRGBA(r: 0.27, g: 0.85, b: 0.56, a: 1.0)
                : HeatmapRGBA(r: 0.07, g: 0.48, b: 0.31, a: 1.0)
        }
    }

    static func blendPremultiplied(_ from: HeatmapRGBA, _ to: HeatmapRGBA, t rawT: Double) -> Color {
        let t = min(1.0, max(0.0, rawT))
        if t <= 0.0001 { return from.color }
        if t >= 0.9999 { return to.color }
        let inv = 1.0 - t
        let outA = from.a * inv + to.a * t
        guard outA > 0.0001 else { return .clear }
        let r = (from.r * from.a * inv + to.r * to.a * t) / outA
        let g = (from.g * from.a * inv + to.g * to.a * t) / outA
        let b = (from.b * from.a * inv + to.b * to.a * t) / outA
        return Color(red: r, green: g, blue: b, opacity: outA)
    }
}

private struct HeatmapMetricSegmentedControl: NSViewRepresentable {
    let labels: [String]
    let selectedIndex: Int
    let isCompact: Bool
    let isDark: Bool
    let accessibilityIdentifier: String
    let onSelect: (Int) -> Void

    final class Coordinator: NSObject {
        var onSelect: (Int) -> Void
        var lastIsDark: Bool

        init(onSelect: @escaping (Int) -> Void, isDark: Bool) {
            self.onSelect = onSelect
            self.lastIsDark = isDark
        }

        @objc func segmentChanged(_ sender: DesignSegmentedControl) {
            onSelect(sender.selectedSegment)
        }
    }

    func makeCoordinator() -> Coordinator {
        Coordinator(onSelect: onSelect, isDark: isDark)
    }

    func makeNSView(context: Context) -> DesignSegmentedControl {
        let control = DesignSegmentedControl(
            labels: labels,
            trackingMode: .selectOne,
            target: context.coordinator,
            action: #selector(Coordinator.segmentChanged(_:)),
            compact: true,
            equalWidthSegments: false,
            segmentHorizontalPadding: isCompact ? 14 : 16,
            minSegmentWidth: isCompact ? 36 : 54
        )
        control.identifier = NSUserInterfaceItemIdentifier(accessibilityIdentifier)
        control.setContentHuggingPriority(.required, for: .horizontal)
        control.setContentCompressionResistancePriority(.required, for: .horizontal)
        control.updateSegments(labels: labels, selectedIndex: selectedIndex, animated: false)
        return control
    }

    func updateNSView(_ nsView: DesignSegmentedControl, context: Context) {
        context.coordinator.onSelect = onSelect
        if nsView.labels != labels {
            nsView.updateSegments(labels: labels, selectedIndex: selectedIndex, animated: false)
        } else if nsView.selectedSegment != selectedIndex {
            nsView.selectedSegment = selectedIndex
        }
        if context.coordinator.lastIsDark != isDark {
            context.coordinator.lastIsDark = isDark
            nsView.needsDisplay = true
        }
    }

    func sizeThatFits(_ proposal: ProposedViewSize, nsView: DesignSegmentedControl, context: Context) -> CGSize? {
        nsView.intrinsicContentSize
    }
}

private struct HeatmapGridGeometry {
    let originX: CGFloat
    let originY: CGFloat
    let cellSize: CGFloat
    let gap: CGFloat
    let pitch: CGFloat

    static func compute(for totalSize: CGSize, weeks: Int, isCompact: Bool, weekdayColumnWidth: CGFloat, monthHeaderHeight: CGFloat) -> HeatmapGridGeometry {
        let cols = max(1, weeks)
        let availW = max(120, totalSize.width - weekdayColumnWidth)
        let gap: CGFloat = isCompact ? 2.0 : (availW < 560 ? 2.0 : 2.5)
        let maxCell: CGFloat = isCompact ? 8.0 : 11.0
        let rawCell = floor((availW - CGFloat(cols - 1) * gap) / CGFloat(cols))
        let cellSize = max(5.5, min(maxCell, rawCell))
        let pitch = cellSize + gap
        let usedW = CGFloat(cols) * cellSize + CGFloat(cols - 1) * gap
        let originX = weekdayColumnWidth + max(0, (availW - usedW) / 2.0)
        return HeatmapGridGeometry(originX: originX, originY: monthHeaderHeight, cellSize: cellSize, gap: gap, pitch: pitch)
    }
}

private struct HeatmapCellsCanvasView: View, Animatable {
    let snap: InsightsHeatmapSnapshot
    let slotAMetric: InsightsHeatmapMetric
    let slotBMetric: InsightsHeatmapMetric
    var blendToB: Double
    let isCompact: Bool
    let isSkeleton: Bool
    let isDark: Bool
    let hoveredCellIndex: Int?
    let pinnedCellIndex: Int?
    let weekdayColumnWidth: CGFloat
    let monthHeaderHeight: CGFloat

    var animatableData: Double {
        get { blendToB }
        set { blendToB = newValue }
    }

    var body: some View {
        Canvas { context, canvasSize in
            let g = HeatmapGridGeometry.compute(
                for: canvasSize,
                weeks: snap.weeks,
                isCompact: isCompact,
                weekdayColumnWidth: weekdayColumnWidth,
                monthHeaderHeight: monthHeaderHeight
            )
            let corner = max(1.5, min(2.6, g.cellSize * 0.24))
            let highlightColor = Color(nsColor: Design.blue)
            let baseStrokeAlpha: Double = isDark ? 0.08 : 0.06
            let t = min(1.0, max(0.0, blendToB))
            let sameMetric = (slotAMetric == slotBMetric) || t <= 0.0001 || t >= 0.9999

            for cell in snap.cells {
                let x = g.originX + CGFloat(cell.column) * g.pitch
                let y = g.originY + CGFloat(cell.row) * g.pitch
                let rect = CGRect(x: x, y: y, width: g.cellSize, height: g.cellSize)
                let path = Path(roundedRect: rect, cornerRadius: corner)

                let levelA = isSkeleton ? 0 : snap.intensityLevel(for: cell, metric: slotAMetric)
                let levelB = isSkeleton ? 0 : snap.intensityLevel(for: cell, metric: slotBMetric)

                let fillColor: Color
                let emptyStrokeWeight: Double
                if sameMetric {
                    let activeLevel = t >= 0.5 ? levelB : levelA
                    fillColor = HeatmapRGBA.cell(level: activeLevel, isDark: isDark).color
                    emptyStrokeWeight = activeLevel == 0 ? 1.0 : 0.0
                } else if levelA == levelB {
                    fillColor = HeatmapRGBA.cell(level: levelA, isDark: isDark).color
                    emptyStrokeWeight = levelA == 0 ? 1.0 : 0.0
                } else {
                    fillColor = HeatmapRGBA.blendPremultiplied(
                        HeatmapRGBA.cell(level: levelA, isDark: isDark),
                        HeatmapRGBA.cell(level: levelB, isDark: isDark),
                        t: t
                    )
                    emptyStrokeWeight = (levelA == 0 ? (1.0 - t) : 0.0) + (levelB == 0 ? t : 0.0)
                }

                context.fill(path, with: .color(fillColor))
                if emptyStrokeWeight > 0.01 {
                    let strokeColor = isDark
                        ? Color.white.opacity(baseStrokeAlpha * emptyStrokeWeight)
                        : Color.black.opacity(baseStrokeAlpha * emptyStrokeWeight)
                    context.stroke(path, with: .color(strokeColor), lineWidth: 0.5)
                }
                let isFocused = hoveredCellIndex == cell.index || pinnedCellIndex == cell.index
                if isFocused {
                    let ring = Path(roundedRect: rect.insetBy(dx: -1.0, dy: -1.0), cornerRadius: corner + 0.8)
                    context.stroke(ring, with: .color(highlightColor), lineWidth: 1.5)
                }
            }
        }
    }
}

private struct ActivityHeatmapSwiftUIView: View {
    @ObservedObject var store: InsightsHeatmapStore
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var slotAMetric: InsightsHeatmapMetric = .tokens
    @State private var slotBMetric: InsightsHeatmapMetric = .tokens
    @State private var showingSlotB = false
    @State private var blendToB: Double = 0.0

    private var isCompact: Bool { store.style == .compactMenu }
    private var isDark: Bool { colorScheme == .dark }
    private var weekdayColumnWidth: CGFloat { isCompact ? 16 : 24 }
    private var monthHeaderHeight: CGFloat { isCompact ? 12 : 15 }
    private var displayed: InsightsHeatmapSnapshot { store.displayedSnapshot }

    private var shouldAnimateTransitions: Bool {
        #if NATIVE_UI_TEST
        return false
        #else
        return !reduceMotion
        #endif
    }

    private var activeCell: InsightsHeatmapDayCell? {
        let snap = displayed
        if let hovered = store.hoveredCellIndex, snap.cells.indices.contains(hovered) {
            return snap.cells[hovered]
        }
        if let pinned = store.pinnedCellIndex, snap.cells.indices.contains(pinned) {
            return snap.cells[pinned]
        }
        return nil
    }

    private func cellColor(level: Int) -> Color {
        HeatmapRGBA.cell(level: level, isDark: isDark).color
    }

    private func emptyCellStroke() -> Color {
        isDark ? Color.white.opacity(0.08) : Color.black.opacity(0.06)
    }

    private func monthLabel(_ month: Int) -> String {
        if L10n.shared.isEnglish {
            let names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            return names[max(0, min(11, month - 1))]
        }
        return "\(month)月"
    }

    private func weekdayLabel(row: Int) -> String {
        if L10n.shared.isEnglish {
            switch row {
            case 1: return isCompact ? "M" : "Mon"
            case 3: return isCompact ? "W" : "Wed"
            case 5: return isCompact ? "F" : "Fri"
            default: return ""
            }
        }
        switch row {
        case 1: return "一"
        case 3: return "三"
        case 5: return "五"
        default: return ""
        }
    }

    private func hitTestCell(at location: CGPoint, in size: CGSize, snap: InsightsHeatmapSnapshot) -> Int? {
        let g = HeatmapGridGeometry.compute(
            for: size,
            weeks: snap.weeks,
            isCompact: isCompact,
            weekdayColumnWidth: weekdayColumnWidth,
            monthHeaderHeight: monthHeaderHeight
        )
        let dx = location.x - g.originX
        let dy = location.y - g.originY
        guard dx >= 0, dy >= 0 else { return nil }
        let col = Int(dx / g.pitch)
        let row = Int(dy / g.pitch)
        guard col >= 0, col < snap.weeks, row >= 0, row < 7 else { return nil }
        let idx = col * 7 + row
        guard snap.cells.indices.contains(idx) else { return nil }
        return idx
    }

    private func transitionMetric(to newMetric: InsightsHeatmapMetric) {
        guard shouldAnimateTransitions else {
            slotAMetric = newMetric
            slotBMetric = newMetric
            showingSlotB = false
            blendToB = 0.0
            return
        }
        if showingSlotB {
            guard slotBMetric != newMetric else { return }
            slotAMetric = newMetric
            showingSlotB = false
            withAnimation(.easeInOut(duration: 0.18)) {
                blendToB = 0.0
            }
        } else {
            guard slotAMetric != newMetric else { return }
            slotBMetric = newMetric
            showingSlotB = true
            withAnimation(.easeInOut(duration: 0.18)) {
                blendToB = 1.0
            }
        }
    }

    var body: some View {
        let _ = store.localeRevision
        let snap = displayed
        VStack(alignment: .leading, spacing: isCompact ? 3 : 6) {
            headerBar
            heatmapGrid(snap: snap)
            footerBar(snap: snap)
        }
        .padding(.horizontal, isCompact ? 10 : 16)
        .padding(.vertical, isCompact ? 5 : 10)
        .frame(minWidth: 0, maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .opacity(store.isSkeleton ? 0.55 : 1.0)
        .onAppear {
            slotAMetric = store.selectedMetric
            slotBMetric = store.selectedMetric
            showingSlotB = false
            blendToB = 0.0
        }
        .onChange(of: store.selectedMetric) { _, newMetric in
            transitionMetric(to: newMetric)
        }
    }

    private var headerBar: some View {
        HStack(alignment: .center, spacing: isCompact ? 6 : 8) {
            if isCompact {
                HStack(spacing: 4) {
                    Image(systemName: "square.grid.3x3.fill")
                        .font(.system(size: 10.5, weight: .semibold))
                        .foregroundStyle(Color(nsColor: Design.GlassIconTone.emerald.color))
                    Text(L10n.t("insights.heatmap.title", fallback: "活跃热力图"))
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(Color(nsColor: .labelColor))
                        .lineLimit(1)
                    Text(L10n.t("insights.heatmap.subtitle_compact", fallback: "近 32 周"))
                        .font(.system(size: 9.5))
                        .foregroundStyle(Color(nsColor: Design.secondary))
                        .lineLimit(1)
                        .layoutPriority(-1)
                }
            } else {
                HStack(spacing: 7) {
                    Image(systemName: "square.grid.3x3.fill")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(Color(nsColor: Design.GlassIconTone.emerald.color))
                    VStack(alignment: .leading, spacing: 1) {
                        Text(L10n.t("insights.heatmap.title", fallback: "活跃热力图"))
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Color(nsColor: .labelColor))
                            .lineLimit(1)
                        Text(L10n.t("insights.heatmap.subtitle", fallback: "最近 53 周 · 本地时区（桌面端 + CLI）"))
                            .font(.system(size: 10.5))
                            .foregroundStyle(Color(nsColor: Design.secondary))
                            .lineLimit(1)
                    }
                }
            }
            Spacer(minLength: 6)
            metricPicker
        }
        .frame(height: isCompact ? 24 : 30)
    }

    private var metricPicker: some View {
        let allMetrics = InsightsHeatmapMetric.allCases
        let selectedIdx = allMetrics.firstIndex(of: store.selectedMetric) ?? 0
        return HeatmapMetricSegmentedControl(
            labels: allMetrics.map(\.label),
            selectedIndex: selectedIdx,
            isCompact: isCompact,
            isDark: isDark,
            accessibilityIdentifier: isCompact ? "menu-heatmap-metric-picker" : "usage-heatmap-metric-picker",
            onSelect: { idx in
                guard allMetrics.indices.contains(idx) else { return }
                let metric = allMetrics[idx]
                if store.selectedMetric != metric {
                    store.selectedMetric = metric
                }
            }
        )
        .fixedSize()
    }

    private func heatmapGrid(snap: InsightsHeatmapSnapshot) -> some View {
        GeometryReader { proxy in
            let size = proxy.size
            ZStack {
                Canvas { context, canvasSize in
                    let g = HeatmapGridGeometry.compute(
                        for: canvasSize,
                        weeks: snap.weeks,
                        isCompact: isCompact,
                        weekdayColumnWidth: weekdayColumnWidth,
                        monthHeaderHeight: monthHeaderHeight
                    )
                    let secondaryText = Color(nsColor: Design.secondary)
                    let axisFontSize: CGFloat = isCompact ? 8.5 : 9.5

                    // Month headers along top edge (skip overlapping adjacent labels)
                    var lastMonth = -1
                    var lastLabelRightX: CGFloat = -100
                    for col in 0..<snap.weeks {
                        let firstIdx = col * 7
                        guard snap.cells.indices.contains(firstIdx) else { continue }
                        let cell = snap.cells[firstIdx]
                        if cell.month != lastMonth {
                            lastMonth = cell.month
                            let x = g.originX + CGFloat(col) * g.pitch
                            if x >= lastLabelRightX + 6 {
                                let label = Text(monthLabel(cell.month))
                                    .font(.system(size: axisFontSize, weight: .medium))
                                    .foregroundColor(secondaryText)
                                context.draw(label, at: CGPoint(x: x, y: 0.5), anchor: .topLeading)
                                lastLabelRightX = x + (isCompact ? 20 : 22)
                            }
                        }
                    }

                    // Weekday labels on left edge
                    for row in [1, 3, 5] {
                        let y = g.originY + CGFloat(row) * g.pitch + g.cellSize * 0.5
                        let label = Text(weekdayLabel(row: row))
                            .font(.system(size: axisFontSize, weight: .medium))
                            .foregroundColor(secondaryText)
                        context.draw(label, at: CGPoint(x: g.originX - (isCompact ? 4 : 5), y: y), anchor: .trailing)
                    }
                }
                .allowsHitTesting(false)

                HeatmapCellsCanvasView(
                    snap: snap,
                    slotAMetric: slotAMetric,
                    slotBMetric: slotBMetric,
                    blendToB: blendToB,
                    isCompact: isCompact,
                    isSkeleton: store.isSkeleton,
                    isDark: isDark,
                    hoveredCellIndex: store.hoveredCellIndex,
                    pinnedCellIndex: store.pinnedCellIndex,
                    weekdayColumnWidth: weekdayColumnWidth,
                    monthHeaderHeight: monthHeaderHeight
                )
            }
            .contentShape(Rectangle())
            .onContinuousHover { phase in
                switch phase {
                case .active(let location):
                    store.hoveredCellIndex = hitTestCell(at: location, in: size, snap: snap)
                case .ended:
                    store.hoveredCellIndex = nil
                }
            }
            .simultaneousGesture(
                SpatialTapGesture()
                    .onEnded { value in
                        if let idx = hitTestCell(at: value.location, in: size, snap: snap) {
                            store.pinnedCellIndex = (store.pinnedCellIndex == idx) ? nil : idx
                        } else {
                            store.pinnedCellIndex = nil
                        }
                    }
            )
        }
        .frame(height: isCompact ? 84 : 112)
        .accessibilityIdentifier(isCompact ? "menu-heatmap-canvas" : "usage-heatmap-canvas")
    }

    private func footerBar(snap: InsightsHeatmapSnapshot) -> some View {
        HStack(alignment: .center, spacing: isCompact ? 6 : 10) {
            ZStack(alignment: .leading) {
                if let cell = activeCell {
                    HStack(spacing: 5) {
                        Circle()
                            .fill(cellColor(level: snap.intensityLevel(for: cell, metric: store.selectedMetric)))
                            .frame(width: 6.5, height: 6.5)
                        Text(cell.dateKey)
                            .font(.system(size: isCompact ? 10 : 11, weight: .semibold).monospacedDigit())
                            .foregroundStyle(Color(nsColor: .labelColor))
                        Text("·")
                            .font(.system(size: isCompact ? 10 : 11))
                            .foregroundStyle(Color(nsColor: Design.secondary))
                        Text(InsightsHeatmapSnapshot.formatMetricValue(cell, metric: store.selectedMetric))
                            .font(.system(size: isCompact ? 10 : 11, weight: .medium).monospacedDigit())
                            .foregroundStyle(Color(nsColor: Design.secondary))
                            .lineLimit(1)
                            .contentTransition(.numericText())
                            .animation(shouldAnimateTransitions ? .easeInOut(duration: 0.16) : nil, value: store.selectedMetric)
                    }
                    .lineLimit(1)
                    .padding(.horizontal, isCompact ? 6 : 8)
                    .padding(.vertical, isCompact ? 1.5 : 2.5)
                    .background(
                        Capsule(style: .continuous)
                            .fill(colorScheme == .dark ? Color.white.opacity(0.08) : Color.black.opacity(0.045))
                    )
                } else if !snap.hasData && !store.isSkeleton {
                    Text(isCompact
                        ? L10n.t("insights.heatmap.empty_compact", fallback: "暂无活跃记录")
                        : L10n.t("insights.heatmap.empty", fallback: "暂无活跃记录，开始使用 Antigravity 或 CLI 后自动生成"))
                        .font(.system(size: isCompact ? 10 : 11))
                        .foregroundStyle(Color(nsColor: Design.secondary))
                        .lineLimit(1)
                } else if isCompact {
                    HStack(spacing: 10) {
                        summaryStat(
                            label: L10n.t("insights.heatmap.stat.active_days", fallback: "活跃天数"),
                            value: "\(snap.activeDays)"
                        )
                        summaryStat(
                            label: L10n.t("insights.heatmap.stat.longest_streak", fallback: "最长连续"),
                            value: L10n.t("insights.heatmap.days_unit", ["count": "\(snap.longestStreakDays)"], fallback: "\(snap.longestStreakDays) 天")
                        )
                    }
                } else {
                    HStack(spacing: 14) {
                        summaryStat(
                            label: L10n.t("insights.heatmap.stat.active_days", fallback: "活跃天数"),
                            value: "\(snap.activeDays)"
                        )
                        summaryStat(
                            label: L10n.t("insights.heatmap.stat.longest_streak", fallback: "最长连续"),
                            value: L10n.t("insights.heatmap.days_unit", ["count": "\(snap.longestStreakDays)"], fallback: "\(snap.longestStreakDays) 天")
                        )
                        summaryStat(
                            label: L10n.t("insights.heatmap.stat.peak_day", fallback: "最高单日"),
                            value: snap.peakText(for: store.selectedMetric),
                            subValue: snap.peakDate(for: store.selectedMetric),
                            animateMetricChange: true
                        )
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            legendRamp
        }
        .frame(height: isCompact ? 18 : 22, alignment: .center)
    }

    private func summaryStat(label: String, value: String, subValue: String? = nil, animateMetricChange: Bool = false) -> some View {
        HStack(spacing: 3.5) {
            Text(label)
                .font(.system(size: isCompact ? 9.5 : 10.5))
                .foregroundStyle(Color(nsColor: Design.secondary))
            Text(value)
                .font(.system(size: isCompact ? 10 : 11, weight: .semibold).monospacedDigit())
                .foregroundStyle(Color(nsColor: .labelColor))
                .contentTransition(animateMetricChange ? .numericText() : .identity)
            if let subValue, !subValue.isEmpty {
                Text("(\(subValue.suffix(5)))")
                    .font(.system(size: 10).monospacedDigit())
                    .foregroundStyle(Color(nsColor: Design.secondary))
                    .contentTransition(animateMetricChange ? .numericText() : .identity)
            }
        }
        .animation(animateMetricChange && shouldAnimateTransitions ? .easeInOut(duration: 0.16) : nil, value: store.selectedMetric)
        .lineLimit(1)
    }

    private var legendRamp: some View {
        let swatchSize: CGFloat = isCompact ? 7.5 : 9
        return HStack(spacing: isCompact ? 2.5 : 3) {
            Text(L10n.t("insights.heatmap.legend.less", fallback: "少"))
                .font(.system(size: isCompact ? 8.5 : 9.5))
                .foregroundStyle(Color(nsColor: Design.secondary))
            ForEach(0..<5, id: \.self) { level in
                RoundedRectangle(cornerRadius: isCompact ? 1.5 : 2, style: .continuous)
                    .fill(cellColor(level: level))
                    .overlay(
                        RoundedRectangle(cornerRadius: isCompact ? 1.5 : 2, style: .continuous)
                            .stroke(level == 0 ? emptyCellStroke() : Color.clear, lineWidth: 0.5)
                    )
                    .frame(width: swatchSize, height: swatchSize)
            }
            Text(L10n.t("insights.heatmap.legend.more", fallback: "多"))
                .font(.system(size: isCompact ? 8.5 : 9.5))
                .foregroundStyle(Color(nsColor: Design.secondary))
        }
        .fixedSize()
    }
}

// MARK: - AppKit Card Host (Matches DesignCardBox / MenuPanel Card Surfaces)

final class InsightsActivityHeatmapCardView: DesignCardBox {
    let style: ActivityHeatmapPresentationStyle
    let store: InsightsHeatmapStore
    private let hostingView: NSHostingView<ActivityHeatmapSwiftUIView>

    init(style: ActivityHeatmapPresentationStyle = .regular, frame frameRect: NSRect = .zero) {
        self.style = style
        self.store = InsightsHeatmapStore(style: style)
        self.hostingView = NSHostingView(rootView: ActivityHeatmapSwiftUIView(store: store))
        super.init(frame: frameRect)
        let isCompact = (style == .compactMenu)
        boxType = .custom
        titlePosition = .noTitle
        cornerRadius = isCompact ? Design.Radius.popover : Design.Radius.medium
        borderWidth = isCompact ? 0.5 : 0.5
        borderColor = isCompact ? Design.popoverCardBorder : Design.border
        fillColor = isCompact ? Design.popoverCardBackground : Design.card
        contentViewMargins = .zero
        shadow = isCompact ? nil : Design.cardShadow()
        enablesHoverHighlight = false
        identifier = NSUserInterfaceItemIdentifier(isCompact ? "menu-activity-heatmap-card" : "usage-activity-heatmap-card")

        hostingView.translatesAutoresizingMaskIntoConstraints = false
        hostingView.sizingOptions = []
        hostingView.setContentHuggingPriority(.defaultLow, for: .horizontal)
        hostingView.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        addSubview(hostingView)
        NSLayoutConstraint.activate([
            hostingView.leadingAnchor.constraint(equalTo: leadingAnchor),
            hostingView.trailingAnchor.constraint(equalTo: trailingAnchor),
            hostingView.topAnchor.constraint(equalTo: topAnchor),
            hostingView.bottomAnchor.constraint(equalTo: bottomAnchor),
            heightAnchor.constraint(equalToConstant: isCompact ? 142 : 196)
        ])
        setContentHuggingPriority(.defaultLow, for: .horizontal)
        setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
    }

    required init?(coder: NSCoder) { fatalError() }

    func apply(heatmap raw: [String: Any]?) {
        store.isSkeleton = false
        store.hoveredCellIndex = nil
        store.pinnedCellIndex = nil
        store.snapshot = InsightsHeatmapSnapshot.parse(from: raw)
    }

    func resetInteractionState() {
        store.hoveredCellIndex = nil
        store.pinnedCellIndex = nil
    }

    func setSkeleton(_ skeleton: Bool) {
        store.isSkeleton = skeleton
    }

    func refreshLocalization() {
        store.localeRevision += 1
    }
}
