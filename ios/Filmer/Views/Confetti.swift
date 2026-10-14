import SwiftUI
import UIKit

/// Confetti dropping from the top edge, simulated in a SwiftUI canvas: starts the instant it appears,
/// random every run, and immune to layer re-hosting during the screen's entrance animation.
struct ConfettiView: View {
    var duration: TimeInterval = 2          // how long new pieces keep spawning
    var count: Int = 110

    private struct Piece {
        let spawn: Double      // seconds after start
        let x: Double          // 0...1 of width
        let vx: Double         // points/s drift
        let vy: Double         // initial downward speed
        let sway: Double       // horizontal sway amplitude
        let swayFreq: Double
        let spin: Double       // rad/s
        let phase: Double
        let size: CGSize
        let color: Color
        let round: Bool
        let life: Double
    }

    private static let palette: [Color] = [
        Color(red: 0.98, green: 0.36, blue: 0.30), Color(red: 1.0, green: 0.80, blue: 0.20),
        Color(red: 0.40, green: 0.80, blue: 0.95), Color(red: 0.98, green: 0.55, blue: 0.75),
        Color(red: 0.55, green: 0.90, blue: 0.60), .white,
    ]

    // Initial values are fixed per view identity, so they are in place for the very first frame.
    @State private var pieces: [Piece] = ConfettiView.makePieces(count: 110, duration: 2)
    @State private var start = Date()

    var body: some View {
        // Particles live in screen space. The canvas's own top edge can move during the host screen's
        // entrance (it grows into the status-bar area a frame or two in); subtracting that offset keeps the
        // confetti exactly where it is while the layout settles.
        GeometryReader { geo in
            let top = geo.frame(in: .global).minY
            let screenHeight = UIScreen.main.bounds.height
            TimelineView(.animation) { timeline in
                let t = timeline.date.timeIntervalSince(start)
                // Synchronous: asynchronous rendering can present frames out of order under load, which
                // shows as a left-right twitch while the host screen is still animating in.
                Canvas(rendersAsynchronously: false) { ctx, size in
                for p in pieces {
                    let age = t - p.spawn
                    guard age >= 0, age < p.life else { continue }
                    let g = 420.0
                    let yScreen = -14 + p.vy * age + 0.5 * g * age * age * 0.35
                    guard yScreen < screenHeight + 20 else { continue }
                    let y = yScreen - top
                    let x = p.x * size.width + p.vx * age + sin(age * p.swayFreq + p.phase) * p.sway
                    let alpha = age > p.life - 1 ? max(0, p.life - age) : 1
                    var piece = ctx
                    piece.opacity = alpha
                    piece.translateBy(x: x, y: y)
                    piece.rotate(by: .radians(p.phase + p.spin * age))
                    // A tumbling card looks thinner as it turns: scale width by |cos|.
                    let w = p.size.width * max(0.15, abs(cos(age * p.spin * 0.7 + p.phase)))
                    let rect = CGRect(x: -w / 2, y: -p.size.height / 2, width: w, height: p.size.height)
                    if p.round {
                        piece.fill(Path(ellipseIn: rect), with: .color(p.color))
                    } else {
                        piece.fill(Path(rect), with: .color(p.color))
                    }
                }
                }
            }
        }
        .allowsHitTesting(false)
    }

    private static func makePieces(count: Int, duration: Double) -> [Piece] {
            var rng = SystemRandomNumberGenerator()
            return (0..<count).map { _ in
                Piece(
                    spawn: Double.random(in: 0...duration, using: &rng),
                    x: Double.random(in: -0.02...1.02, using: &rng),
                    vx: Double.random(in: -30...30, using: &rng),
                    vy: Double.random(in: 60...160, using: &rng),
                    sway: Double.random(in: 8...30, using: &rng),
                    swayFreq: Double.random(in: 1.5...3.5, using: &rng),
                    spin: Double.random(in: -6...6, using: &rng),
                    phase: Double.random(in: 0...(2 * .pi), using: &rng),
                    size: Bool.random(using: &rng) ? CGSize(width: 10, height: 6) : CGSize(width: 7, height: 7),
                    color: Self.palette.randomElement(using: &rng)!,
                    round: Int.random(in: 0..<3, using: &rng) == 0,
                    life: Double.random(in: 4.5...7, using: &rng)
                )
            }
    }
}

/// A one-shot burst of small white shards from the centre, for impacts.
struct ShardBurstView: UIViewRepresentable {
    var delay: TimeInterval = 0

    func makeUIView(context: Context) -> ShardBurstUIView {
        let v = ShardBurstUIView()
        v.isUserInteractionEnabled = false
        v.delay = delay
        return v
    }

    func updateUIView(_ uiView: ShardBurstUIView, context: Context) {}
}

final class ShardBurstUIView: UIView {
    var delay: TimeInterval = 0
    private var started = false

    override class var layerClass: AnyClass { CAEmitterLayer.self }
    private var emitter: CAEmitterLayer { layer as! CAEmitterLayer }

    override func layoutSubviews() {
        super.layoutSubviews()
        emitter.emitterShape = .point
        emitter.emitterPosition = CGPoint(x: bounds.midX, y: bounds.midY)
        emitter.renderMode = .additive
        if !started, bounds.width > 0 {
            started = true
            emitter.birthRate = 0
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in self?.fire() }
        }
    }

    private func fire() {
        let sizes: [CGSize] = [CGSize(width: 3, height: 3), CGSize(width: 6, height: 2), CGSize(width: 9, height: 3), CGSize(width: 5, height: 5)]
        emitter.emitterCells = sizes.map { size in
            let c = CAEmitterCell()
            c.contents = UIGraphicsImageRenderer(size: size).image { ctx in
                UIColor.white.setFill(); ctx.fill(CGRect(origin: .zero, size: size))
            }.cgImage
            c.birthRate = 18
            c.lifetime = 4
            c.lifetimeRange = 0
            c.velocity = 260
            c.velocityRange = 140
            c.emissionRange = .pi * 2
            c.yAcceleration = 420
            c.spin = 4
            c.spinRange = 6
            c.scale = 1
            c.scaleRange = 0.5
            c.alphaSpeed = 0
            return c
        }
        emitter.seed = UInt32.random(in: 1...UInt32.max)
        emitter.beginTime = CACurrentMediaTime()
        emitter.birthRate = 1
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in self?.emitter.birthRate = 0 }
    }
}
