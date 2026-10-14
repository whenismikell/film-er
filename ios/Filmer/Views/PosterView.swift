import SwiftUI

/// Poster with a quiet gradient placeholder, 2:3, and a subtle inset border so the image reads
/// against non-white backgrounds. `decoration` is drawn over the image, sized exactly to the poster,
/// and receives the loaded image so it can blur it (see ProgressiveBlur).
struct PosterView<Decoration: View>: View {
    let url: URL?
    var cornerRadius: CGFloat = 20
    @ViewBuilder let decoration: (Image?) -> Decoration

    init(url: URL?, cornerRadius: CGFloat = 20, @ViewBuilder decoration: @escaping (Image?) -> Decoration) {
        self.url = url
        self.cornerRadius = cornerRadius
        self.decoration = decoration
    }

    var body: some View {
        Color.clear
            .aspectRatio(2 / 3, contentMode: .fit)
            .overlay {
                GeometryReader { geo in
                    AsyncImage(url: url, transaction: Transaction(animation: .easeOut(duration: 0.25))) { phase in
                        ZStack {
                            switch phase {
                            case .success(let image):
                                image.resizable().scaledToFill()
                                    .frame(width: geo.size.width, height: geo.size.height)
                                    .clipped()
                                decoration(image)
                            default:
                                LinearGradient(colors: [Color(.systemGray5), Color(.systemGray3)],
                                               startPoint: .topLeading, endPoint: .bottomTrailing)
                                    .overlay { Image(systemName: "film").font(.largeTitle).foregroundStyle(.secondary) }
                                decoration(nil)
                            }
                        }
                        .frame(width: geo.size.width, height: geo.size.height)
                    }
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .overlay {
                // Inset border: defines the image edge without a hard outline.
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(.white.opacity(0.14), lineWidth: 1)
                    .blendMode(.plusLighter)
            }
    }
}

extension PosterView where Decoration == EmptyView {
    init(url: URL?, cornerRadius: CGFloat = 20) {
        self.init(url: url, cornerRadius: cornerRadius) { _ in EmptyView() }
    }
}

/// Progressive blur from the bottom edge, after motion-primitives' ProgressiveBlur: several copies of the
/// image, each blurred more than the last and masked to a lower band, so sharpness fades into blur.
struct ProgressiveBlur: View {
    let image: Image
    /// Fraction of the height, from `edge`, that the blur covers.
    var coverage: CGFloat = 0.75
    var maxRadius: CGFloat = 22
    var layers: Int = 5
    var edge: VerticalEdge = .bottom

    var body: some View {
        GeometryReader { geo in
            let start = 1 - coverage
            let from: UnitPoint = edge == .bottom ? .top : .bottom
            let to: UnitPoint = edge == .bottom ? .bottom : .top
            ZStack {
                ForEach(0..<layers, id: \.self) { i in
                    let t0 = start + coverage * CGFloat(i) / CGFloat(layers)
                    let t1 = start + coverage * CGFloat(i + 1) / CGFloat(layers)
                    image.resizable().scaledToFill()
                        .frame(width: geo.size.width, height: geo.size.height)
                        .clipped()
                        .blur(radius: maxRadius * CGFloat(i + 1) / CGFloat(layers))
                        .mask {
                            LinearGradient(stops: [
                                .init(color: .clear, location: max(0, t0 - 0.05)),
                                .init(color: .black, location: t1),
                            ], startPoint: from, endPoint: to)
                        }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
            .clipped()
        }
        .allowsHitTesting(false)
    }
}

struct ProviderLogos: View {
    let card: Card
    var size: CGFloat = 28

    var body: some View {
        let all = card.providerSummary.flatMap(\.providers).prefix(5)
        HStack(spacing: 6) {
            ForEach(Array(all)) { p in
                AsyncImage(url: p.logo) { img in
                    img.resizable().scaledToFill()
                } placeholder: {
                    Color(.systemGray4)
                }
                .frame(width: size, height: size)
                .clipShape(RoundedRectangle(cornerRadius: size * 0.25, style: .continuous))
                .accessibilityLabel(p.name)
            }
        }
    }
}
