import Foundation

// Mirrors api/filmer_api/models.py. Decoded with .convertFromSnakeCase.

struct Provider: Codable, Hashable, Identifiable, Sendable {
    let id: Int
    let name: String
    let logo: URL?
}

struct Card: Codable, Hashable, Identifiable, Sendable {
    var id: Int { tmdbId }
    let tmdbId: Int
    let title: String
    let originalTitle: String?
    let originalLanguage: String?
    let year: Int?
    let runtime: Int?
    let voteAverage: Double?
    let poster: URL?
    let backdrop: URL?
    let overview: String
    let tagline: String
    let genres: [String]
    let directors: [String]
    let cast: [String]
    let providers: [String: [Provider]]

    /// Streaming services first, then rent/buy, de-duplicated by provider name.
    var providerSummary: [(kind: String, providers: [Provider])] {
        let order = ["flatrate", "free", "ads", "rent", "buy"]
        var seen = Set<String>()
        return order.compactMap { kind in
            guard let list = providers[kind] else { return nil }
            let fresh = list.filter { seen.insert($0.name).inserted }
            return fresh.isEmpty ? nil : (kind, fresh)
        }
    }

    var runtimeText: String? {
        guard let runtime, runtime > 0 else { return nil }
        return "\(runtime / 60)h \(runtime % 60)m"
    }
}

struct SearchHit: Codable, Hashable, Identifiable, Sendable {
    var id: Int { tmdbId }
    let tmdbId: Int
    let title: String
    let year: Int?
    let poster: URL?
}

enum SessionStatus: String, Codable, Sendable {
    case swiping, showdown, done
}

struct SessionState: Codable, Hashable, Sendable {
    let id: UUID
    let seed: Card
    let target: Int
    let region: String
    let status: SessionStatus
    let shortlist: [Int]
    let shortlistCount: Int
    let rejectStreak: Int
    let swipes: Int
    let pick: Int?
}

struct SessionResponse: Codable, Sendable {
    let session: SessionState
    let cards: [Card]
}

enum Verdict: String, Codable, Sendable {
    case left, right
}

struct Duel: Codable, Hashable, Sendable {
    let winner: Int
    let loser: Int
}

func kindLabel(_ kind: String) -> String {
    switch kind {
    case "flatrate": "Stream"
    case "free": "Free"
    case "ads": "Free with ads"
    case "rent": "Rent"
    case "buy": "Buy"
    default: kind.capitalized
    }
}
