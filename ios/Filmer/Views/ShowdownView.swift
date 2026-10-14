import SwiftUI

/// Winner stays (ADR-0006): champion on top, challenger below, each bleeding to the edges of its half.
/// Tap the one you'd rather watch. A one-time intro card explains the format at the start of the showdown.
struct ShowdownView: View {
    @Environment(SessionModel.self) private var model
    @Environment(Settings.self) private var settings
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var chosen: Int?
    @State private var showIntro = true
    @State private var entered = false
    // Fixed slots: the winner never moves; only the loser's slot is replaced (ADR-0006, winner stays).
    @State private var top: Card?
    @State private var bottom: Card?
    @State private var championOnTop = true

    private let crash = Animation.spring(duration: 0.38, bounce: 0.55)

    var body: some View {
        GeometryReader { outer in
            let topInset = outer.safeAreaInsets.top
            ZStack(alignment: .top) {
                if let top, let bottom {
                    GeometryReader { geo in
                        VStack(spacing: 0) {
                            slot(top, isTop: true, badgeTop: topInset + 54, headerBlur: (topInset + 60) / max(geo.size.height / 2, 1))
                                .id(top.id)
                                .transition(.asymmetric(insertion: .move(edge: .leading),
                                                        removal: .move(edge: .leading).combined(with: .opacity)))
                                .offset(x: entered ? 0 : -geo.size.width * 1.2)
                                .animation(crash, value: entered)
                            slot(bottom, isTop: false, badgeTop: 0, headerBlur: 0)
                                .id(bottom.id)
                                .transition(.asymmetric(insertion: .move(edge: .trailing),
                                                        removal: .move(edge: .trailing).combined(with: .opacity)))
                                .offset(x: entered ? 0 : geo.size.width * 1.2)
                                .animation(crash.delay(0.03), value: entered)
                        }
                        .overlay {
                            if entered {
                                Text("vs")
                                    .font(.caption.weight(.heavy))
                                    .foregroundStyle(.primary)
                                    .padding(.horizontal, 12).padding(.vertical, 8)
                                    .glassEffect(in: .capsule)
                                    .allowsHitTesting(false)
                                    .transition(.scale.combined(with: .opacity))
                            }
                        }
                        .overlay {
                            if showIntro {
                                ShowdownIntro {
                                    withAnimation(.easeOut(duration: 0.25)) { showIntro = false }
                                    withAnimation(reduceMotion ? .easeOut(duration: 0.01) : .default) { entered = true }
                                }
                                .transition(.opacity)
                            }
                        }
                    }
                    .ignoresSafeArea()
                } else {
                    ProgressView("Locking in tonight's film…")
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                }

                // Header floats over the top film, which is progressively blurred beneath it.
                VStack(spacing: 2) {
                    Text("Would you rather watch…")
                        .font(.subheadline.weight(.semibold))
                    Text("Duel \(min(model.duels.count + 1, max(model.totalDuels, 1))) of \(model.totalDuels)")
                        .font(.caption)
                        .contentTransition(.numericText())
                        .opacity(0.8)
                }
                .foregroundStyle(.white)
                .shadow(color: .black.opacity(0.4), radius: 4, y: 1)
                .frame(maxWidth: .infinity)
                .padding(.top, topInset + 6)
                .padding(.bottom, 10)
                .allowsHitTesting(false)
                .ignoresSafeArea(edges: .top)
            }
            .ignoresSafeArea()
        }
        .background(Color(.systemBackground))
        .onAppear {
            if top == nil, let champ = model.champion, let challenger = model.challengers.first {
                top = champ
                bottom = challenger
                championOnTop = true
            }
            if !settings.showHelpers {
                showIntro = false
                entered = true
            }
        }
        .sensoryFeedback(.selection, trigger: model.duels.count)
        .sensoryFeedback(.impact(weight: .heavy, intensity: 1), trigger: entered)
        .sensoryFeedback(.impact(weight: .heavy, intensity: 0.9), trigger: top?.id)
        .sensoryFeedback(.impact(weight: .heavy, intensity: 0.9), trigger: bottom?.id)
    }

    private func choose(_ winner: Card) {
        guard entered, let top, let bottom else { return }
        let winnerIsTop = winner.id == top.id
        chosen = winner.id
        model.choose(winner)
        guard let next = model.challengers.first else { return }   // no challengers left: the model moves to the pick
        withAnimation(crash) {
            if winnerIsTop { self.bottom = next } else { self.top = next }
            championOnTop = winnerIsTop
        }
        _ = bottom
    }

    private func slot(_ card: Card, isTop: Bool, badgeTop: CGFloat, headerBlur: CGFloat) -> some View {
        Button {
            choose(card)
        } label: {
            BleedPoster(url: card.poster, topBlur: headerBlur, bottomBlur: 0.3)
                .overlay(alignment: .bottomLeading) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(card.year.map { "\(card.title) (\($0))" } ?? card.title)
                            .font(.title3.weight(.bold))
                            .foregroundStyle(.white)
                            .lineLimit(2)
                        if let r = card.runtimeText {
                            Text(r).font(.subheadline).foregroundStyle(.white.opacity(0.8))
                        }
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .overlay(alignment: .topLeading) {
                    if championOnTop == isTop, !model.duels.isEmpty {
                        HStack(spacing: 6) {
                            Text("🔥").font(.body)
                            Text("Champion").font(.subheadline.weight(.bold))
                        }
                        .padding(.horizontal, 12).padding(.vertical, 7)
                        .glassEffect(in: .capsule)
                        .padding(.leading, 12)
                        .padding(.top, badgeTop + 12)
                        .transition(.scale.combined(with: .opacity))
                    }
                }
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .clipped()
        .scaleEffect(chosen == card.id ? 1.02 : 1)
        .animation(.spring(duration: 0.3, bounce: 0.3), value: chosen)
        .accessibilityLabel(card.year.map { "\(card.title) (\($0))" } ?? card.title)
        .accessibilityHint("Tap to choose this one")
    }
}

/// Intro card shown once per showdown. Tap anywhere to start.
struct ShowdownIntro: View {
    let dismiss: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var lettersIn = false

    var body: some View {
        Rectangle()
            .fill(.black.opacity(0.6))
            .overlay {
                VStack(spacing: 18) {
                    ZStack {
                        BurstShape()
                            .stroke(Color.accentColor, style: StrokeStyle(lineWidth: 3, lineJoin: .round))
                            .rotationEffect(.degrees(-8))
                            .shadow(color: Color.accentColor.opacity(0.5), radius: 14, y: 6)
                            .scaleEffect(lettersIn ? 1 : 0.6)
                            .animation(.spring(duration: 0.4, bounce: 0.5), value: lettersIn)
                        // Offset baselines: V sits high, S sits low. They collide in from either side.
                        HStack(spacing: -1) {
                            Text("V")
                                .offset(y: -7)
                                .offset(x: lettersIn ? 0 : -320)
                                .animation(.spring(duration: 0.26, bounce: 0.42), value: lettersIn)
                            Text("S")
                                .offset(y: 7)
                                .offset(x: lettersIn ? 0 : 320)
                                .animation(.spring(duration: 0.26, bounce: 0.42).delay(0.02), value: lettersIn)
                        }
                        .font(.system(size: 34, weight: .black, design: .rounded))
                        .foregroundStyle(.white)
                        .shadow(color: .black.opacity(0.35), radius: 2, y: 2)
                    }
                    .frame(width: 118, height: 118)
                    .overlay {
                        if lettersIn && !reduceMotion {
                            ShardBurstView(delay: 0.16)
                                .frame(width: 320, height: 320)
                                .ignoresSafeArea()
                                .allowsHitTesting(false)
                        }
                    }
                    Text("Showdown!")
                        .font(.largeTitle.weight(.bold))
                        .foregroundStyle(.white)
                    Text("Select at each round the most probable film to watch for tonight!")
                        .font(.body)
                        .foregroundStyle(.white.opacity(0.8))
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 40)
                }
            }
            .contentShape(Rectangle())
            .onTapGesture(perform: dismiss)
            .onAppear {
                if reduceMotion { lettersIn = true } else {
                    Task {
                        try? await Task.sleep(for: .milliseconds(120))
                        lettersIn = true
                    }
                }
            }
            .sensoryFeedback(.impact(weight: .heavy, intensity: 1), trigger: lettersIn)
            .accessibilityAddTraits(.isButton)
            .accessibilityLabel("Showdown. Select at each round the most probable film to watch for tonight. Tap to start.")
    }
}

/// Comic-book burst: alternating outer and inner points with a fixed, slightly uneven rhythm.
struct BurstShape: Shape {
    var points = 18
    var innerRatio: CGFloat = 0.8

    func path(in rect: CGRect) -> Path {
        let c = CGPoint(x: rect.midX, y: rect.midY)
        let r = min(rect.width, rect.height) / 2
        let jitter: [CGFloat] = [1.0, 0.93, 1.04, 0.9, 1.0, 0.96, 1.06, 0.92, 0.98, 1.03, 0.9, 1.0]
        var path = Path()
        for i in 0..<(points * 2) {
            let angle = CGFloat(i) / CGFloat(points * 2) * .pi * 2 - .pi / 2
            let outer = i % 2 == 0
            let radius = (outer ? r : r * innerRatio) * (outer ? jitter[i / 2 % jitter.count] : 1)
            let p = CGPoint(x: c.x + cos(angle) * radius, y: c.y + sin(angle) * radius)
            if i == 0 { path.move(to: p) } else { path.addLine(to: p) }
        }
        path.closeSubpath()
        return path
    }
}

/// Fills its area edge to edge: the poster is scaled to cover the whole half, cropping top and bottom,
/// with progressive blur bands at the edges that carry labels.
struct BleedPoster: View {
    let url: URL?
    var topBlur: CGFloat = 0
    var bottomBlur: CGFloat = 0

    var body: some View {
        GeometryReader { geo in
            AsyncImage(url: url, transaction: Transaction(animation: .easeOut(duration: 0.25))) { phase in
                ZStack {
                    switch phase {
                    case .success(let image):
                        image.resizable().scaledToFill()
                            .frame(width: geo.size.width, height: geo.size.height)
                            .clipped()
                        if topBlur > 0 {
                            ProgressiveBlur(image: image, coverage: topBlur, maxRadius: 18, edge: .top)
                            LinearGradient(colors: [.black.opacity(0.45), .clear], startPoint: .top,
                                           endPoint: UnitPoint(x: 0.5, y: topBlur))
                        }
                        if bottomBlur > 0 {
                            ProgressiveBlur(image: image, coverage: bottomBlur, maxRadius: 18, edge: .bottom)
                            LinearGradient(colors: [.clear, .black.opacity(0.5)],
                                           startPoint: UnitPoint(x: 0.5, y: 1 - bottomBlur), endPoint: .bottom)
                        }
                    default:
                        LinearGradient(colors: [Color(.systemGray5), Color(.systemGray3)],
                                       startPoint: .topLeading, endPoint: .bottomTrailing)
                            .overlay { Image(systemName: "film").font(.largeTitle).foregroundStyle(.secondary) }
                    }
                }
                .frame(width: geo.size.width, height: geo.size.height)
                .clipped()
            }
        }
    }
}
