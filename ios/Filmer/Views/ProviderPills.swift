import SwiftUI

/// Where to watch, as tappable pills. TMDB gives providers but no per-shop deep links, so each pill opens
/// the shop's own search for the film; iOS hands Apple TV / Netflix / Prime links to their apps when installed.
enum ProviderLinks {
    static func url(for provider: Provider, card: Card, region: String) -> URL {
        let q = (card.title + (card.year.map { " \($0)" } ?? "")).addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? card.title
        let t = card.title.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? card.title
        let cc = region.lowercased()
        let n = provider.name.lowercased()
        let s: String
        if n.contains("apple tv") {
            s = "https://tv.apple.com/\(cc)/search?term=\(t)"
        } else if n.contains("netflix") {
            s = "https://www.netflix.com/search?q=\(t)"
        } else if n.contains("google play") {
            s = "https://play.google.com/store/search?q=\(q)&c=movies"
        } else if n.contains("amazon") || n.contains("prime video") {
            s = "https://www.primevideo.com/search/ref=atv_nb_sr?phrase=\(t)"
        } else if n.contains("disney") {
            s = "https://www.disneyplus.com/search?q=\(t)"
        } else if n.contains("youtube") {
            s = "https://www.youtube.com/results?search_query=\(q)+movie"
        } else if n.contains("rakuten") {
            s = "https://www.rakuten.tv/\(cc)/search?q=\(t)"
        } else {
            s = "https://www.justwatch.com/\(cc)/search?q=\(t)"
        }
        return URL(string: s) ?? URL(string: "https://www.justwatch.com/\(cc)/search?q=\(t)")!
    }
}

/// Brand colour and an outline symbol for a provider. Colours are the services' primary brand colours;
/// unknown services fall back to the app accent.
enum ProviderStyle {
    /// Shared lightness and chroma for every pill (OKLCH pill mechanism, tuned for dark grounds).
    static let lightness = 0.69
    static let chroma = 0.24

    /// Official brand colours; only their HUE is used.
    private static let brandHex: [(key: String, hex: UInt32)] = [
        ("netflix", 0xE50914), ("prime video", 0x00A8E1), ("amazon", 0x00A8E1), ("disney", 0x113CCF),
        ("hbo", 0x5822B4), ("google play", 0x01875F), ("youtube", 0xFF0000), ("rakuten", 0xBF0000),
        ("cinobo", 0xFF6B00), ("plex", 0xE5A00D), ("paramount", 0x0064FF), ("hulu", 0x1CE783),
        ("mubi", 0x0A7AFF), ("sky", 0x0072C9), ("now", 0x0072C9), ("microsoft", 0x0078D4),
        ("crunchyroll", 0xF47521), ("curiosity", 0xFFC000), ("vudu", 0x3399FF), ("fandango", 0x3399FF),
        ("apple tv", 0xA2AAAD),   // achromatic brand: rendered neutral below
        ("peacock", 0xA2AAAD),
    ]
    private static let neutral: Set<String> = ["apple tv", "peacock"]
    private static let accentHue = OKLCH.lch(hex: 0xFA5C4D).h

    static func hue(for name: String) -> (hue: Double, neutral: Bool) {
        let n = name.lowercased()
        for entry in brandHex where n.contains(entry.key) {
            return (OKLCH.lch(hex: entry.hex).h, neutral.contains(entry.key))
        }
        return (accentHue, false)
    }

    static func color(for name: String, opacity: Double = 1) -> Color {
        let (h, isNeutral) = hue(for: name)
        return OKLCH.color(l: lightness, c: isNeutral ? 0.0 : chroma, h: h, opacity: opacity)
    }

    static func symbol(for name: String, kind: String) -> String {
        let n = name.lowercased()
        if n.contains("apple tv") { return "appletv" }
        if n.contains("youtube") { return "play.rectangle" }
        switch kind {
        case "flatrate", "free", "ads": return "play.circle"
        case "rent": return "ticket"
        case "buy": return "cart"
        default: return "play.circle"
        }
    }
}

struct ProviderPills: View {
    let card: Card
    let region: String
    var onDark = false
    var showHeaders = true
    @Environment(\.openURL) private var openURL

    var body: some View {
        VStack(alignment: .leading, spacing: showHeaders ? 12 : 8) {
            ForEach(card.providerSummary, id: \.kind) { group in
                VStack(alignment: .leading, spacing: 6) {
                    if showHeaders {
                        Text(kindLabel(group.kind).uppercased())
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(onDark ? .white.opacity(0.7) : .secondary)
                    }
                    FlowLayout(spacing: 8) {
                        ForEach(group.providers) { p in
                            Button {
                                openURL(ProviderLinks.url(for: p, card: card, region: region))
                            } label: {
                                let brand = onDark ? Color.white : ProviderStyle.color(for: p.name)
                                let capsule = onDark ? Color.white.opacity(0.2) : ProviderStyle.color(for: p.name, opacity: 0.2)
                                HStack(spacing: 6) {
                                    Image(systemName: ProviderStyle.symbol(for: p.name, kind: group.kind))
                                        .font(.subheadline.weight(.medium))
                                        .symbolRenderingMode(.monochrome)
                                    Text(p.name).lineLimit(1)
                                    Image(systemName: "arrow.up.right").font(.caption2.weight(.bold))
                                }
                                .font(.subheadline.weight(.medium))
                                .padding(.horizontal, 12).padding(.vertical, 7)
                                .foregroundStyle(brand)
                                .background(capsule, in: Capsule())
                                // Transparent outline: picks up whatever is behind it, stays crisp on any ground.
                                .overlay(Capsule().strokeBorder(Color.primary.opacity(0.12), lineWidth: 1))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("\(kindLabel(group.kind)) on \(p.name)")
                        }
                    }
                }
            }
        }
    }
}

/// Minimal wrapping layout for pills.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, rowHeight: CGFloat = 0
        for sub in subviews {
            let size = sub.sizeThatFits(.unspecified)
            if x > 0, x + size.width > width {
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        return CGSize(width: width == .infinity ? x : width, height: y + rowHeight)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, rowHeight: CGFloat = 0
        for sub in subviews {
            let size = sub.sizeThatFits(.unspecified)
            if x > bounds.minX, x + size.width > bounds.maxX {
                x = bounds.minX
                y += rowHeight + spacing
                rowHeight = 0
            }
            sub.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
    }
}
