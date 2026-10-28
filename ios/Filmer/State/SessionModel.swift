import Foundation
import Observation

/// One film-er session: seed → swiping → showdown → pick (docs/README.md §2 state machine).
@MainActor @Observable
final class SessionModel {
    enum Phase: Equatable {
        case seed
        case starting(SearchHit)
        case swiping
        case showdown
        case pick(Card)
    }

    static let streakNudge = 20   // ADR-0011

    private(set) var phase: Phase = .seed
    private(set) var session: SessionState?
    private(set) var queue: [Card] = []
    private(set) var seen: [Int: Card] = [:]
    private(set) var shortlistCount = 0
    private(set) var rejectStreak = 0
    var error: String?

    // Showdown (ADR-0006, winner stays)
    private(set) var champion: Card?
    private(set) var challengers: [Card] = []
    private(set) var eliminated: [Card] = []
    private(set) var duels: [Duel] = []

    private var judged = Set<Int>()
    private var chain: Task<Void, Never>?
    private let settings: Settings

    init(settings: Settings) { self.settings = settings }

    var target: Int { session?.target ?? settings.target }
    var canFinishEarly: Bool { phase == .swiping && shortlistCount >= 1 }
    var showStreakNudge: Bool { phase == .swiping && rejectStreak >= Self.streakNudge && shortlistCount >= 1 }
    var totalDuels: Int { max(0, (session?.shortlist.count ?? 0) - 1) }

    // MARK: seed

    func start(seed: SearchHit) {
        phase = .starting(seed)
        error = nil
        Task {
            do {
                let resp = try await settings.client.createSession(
                    seed: seed.tmdbId, target: settings.target, region: settings.region, installID: settings.installID)
                apply(resp)
                phase = .swiping
                // Warm the image cache for the next cards in the background.
                let urls = resp.cards.dropFirst().prefix(3).compactMap(\.poster)
                Task.detached(priority: .utility) { await Self.prefetch(urls, timeout: 5) }
            } catch {
                self.error = error.localizedDescription
                phase = .seed
            }
        }
    }

    /// Downloads into the shared URL cache, which AsyncImage reads from.
    private static func prefetch(_ urls: [URL], timeout: TimeInterval) async {
        await withTaskGroup(of: Void.self) { group in
            for url in urls {
                group.addTask {
                    var req = URLRequest(url: url)
                    req.cachePolicy = .returnCacheDataElseLoad
                    req.timeoutInterval = timeout
                    _ = try? await URLSession.shared.data(for: req)
                }
            }
        }
    }

    func reset() {
        chain?.cancel()
        chain = nil
        phase = .seed
        session = nil
        queue = []
        seen = [:]
        judged = []
        shortlistCount = 0
        rejectStreak = 0
        champion = nil
        challengers = []
        eliminated = []
        duels = []
    }

    // MARK: swiping

    func swipe(_ card: Card, _ verdict: Verdict) {
        guard phase == .swiping, let sid = session?.id, !judged.contains(card.id) else { return }
        judged.insert(card.id)
        queue.removeAll { $0.id == card.id }
        if verdict == .right {
            shortlistCount += 1
            rejectStreak = 0
        } else {
            rejectStreak += 1
        }
        // Verdicts are posted strictly in order so the server's trace matches the user's (ADR-0025).
        let previous = chain
        let client = settings.client
        chain = Task { [weak self] in
            await previous?.value
            do {
                let resp = try await client.verdict(session: sid, tmdbId: card.id, verdict: verdict)
                self?.apply(resp)
            } catch {
                self?.error = error.localizedDescription
            }
        }
    }

    func finishEarly() {
        guard let sid = session?.id, canFinishEarly else { return }
        let previous = chain
        let client = settings.client
        chain = Task { [weak self] in
            await previous?.value
            do {
                let resp = try await client.finish(session: sid)
                self?.apply(resp)
            } catch {
                self?.error = error.localizedDescription
            }
        }
    }

    private func apply(_ resp: SessionResponse) {
        session = resp.session
        for c in resp.cards { seen[c.id] = c }
        seen[resp.session.seed.id] = resp.session.seed
        // The server may not have seen our most recent swipes yet; never resurrect a judged card.
        let incoming = resp.cards.filter { !judged.contains($0.id) }
        let existing = Set(queue.map(\.id))
        queue.append(contentsOf: incoming.filter { !existing.contains($0.id) })
        shortlistCount = max(shortlistCount, resp.session.shortlistCount)

        switch resp.session.status {
        case .swiping:
            break
        case .showdown:
            if phase == .swiping { beginShowdown(ids: resp.session.shortlist) }
        case .done:
            if let pickId = resp.session.pick, let card = seen[pickId] {
                finish(with: card)
            }
        }
    }

    // MARK: showdown

    private func beginShowdown(ids: [Int]) {
        let films = ids.compactMap { seen[$0] }.shuffled()   // ADR-0006: order must not be swipe order
        guard films.count >= 2 else {
            if let only = films.first { finish(with: only) }
            return
        }
        champion = films[0]
        challengers = Array(films.dropFirst())
        eliminated = []
        duels = []
        queue = []
        phase = .showdown
    }

    func choose(_ winner: Card) {
        guard phase == .showdown, let champ = champion, let challenger = challengers.first else { return }
        let loser = winner.id == champ.id ? challenger : champ
        duels.append(Duel(winner: winner.id, loser: loser.id))
        eliminated.append(loser)
        champion = winner
        challengers.removeFirst()
        if challengers.isEmpty, let sid = session?.id {
            let client = settings.client
            let duels = self.duels
            Task { [weak self] in
                do {
                    let resp = try await client.showdown(session: sid, duels: duels, pick: winner.id)
                    self?.apply(resp)
                } catch {
                    self?.error = error.localizedDescription
                    self?.finish(with: winner)   // the user still gets their film tonight
                }
            }
        }
    }

    private func finish(with card: Card) {
        if case .pick = phase { return }
        phase = .pick(card)
    }

    // MARK: feedback

    func sendFeedback(stars: Int, text: String) async {
        guard let sid = session?.id else { return }
        try? await settings.client.feedback(session: sid, stars: stars, text: text.isEmpty ? nil : text)
    }
}
