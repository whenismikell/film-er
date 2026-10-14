import SwiftUI

/// The round (ADR-0007): swipe until the shortlist reaches the target. Lefts are free.
struct SwipeView: View {
    @Environment(SessionModel.self) private var model
    @Environment(Settings.self) private var settings
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var drag: CGSize = .zero
    @State private var flipped = false
    @State private var leaving: (id: Int, right: Bool)?
    @State private var swipeCount = 0
    @State private var confirmReset = false
    @State private var showHint = true

    private let threshold: CGFloat = 110

    private var seedLine: String {
        guard let seed = model.session?.seed else { return "" }
        return seed.year.map { "\(seed.title) (\($0))" } ?? seed.title
    }

    var body: some View {
        VStack(spacing: 0) {
            header
            deck
                .padding(.horizontal, 20)
                .padding(.top, 8)
            controls
                .padding(.vertical, 18)
        }
        .background(Color(.systemBackground))
        .onAppear { showHint = settings.showHelpers }
        .sensoryFeedback(.impact(weight: .medium), trigger: swipeCount)
        .confirmationDialog("Leave this session?", isPresented: $confirmReset, titleVisibility: .visible) {
            Button("Start over", role: .destructive) { model.reset() }
        }
    }

    // MARK: header

    private var header: some View {
        VStack(spacing: 10) {
            HStack {
                Button { confirmReset = true } label: {
                    Image(systemName: "xmark")
                        .font(.body.weight(.semibold))
                        .frame(width: 22, height: 22)
                }
                .buttonStyle(.glass)
                .buttonBorderShape(.circle)
                .accessibilityLabel("Leave session")
                Spacer()
                VStack(spacing: 2) {
                    Text("Like \(seedLine)")
                        .font(.subheadline.weight(.semibold))
                        .lineLimit(1)
                    Text("\(model.shortlistCount) of \(model.target) to watch")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .contentTransition(.numericText())
                }
                Spacer()
                // Keeps the title centred; the finish action lives in the bottom controls.
                Color.clear.frame(width: 44, height: 44)
            }
            .padding(.horizontal, 20)

            ProgressView(value: Double(model.shortlistCount), total: Double(model.target))
                .tint(.accentColor)
                .padding(.horizontal, 20)
                .animation(.smooth, value: model.shortlistCount)

            if model.showStreakNudge {
                Button { model.finishEarly() } label: {
                    Label("Tough seed? Pick from your \(model.shortlistCount) so far", systemImage: "flag.checkered")
                        .font(.footnote.weight(.medium))
                }
                .buttonStyle(.glass)
                .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .padding(.top, 8)
        .animation(.smooth, value: model.showStreakNudge)
    }

    // MARK: deck

    private var deck: some View {
        ZStack {
            if model.queue.isEmpty {
                ProgressView().controlSize(.large)
            }
            ForEach(Array(model.queue.prefix(2).enumerated().reversed()), id: \.element.id) { index, card in
                let isTop = index == 0
                CardView(card: card, flipped: isTop && flipped, region: settings.region)
                    .scaleEffect(isTop ? 1 : 0.94)
                    .offset(y: isTop ? 0 : 14)
                    // The flipping card narrows in perspective; hide the one behind so it never peeks out.
                    .opacity(isTop || !flipped ? 1 : 0)
                    .animation(flipped ? .easeOut(duration: 0.08) : .easeIn(duration: 0.15).delay(0.4), value: flipped)
                    .offset(isTop ? offset(for: card) : .zero)
                    .rotationEffect(.degrees(isTop ? Double(offset(for: card).width / 18) : 0))
                    .overlay(alignment: .top) { if isTop { stamps } }
                    .overlay {
                        if isTop, showHint {
                            TapHint { withAnimation(.easeOut(duration: 0.3)) { showHint = false } }
                                .transition(.asymmetric(insertion: .identity, removal: .opacity))
                        }
                    }
                    .zIndex(isTop ? 1 : 0)
                    .onTapGesture { if isTop, drag == .zero { flipped.toggle() } }
                    .gesture(dragGesture(for: card), including: isTop && !showHint ? .all : .none)
                    .animation(.spring(duration: 0.4, bounce: 0.2), value: model.queue.first?.id)
            }
        }
        .frame(maxHeight: .infinity)
    }

    private func offset(for card: Card) -> CGSize {
        if let leaving, leaving.id == card.id {
            return CGSize(width: leaving.right ? 700 : -700, height: drag.height)
        }
        return drag
    }

    private var stamps: some View {
        HStack {
            stamp("WOULD WATCH", color: .green, visible: drag.width > 30)
            Spacer()
            stamp("NOPE", color: .red, visible: drag.width < -30)
        }
        .padding(24)
    }

    private func stamp(_ text: String, color: Color, visible: Bool) -> some View {
        Text(text)
            .font(.headline.weight(.heavy))
            .foregroundStyle(color)
            .padding(.horizontal, 10).padding(.vertical, 6)
            .overlay(RoundedRectangle(cornerRadius: 8).stroke(color, lineWidth: 3))
            .rotationEffect(.degrees(text == "NOPE" ? 12 : -12))
            .opacity(visible ? min(1, Double(abs(drag.width) - 30) / 80) : 0)
    }

    private func dragGesture(for card: Card) -> some Gesture {
        DragGesture(minimumDistance: 8)
            .onChanged { value in
                guard leaving == nil else { return }
                drag = value.translation
            }
            .onEnded { value in
                let projected = value.predictedEndTranslation.width
                if abs(projected) > threshold * 1.6 || abs(value.translation.width) > threshold {
                    commit(card, right: projected > 0 || value.translation.width > 0)
                } else {
                    withAnimation(.spring(duration: 0.45, bounce: 0.35)) { drag = .zero }
                }
            }
    }

    private func commit(_ card: Card, right: Bool) {
        withAnimation(.easeOut(duration: 0.28)) { leaving = (card.id, right) }
        swipeCount += 1
        Task {
            try? await Task.sleep(for: .milliseconds(240))
            model.swipe(card, right ? .right : .left)
            leaving = nil
            drag = .zero
            flipped = false
        }
    }

    // MARK: controls

    private var controls: some View {
        HStack(spacing: 28) {
            circleButton("xmark", tint: .red) { if let c = model.queue.first { commit(c, right: false) } }
                .accessibilityLabel("Not tonight")
                .disabled(model.queue.isEmpty || leaving != nil || showHint)
            circleButton("flag.checkered", tint: .primary) { model.finishEarly() }
                .accessibilityLabel(model.shortlistCount == 1 ? "Watch the one you picked" : "Go to showdown now")
                .disabled(!model.canFinishEarly)
            circleButton("heart.fill", tint: .green) { if let c = model.queue.first { commit(c, right: true) } }
                .accessibilityLabel("Would watch")
                .disabled(model.queue.isEmpty || leaving != nil || showHint)
        }
    }

    private func circleButton(_ symbol: String, tint: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: symbol)
                .font(.title2.weight(.semibold))
                .foregroundStyle(tint)
                .frame(width: 64, height: 64)
        }
        .buttonStyle(.glass)
        .clipShape(Circle())
    }
}

/// Round-start helper: darkens the card and shows a pulsing touch point. One tap dismisses it.
struct TapHint: View {
    let dismiss: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Measured on device: the ring sits on the finger pad at this offset from the glyph's top-most pixels.
    private let ringOffset = CGPoint(x: 6, y: 8)

    var body: some View {
        RoundedRectangle(cornerRadius: 24, style: .continuous)
            .fill(.black.opacity(0.55))
            .overlay {
                VStack(spacing: 18) {
                    TappingHand(animated: !reduceMotion, ringOffset: ringOffset)
                        .frame(width: 110, height: 110)
                    Text("Tap to see more details")
                        .font(.headline)
                        .foregroundStyle(.white)
                }
            }
            .contentShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
            .onTapGesture(perform: dismiss)
            .accessibilityAddTraits(.isButton)
            .accessibilityLabel("Tap to see more details. Tap to start.")
    }
}

/// A hand with a pointing index finger that taps: presses down, a ripple spreads from the fingertip, lifts.
struct TappingHand: View {
    var animated = true
    var ringOffset: CGPoint = .zero

    var body: some View {
        Group {
            if animated {
                PhaseAnimator([false, true]) { pressed in
                    hand(pressed: pressed)
                } animation: { pressed in
                    pressed ? .easeIn(duration: 0.28) : .easeOut(duration: 0.55).delay(0.35)
                }
            } else {
                hand(pressed: false)
            }
        }
    }

    private static let art = SymbolArt(name: "hand.point.up.left.fill", pointSize: 72)

    private func hand(pressed: Bool) -> some View {
        // The hand is drawn at its native size and the fingertip is measured from the glyph's pixels,
        // so the ring is centred exactly on the index finger.
        let art = Self.art
        return ZStack(alignment: .topLeading) {
            Image(uiImage: art.image)
                .renderingMode(.template)
                .foregroundStyle(.white)
                .shadow(color: .black.opacity(0.4), radius: 8, y: 6)
                .offset(x: pressed ? 1 : 0, y: pressed ? 7 : 0)
            Circle()
                .stroke(.white.opacity(0.9), lineWidth: 2)
                .frame(width: 28, height: 28)
                .scaleEffect(pressed ? 0.5 : 2.3)
                .opacity(pressed ? 0.9 : 0)
                .position(x: art.fingertip.x + ringOffset.x + (pressed ? 1 : 0),
                          y: art.fingertip.y + ringOffset.y + (pressed ? 7 : 0))
        }
        .frame(width: art.image.size.width, height: art.image.size.height)
        .padding(.top, 20)
    }
}

/// An SF Symbol rendered to a bitmap, plus the point of its top-most opaque pixels (the "tip" of a
/// pointing hand), in the image's point coordinates.
struct SymbolArt {
    let image: UIImage
    let fingertip: CGPoint

    init(name: String, pointSize: CGFloat) {
        let config = UIImage.SymbolConfiguration(pointSize: pointSize, weight: .regular)
        let img = UIImage(systemName: name, withConfiguration: config) ?? UIImage()
        image = img
        fingertip = SymbolArt.topmostOpaquePoint(in: img) ?? CGPoint(x: img.size.width * 0.25, y: 0)
    }

    private static func topmostOpaquePoint(in img: UIImage) -> CGPoint? {
        guard let cg = img.cgImage else { return nil }
        let w = cg.width, h = cg.height
        var data = [UInt8](repeating: 0, count: w * h)
        guard let ctx = CGContext(data: &data, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w,
                                  space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)
        else { return nil }
        ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
        // Scan from the top; average the x of opaque pixels over the first few opaque rows.
        var xs: [Int] = []
        var rowsFound = 0
        for y in 0..<h {
            let row = y   // bitmap memory is top row first
            var any = false
            for x in 0..<w where data[row * w + x] > 96 {
                xs.append(x); any = true
            }
            if any { rowsFound += 1 }
            if rowsFound == 3 { 
                let scale = img.scale
                return CGPoint(x: CGFloat(xs.reduce(0, +)) / CGFloat(xs.count) / scale, y: CGFloat(y) / scale + 2)
            }
        }
        return nil
    }
}
