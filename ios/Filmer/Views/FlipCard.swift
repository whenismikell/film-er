import SwiftUI

/// A two-faced card. The face is chosen from the *animated* angle, so the card is opaque at every
/// frame of the flip and nothing behind it shows through at the midpoint.
struct FlipCard<Front: View, Back: View>: View, Animatable {
    var angle: Double
    let front: Front
    let back: Back

    init(angle: Double, @ViewBuilder front: () -> Front, @ViewBuilder back: () -> Back) {
        self.angle = angle
        self.front = front()
        self.back = back()
    }

    nonisolated var animatableData: Double {
        get { angle }
        set { angle = newValue }
    }

    var body: some View {
        ZStack {
            if angle < 90 {
                front
            } else {
                back.rotation3DEffect(.degrees(180), axis: (0, 1, 0))
            }
        }
        .rotation3DEffect(.degrees(angle), axis: (0, 1, 0), perspective: 0.6)
    }
}
