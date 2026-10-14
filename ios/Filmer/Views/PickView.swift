import SwiftUI

/// Tonight's film. Shows where to watch (ADR-0008) and, every third session, asks for feedback (ADR-0010).
struct PickView: View {
    let card: Card
    @Environment(SessionModel.self) private var model
    @Environment(Settings.self) private var settings
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var askFeedback = false
    @State private var counted = false
    @State private var confetti = false

    var body: some View {
        GeometryReader { geo in
        ZStack(alignment: .top) {
        // Fixed ambient header, anchored to the screen top and extended far above it, so the status-bar
        // area is covered from the very first frame of the entrance, before the layout settles.
        AmbientBackdrop(url: card.poster, overscroll: 400)
            .frame(height: geo.safeAreaInsets.top + 520)
            .ignoresSafeArea(edges: .top)
        ScrollView {
            VStack(spacing: 20) {
                // Ambient header: the poster, with a blurred copy of itself filling everything above it,
                // up to and including the status-bar area (the scroll view extends under it).
                VStack(spacing: 20) {
                    Text("Tonight")
                        .font(.footnote.weight(.semibold))
                        .textCase(.uppercase)
                        .foregroundStyle(.white.opacity(0.85))
                        .padding(.top, geo.safeAreaInsets.top + 24)
                    PosterView(url: card.poster, cornerRadius: 28)
                        .frame(maxWidth: 280)
                        .shadow(color: .black.opacity(0.35), radius: 24, y: 14)
                        .padding(.horizontal, 20)
                }
                .frame(maxWidth: .infinity)

                VStack(spacing: 6) {
                    Text(card.year.map { "\(card.title) (\($0))" } ?? card.title)
                        .font(.largeTitle.weight(.bold)).multilineTextAlignment(.center)
                    HStack(spacing: 8) {
                        if let r = card.runtimeText { Text(r) }
                        if !card.directors.isEmpty { Text("·"); Text(card.directors.joined(separator: ", ")) }
                    }
                    .font(.subheadline).foregroundStyle(.secondary)
                }
                .padding(.horizontal, 24)

                if !card.overview.isEmpty {
                    Text(card.overview)
                        .font(.body)
                        .foregroundStyle(.secondary)
                        .padding(.horizontal, 24)
                }

                VStack(alignment: .leading, spacing: 14) {
                    if !card.directors.isEmpty {
                        credit("Directed by", card.directors.joined(separator: ", "))
                    }
                    if !card.cast.isEmpty {
                        credit("Starring", card.cast.joined(separator: ", "))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 24)

                if card.providerSummary.isEmpty {
                    Text("No streaming info for \(settings.region) right now.")
                        .font(.footnote).foregroundStyle(.secondary)
                } else {
                    ProviderPills(card: card, region: settings.region, showHeaders: false)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, 24)
                }

                Button {
                    model.reset()
                } label: {
                    Text("Start again")
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                }
                .buttonStyle(.glassProminent)
                .padding(.horizontal, 20)
                .padding(.top, 8)
                .padding(.bottom, 32)
            }
        }
        .ignoresSafeArea(edges: .top)
        }
        }
        .background(Color(.systemBackground))
        .overlay {
            if confetti {
                ConfettiView(duration: 2)
                    .ignoresSafeArea()
                    .allowsHitTesting(false)
                    .transition(.asymmetric(insertion: .identity, removal: .opacity))
            }
        }
        .sensoryFeedback(.success, trigger: card.id)
        .onAppear {
            guard !counted else { return }
            counted = true
            if !reduceMotion {
                confetti = true
                Task {
                    try? await Task.sleep(for: .seconds(11))   // emission 3 s + fall time, then remove the layer
                    withAnimation { confetti = false }
                }
            }
            if settings.recordCompletedSession() {
                askFeedback = true
            }
        }
        .sheet(isPresented: $askFeedback) {
            FeedbackSheet()
                .presentationDetents([.medium])
        }
    }
}

/// Blurred, darkened copy of the poster that fades out at its bottom edge into the page background.
struct AmbientBackdrop: View {
    let url: URL?
    var overscroll: CGFloat = 0

    var body: some View {
        GeometryReader { geo in
            AsyncImage(url: url, transaction: Transaction(animation: .easeOut(duration: 0.4))) { phase in
                if case .success(let image) = phase {
                    image.resizable().scaledToFill()
                        .frame(width: geo.size.width, height: geo.size.height)
                        .clipped()
                        .blur(radius: 48)
                        .overlay(Color.black.opacity(0.28))
                        .mask {
                            let fadeStart = max(0, (geo.size.height - 90) / geo.size.height)
                            LinearGradient(stops: [
                                .init(color: .black, location: 0),
                                .init(color: .black, location: fadeStart),
                                .init(color: .clear, location: 1),
                            ], startPoint: .top, endPoint: .bottom)
                        }
                } else {
                    Color.clear
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
        .padding(.top, -overscroll)
        .allowsHitTesting(false)
    }
}

private func credit(_ label: String, _ value: String) -> some View {
    VStack(alignment: .leading, spacing: 2) {
        Text(label.uppercased()).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
        Text(value).font(.subheadline)
    }
}

struct FeedbackSheet: View {
    @Environment(SessionModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var stars = 0
    @State private var text = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("How good were tonight's suggestions?") {
                    HStack(spacing: 12) {
                        ForEach(1...5, id: \.self) { i in
                            Button { stars = i } label: {
                                Image(systemName: i <= stars ? "star.fill" : "star")
                                    .font(.title2)
                                    .foregroundStyle(i <= stars ? Color.yellow : Color.secondary)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .sensoryFeedback(.selection, trigger: stars)
                }
                Section("Anything that felt off? (optional)") {
                    TextField("e.g. too many action films, wanted slower ones", text: $text, axis: .vertical)
                        .lineLimit(3...6)
                }
            }
            .navigationTitle("Quick feedback")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Skip") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Send") {
                        let s = stars, t = text
                        Task { await model.sendFeedback(stars: s, text: t) }
                        dismiss()
                    }
                    .disabled(stars == 0)
                }
            }
        }
    }
}
