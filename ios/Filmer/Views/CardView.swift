import SwiftUI

/// Poster-first front, tap-to-flip back (ADR-0023).
struct CardView: View {
    let card: Card
    let flipped: Bool
    let region: String

    var body: some View {
        FlipCard(angle: flipped ? 180 : 0) {
            front
        } back: {
            back
        }
        .animation(.spring(duration: 0.5, bounce: 0.12), value: flipped)
        .shadow(color: .black.opacity(0.18), radius: 18, y: 10)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(titleLine)
        .accessibilityHint("Swipe right if you would watch it, left to skip. Tap for details.")
    }

    private var titleLine: String {
        card.year.map { "\(card.title) (\($0))" } ?? card.title
    }

    private var front: some View {
        PosterView(url: card.poster, cornerRadius: 24) { image in
            if let image {
                ProgressiveBlur(image: image, coverage: 0.26, maxRadius: 18)
            }
            LinearGradient(colors: [.clear, .black.opacity(0.55)],
                           startPoint: UnitPoint(x: 0.5, y: 0.72), endPoint: .bottom)
                .allowsHitTesting(false)
            VStack(alignment: .leading, spacing: 6) {
                Text(titleLine)
                    .font(.title2.weight(.bold))
                    .foregroundStyle(.white)
                    .lineLimit(2)
                HStack(spacing: 8) {
                    if let r = card.runtimeText { Text(r) }
                    if let v = card.voteAverage, v > 0 {
                        Text("·")
                        Label(String(format: "%.1f", v), systemImage: "star.fill")
                    }
                    if let o = card.originalTitle { Text("·"); Text(o).lineLimit(1) }
                }
                .font(.subheadline)
                .foregroundStyle(.white.opacity(0.8))
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
            .padding(20)
        }
    }

    private var back: some View {
        RoundedRectangle(cornerRadius: 24, style: .continuous)
            .fill(Color(.secondarySystemBackground))
            .aspectRatio(2 / 3, contentMode: .fit)
            .overlay {
                ScrollView {
                    VStack(alignment: .leading, spacing: 14) {
                        Text(titleLine).font(.title2.weight(.bold))
                        if !card.overview.isEmpty {
                            detail("Summary", card.overview)
                        }
                        if !card.directors.isEmpty {
                            detail("Directed by", card.directors.joined(separator: ", "))
                        }
                        if !card.cast.isEmpty {
                            detail("Starring", card.cast.joined(separator: ", "))
                        }
                        if !card.genres.isEmpty {
                            detail("Genres", card.genres.joined(separator: " · "))
                        }
                        if !card.providerSummary.isEmpty {
                            ProviderPills(card: card, region: region)
                                .padding(.top, 4)
                        }
                    }
                    .padding(22)
                }
                .scrollIndicators(.hidden)
            }
            .overlay {
                RoundedRectangle(cornerRadius: 24, style: .continuous)
                    .strokeBorder(.primary.opacity(0.08), lineWidth: 1)
            }
    }

    private func detail(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label.uppercased()).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
            Text(value).font(.subheadline)
        }
    }
}
