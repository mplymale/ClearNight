// ClearNightWidget.swift — the home screen widget (small + medium).
// Source of truth: plugins/ios-templates/widget/. plugins/withSiriIntents.js
// copies it into ios/ClearNightWidget/ and adds the widget target on prebuild;
// do not edit the copy under ios/.
//
// Shows tonight's score for ONE saved spot, chosen by the person when they
// set the widget up (hold the widget > Edit Widget > Spot). It reads the same
// App Group snapshot the Siri intents use, which the app rewrites on every
// forecast refresh, so the widget never does its own networking.
//
// Deliberately one self-contained file with no dependency on the app target:
// the widget is a separate process and cannot import React or the app's code.

import WidgetKit
import SwiftUI
import AppIntents

private let kAppGroupID = "group.com.clearnight.app.siri"
private let kCacheKey = "clearnight.siri.forecastCache.v1"

// MARK: - Data (a subset of what src/services/siriForecastCache.ts writes)

struct WidgetNight: Codable {
    let day: String            // "Tonight", "Sat", "Sun", ...
    let date: String           // "Dec 5"
    let verdict: String        // "excellent" | "good" | "fair" | "poor"
    let score: Double
    let windowLabel: String?   // "7:51pm – 6:51am", nil if no clear window
    let duskMs: Double?        // added in app 1.1.0; older snapshots lack it
    let dawnMs: Double?
}

struct WidgetLocation: Codable {
    let name: String
    let region: String
    let updatedAtMs: Double
    let nights: [WidgetNight]
}

enum WidgetForecastStore {
    static func readAll() -> [WidgetLocation] {
        guard let json = UserDefaults(suiteName: kAppGroupID)?.string(forKey: kCacheKey),
              let data = json.data(using: .utf8) else { return [] }
        return (try? JSONDecoder().decode([WidgetLocation].self, from: data)) ?? []
    }
}

// MARK: - Choosing the spot (Edit Widget)

struct WidgetSpotEntity: AppEntity {
    let id: String       // the spot's name, as in the app's Siri entities
    let name: String
    let region: String

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Spot"
    static var defaultQuery = WidgetSpotQuery()

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)", subtitle: "\(region)")
    }
}

struct WidgetSpotQuery: EntityQuery {
    func entities(for identifiers: [WidgetSpotEntity.ID]) async throws -> [WidgetSpotEntity] {
        WidgetForecastStore.readAll()
            .filter { identifiers.contains($0.name) }
            .map { WidgetSpotEntity(id: $0.name, name: $0.name, region: $0.region) }
    }

    func suggestedEntities() async throws -> [WidgetSpotEntity] {
        WidgetForecastStore.readAll()
            .map { WidgetSpotEntity(id: $0.name, name: $0.name, region: $0.region) }
    }

    // What a freshly added widget shows before the person has picked: their first spot.
    func defaultResult() async -> WidgetSpotEntity? {
        guard let first = WidgetForecastStore.readAll().first else { return nil }
        return WidgetSpotEntity(id: first.name, name: first.name, region: first.region)
    }
}

struct SelectSpotIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Choose a spot"
    static var description = IntentDescription("Pick which of your saved spots this widget shows.")

    @Parameter(title: "Spot")
    var spot: WidgetSpotEntity?
}

// MARK: - Timeline

struct SpotEntry: TimelineEntry {
    let date: Date
    let spotName: String?          // nil = nothing saved yet / app never opened
    let nightLabel: String         // "Tonight", "Tomorrow", "Sat"
    let night: WidgetNight?
    let upcoming: [WidgetNight]    // up to four nights after `night`
}

enum SpotEntryBuilder {
    static let sample = SpotEntry(
        date: Date(),
        spotName: "Your spot",
        nightLabel: "Tonight",
        night: WidgetNight(day: "Tonight", date: "", verdict: "excellent", score: 82, windowLabel: "7:51pm – 6:51am", duskMs: nil, dawnMs: nil),
        upcoming: [
            WidgetNight(day: "Sat", date: "", verdict: "fair", score: 48, windowLabel: nil, duskMs: nil, dawnMs: nil),
            WidgetNight(day: "Sun", date: "", verdict: "fair", score: 52, windowLabel: nil, duskMs: nil, dawnMs: nil),
            WidgetNight(day: "Mon", date: "", verdict: "good", score: 72, windowLabel: nil, duskMs: nil, dawnMs: nil),
            WidgetNight(day: "Tue", date: "", verdict: "fair", score: 58, windowLabel: nil, duskMs: nil, dawnMs: nil),
        ]
    )

    static let empty = SpotEntry(date: Date(), spotName: nil, nightLabel: "Tonight", night: nil, upcoming: [])

    static func make(spotName: String?, now: Date) -> SpotEntry {
        let all = WidgetForecastStore.readAll()
        // The chosen spot; if it was renamed or removed in the app, fall back to the first one.
        guard let loc = all.first(where: { $0.name == spotName }) ?? all.first, !loc.nights.isEmpty else {
            return SpotEntry(date: now, spotName: nil, nightLabel: "Tonight", night: nil, upcoming: [])
        }

        // The snapshot is only rewritten when the app refreshes, so "the first
        // night" can be yesterday. Use each night's own dusk/dawn to find the
        // night that is still ahead of us (or under way).
        let nowMs = now.timeIntervalSince1970 * 1000
        var index = 0
        for (i, n) in loc.nights.enumerated() {
            let end: Double
            if let dawn = n.dawnMs, dawn > 0 {
                end = dawn
            } else if let dusk = n.duskMs, dusk > 0 {
                end = dusk + 14 * 3600 * 1000
            } else {
                end = Double.greatestFiniteMagnitude   // old snapshot: trust the order
            }
            if end > nowMs { index = i; break }
            index = i
        }

        let night = loc.nights[index]
        let rest = Array(loc.nights.dropFirst(index + 1).prefix(4))
        return SpotEntry(date: now, spotName: loc.name, nightLabel: label(for: night, now: now), night: night, upcoming: rest)
    }

    private static func label(for night: WidgetNight, now: Date) -> String {
        guard let dusk = night.duskMs, dusk > 0 else { return night.day }
        let duskDate = Date(timeIntervalSince1970: dusk / 1000)
        let cal = Calendar.current
        if duskDate <= now || cal.isDateInToday(duskDate) { return "Tonight" }
        if cal.isDateInTomorrow(duskDate) { return "Tomorrow" }
        return night.day == "Tonight" ? "Next" : night.day
    }
}

struct SpotProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> SpotEntry {
        SpotEntryBuilder.sample
    }

    func snapshot(for configuration: SelectSpotIntent, in context: Context) async -> SpotEntry {
        let entry = SpotEntryBuilder.make(spotName: configuration.spot?.id, now: Date())
        // In the widget gallery, show a full example rather than an empty card.
        if entry.night == nil && context.isPreview { return SpotEntryBuilder.sample }
        return entry
    }

    func timeline(for configuration: SelectSpotIntent, in context: Context) async -> Timeline<SpotEntry> {
        let now = Date()
        let entry = SpotEntryBuilder.make(spotName: configuration.spot?.id, now: now)
        // The app also reloads the widget whenever it refreshes the forecast;
        // this hourly pass is what rolls "Tonight" over to the next night.
        let next = now.addingTimeInterval(60 * 60)
        return Timeline(entries: [entry], policy: .after(next))
    }
}

// MARK: - Look (matches src/constants/verdicts.ts)

struct VerdictStyle {
    let label: String
    let accent: Color
    let sky: [Color]
}

private func rgb(_ r: Double, _ g: Double, _ b: Double) -> Color {
    Color(red: r / 255, green: g / 255, blue: b / 255)
}

enum VerdictLook {
    static func style(verdict: String, score: Double) -> VerdictStyle {
        var key = verdict.lowercased()
        if !["excellent", "good", "fair", "poor"].contains(key) {
            key = score >= 78 ? "excellent" : score >= 62 ? "good" : score >= 42 ? "fair" : "poor"
        }
        switch key {
        case "excellent":
            return VerdictStyle(label: "Excellent", accent: rgb(143, 208, 255), sky: [rgb(5, 6, 15), rgb(10, 18, 38), rgb(18, 32, 57)])
        case "good":
            return VerdictStyle(label: "Good", accent: rgb(126, 240, 210), sky: [rgb(4, 6, 14), rgb(6, 18, 31), rgb(10, 34, 48)])
        case "fair":
            return VerdictStyle(label: "Fair", accent: rgb(255, 206, 143), sky: [rgb(20, 15, 31), rgb(42, 29, 51), rgb(65, 42, 55)])
        default:
            return VerdictStyle(label: "Poor", accent: rgb(196, 204, 214), sky: [rgb(40, 48, 57), rgb(57, 67, 79), rgb(77, 88, 100)])
        }
    }
}

private let kDim = Color.white.opacity(0.62)
private let kSoft = Color.white.opacity(0.82)

struct ScoreRing: View {
    let score: Double
    let color: Color
    let size: CGFloat
    let line: CGFloat
    let fontSize: CGFloat

    var body: some View {
        ZStack {
            Circle().stroke(color, lineWidth: line)
            Text("\(Int(score.rounded()))")
                .font(.system(size: fontSize, weight: .semibold, design: .rounded))
                .foregroundColor(.white)
                .minimumScaleFactor(0.6)
                .lineLimit(1)
        }
        .frame(width: size, height: size)
    }
}

/// Night, spot, ring + verdict, best window: the whole small widget, and the left side of the medium one.
struct TonightBlock: View {
    let entry: SpotEntry
    let night: WidgetNight
    let style: VerdictStyle

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(entry.nightLabel)
                .font(.system(size: 11, weight: .medium))
                .foregroundColor(kDim)
            Text(entry.spotName ?? "")
                .font(.system(size: 14, weight: .semibold))
                .foregroundColor(.white)
                .lineLimit(1)
                .truncationMode(.tail)
            Spacer(minLength: 6)
            HStack(spacing: 9) {
                ScoreRing(score: night.score, color: style.accent, size: 50, line: 3, fontSize: 21)
                Text(style.label)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundColor(style.accent)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            Spacer(minLength: 6)
            Text(night.windowLabel ?? "No clear window")
                .font(.system(size: 11, weight: .regular))
                .foregroundColor(kSoft)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

struct UpcomingCell: View {
    let night: WidgetNight

    var body: some View {
        let style = VerdictLook.style(verdict: night.verdict, score: night.score)
        VStack(spacing: 3) {
            ScoreRing(score: night.score, color: style.accent, size: 34, line: 2, fontSize: 13)
            Text(night.day)
                .font(.system(size: 11, weight: .regular))
                .foregroundColor(kDim)
                .lineLimit(1)
        }
    }
}

struct UpcomingGrid: View {
    let nights: [WidgetNight]

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 14) {
                ForEach(Array(nights.prefix(2).enumerated()), id: \.offset) { _, n in UpcomingCell(night: n) }
            }
            if nights.count > 2 {
                HStack(spacing: 14) {
                    ForEach(Array(nights.dropFirst(2).prefix(2).enumerated()), id: \.offset) { _, n in UpcomingCell(night: n) }
                }
            }
        }
    }
}

struct EmptyBlock: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("ClearNight")
                .font(.system(size: 14, weight: .semibold))
                .foregroundColor(.white)
            Text("Open the app to load tonight's score.")
                .font(.system(size: 12, weight: .regular))
                .foregroundColor(kSoft)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct SpotWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: SpotEntry

    private var style: VerdictStyle {
        guard let night = entry.night else {
            return VerdictStyle(label: "", accent: rgb(126, 240, 210), sky: [rgb(4, 6, 14), rgb(6, 18, 31), rgb(10, 34, 48)])
        }
        return VerdictLook.style(verdict: night.verdict, score: night.score)
    }

    private var tapURL: URL? {
        guard let name = entry.spotName,
              let encoded = name.addingPercentEncoding(withAllowedCharacters: .alphanumerics) else { return nil }
        return URL(string: "clearnight:///?widgetSpot=\(encoded)")
    }

    @ViewBuilder
    private var content: some View {
        if let night = entry.night {
            if family == .systemMedium {
                HStack(spacing: 14) {
                    TonightBlock(entry: entry, night: night, style: style)
                    if !entry.upcoming.isEmpty {
                        Rectangle()
                            .fill(Color.white.opacity(0.14))
                            .frame(width: 1)
                        UpcomingGrid(nights: entry.upcoming)
                    }
                }
            } else {
                TonightBlock(entry: entry, night: night, style: style)
            }
        } else {
            EmptyBlock()
        }
    }

    var body: some View {
        content
            .widgetURL(tapURL)
            .containerBackground(for: .widget) {
                // Same top-to-bottom sky as the Forecast screen, so the widget
                // changes colour with the verdict the way the app does.
                LinearGradient(colors: style.sky, startPoint: .top, endPoint: .bottom)
            }
    }
}

// MARK: - Widget

struct ClearNightSpotWidget: Widget {
    let kind: String = "ClearNightSpotWidget"

    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: kind, intent: SelectSpotIntent.self, provider: SpotProvider()) { entry in
            SpotWidgetView(entry: entry)
        }
        .configurationDisplayName("Tonight's score")
        .description("Tonight's stargazing score for one of your saved spots.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@main
struct ClearNightWidgetBundle: WidgetBundle {
    var body: some Widget {
        ClearNightSpotWidget()
    }
}
