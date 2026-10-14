import SwiftUI

@main
struct FilmerApp: App {
    @State private var settings: Settings
    @State private var model: SessionModel

    init() {
        let s = Settings()
        _settings = State(initialValue: s)
        _model = State(initialValue: SessionModel(settings: s))
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(settings)
                .environment(model)
        }
    }
}

struct RootView: View {
    @Environment(SessionModel.self) private var model

    var body: some View {
        ZStack {
            switch model.phase {
            case .seed, .starting:
                SeedSearchView()
                    .transition(.opacity)
            case .swiping:
                SwipeView()
                    .transition(.opacity.combined(with: .scale(scale: 0.98)))
            case .showdown:
                ShowdownView()
                    .transition(.opacity)
            case .pick(let card):
                PickView(card: card)
                    .transition(.opacity)
            }
        }
        .animation(.smooth(duration: 0.45), value: model.phase)
        .alert("Something went wrong", isPresented: Binding(
            get: { model.error != nil },
            set: { if !$0 { model.error = nil } }
        )) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(model.error ?? "")
        }
    }
}
