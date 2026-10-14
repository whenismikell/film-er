import SwiftUI

/// Pick the one seed film (ADR-0015). Custom header: morphing title, search and settings icons on the same
/// line, a thin rule below. The search field appears on demand.
struct SeedSearchView: View {
    @Environment(SessionModel.self) private var model
    @Environment(Settings.self) private var settings
    @State private var query = ""
    @State private var hits: [SearchHit] = []
    @State private var searching = false
    @State private var showSettings = false
    @State private var searchOpen = false
    @FocusState private var searchFocused: Bool
    @State private var title = SeedSearchView.hasMorphed ? "film—er" : "film"
    static var hasMorphed = false

    /// The system large-title face: 34 pt bold, scaled with Dynamic Type.
    static var largeTitleFont: UIFont {
        let base = UIFont.preferredFont(forTextStyle: .largeTitle)
        let desc = base.fontDescriptor.withSymbolicTraits(.traitBold) ?? base.fontDescriptor
        return UIFont(descriptor: desc, size: base.pointSize)
    }

    var body: some View {
        VStack(spacing: 0) {
            header
            Rectangle()
                .fill(Color.primary.opacity(0.12))
                .frame(height: 1)
                .padding(.top, 10)

            intro
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(Color(.systemBackground))
        .overlay {
            // The field slides down over the page, which blurs behind it; results list under the field.
            if searchOpen {
                searchOverlay
                    .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .animation(.spring(duration: 0.19, bounce: 0), value: searchOpen)
        .animation(.spring(duration: 0.35, bounce: 0.1), value: hits.isEmpty)
        .task(id: query) {
            let q = query.trimmingCharacters(in: .whitespaces)
            guard !q.isEmpty else { hits = []; return }
            searching = true
            defer { searching = false }
            try? await Task.sleep(for: .milliseconds(250))
            guard !Task.isCancelled else { return }
            do {
                hits = try await settings.client.search(q)
            } catch is CancellationError {
                return
            } catch {
                if !Task.isCancelled { model.error = "Search failed: \(error.localizedDescription)" }
            }
        }
        .sheet(isPresented: $showSettings) { SettingsView() }
        .task {
            guard !Self.hasMorphed else { return }
            try? await Task.sleep(for: .milliseconds(2500))
            guard !Task.isCancelled else { return }
            title = "film—er"
            Self.hasMorphed = true
        }
    }

    private var header: some View {
        HStack(alignment: .center, spacing: 18) {
            TextMorph(text: title, uiFont: Self.largeTitleFont)
            Spacer(minLength: 8)
            Button { openSearch() } label: {
                Image(systemName: "magnifyingglass")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(.primary)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Search for a film")
            Button { showSettings = true } label: {
                Image(systemName: "gearshape")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(.primary)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Settings")
        }
        .padding(.horizontal, 20)
        .padding(.top, 12)
    }

    private var searchOverlay: some View {
        VStack(spacing: 0) {
            // The field sits on a progressive blur that fades out just below it; the page shows through.
            searchField
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 14)
                .background {
                    Rectangle()
                        .fill(.ultraThinMaterial)
                        .mask {
                            LinearGradient(stops: [
                                .init(color: .black, location: 0),
                                .init(color: .black, location: 0.7),
                                .init(color: .clear, location: 1),
                            ], startPoint: .top, endPoint: .bottom)
                        }
                        .padding(.bottom, -28)
                        .ignoresSafeArea(edges: .top)
                }
            let q = query.trimmingCharacters(in: .whitespaces)
            if !q.isEmpty, !hits.isEmpty {
                // Solid results surface that runs all the way to the bottom of the viewport.
                results
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    .background(Color(.systemBackground).ignoresSafeArea(edges: .bottom))
                    .transition(.opacity)
            } else if !q.isEmpty, !searching {
                Text("No results for “\(q)”")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .padding(.top, 24)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    .background(Color(.systemBackground).ignoresSafeArea(edges: .bottom))
                    .transition(.opacity)
            } else {
                Color.clear
                    .contentShape(Rectangle())
                    .onTapGesture { closeSearch() }
            }
        }
    }

    private var searchField: some View {
        HStack(spacing: 10) {
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                TextField("A film you love", text: $query)
                    .focused($searchFocused)
                    .textInputAutocapitalization(.words)
                    .autocorrectionDisabled()
                    .submitLabel(.search)
                if !query.isEmpty {
                    Button { query = "" } label: {
                        Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
            .glassEffect(in: .capsule)
            Button("Cancel") { closeSearch() }
                .font(.body)
        }
    }

    private func closeSearch() {
        query = ""
        hits = []
        searchFocused = false
        searchOpen = false
    }

    private var results: some View {
        List(hits.prefix(8)) { hit in
            Button {
                searchFocused = false
                UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
                model.start(seed: hit)
            } label: {
                HStack(spacing: 14) {
                    PosterView(url: hit.poster, cornerRadius: 8).frame(width: 44)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(hit.title).font(.body.weight(.medium)).foregroundStyle(.primary)
                        if let y = hit.year { Text(String(y)).font(.subheadline).foregroundStyle(.secondary) }
                    }
                    Spacer()
                    if model.phase == .starting(hit) {
                        ProgressView().controlSize(.small)
                    } else {
                        Image(systemName: "arrow.right")
                            .font(.title3.weight(.semibold))
                            .foregroundStyle(.tint)
                    }
                }
                .padding(.vertical, 15)   // the list's default 11 pt inset plus the 4 pt the rows always had
                .padding(.horizontal, 20)
            }
            .disabled(model.phase != .seed)
            // Row content owns its own margins so the separator can run from screen edge to screen edge.
            .listRowInsets(EdgeInsets())
            .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
            .alignmentGuide(.listRowSeparatorTrailing) { d in d.width }
        }
        .listStyle(.plain)
        .scrollContentBackground(.hidden)
        .scrollDismissesKeyboard(.immediately)
    }

    private var intro: some View {
        VStack(spacing: 16) {
            Spacer()
            Image(systemName: "film.stack")
                .font(.system(size: 56, weight: .light))
                .foregroundStyle(.tint)
            Text("Start with a film you love.")
                .font(.title2.weight(.semibold))
            Text("Swipe through films with the same vibe until you have \(settings.target) you'd watch. Then pick tonight's.")
                .font(.body)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 32)
            Button { openSearch() } label: {
                Label("Choose a film", systemImage: "magnifyingglass")
                    .font(.body.weight(.semibold))
                    .padding(.horizontal, 20).padding(.vertical, 12)
                    .foregroundStyle(.tint)
                    .overlay(Capsule().strokeBorder(Color.accentColor, lineWidth: 1.5))
                    .contentShape(Capsule())
            }
            .buttonStyle(.plain)
            .padding(.top, 8)
            Spacer()
            Spacer()
        }
    }

    private func openSearch() {
        searchOpen = true
        Task {
            try? await Task.sleep(for: .milliseconds(80))
            searchFocused = true
        }
    }
}
