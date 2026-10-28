import Foundation

private struct Detail: Decodable { let detail: String? }

struct APIError: LocalizedError, Sendable {
    let status: Int
    let message: String
    var errorDescription: String? { message }
}

/// Thin async client for the film-er backend (ADR-0025). Stateless; safe to copy.
struct APIClient: Sendable {
    var baseURL: URL

    private static let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.keyDecodingStrategy = .convertFromSnakeCase
        return d
    }()

    private static let session: URLSession = {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 20
        config.urlCache = URLCache(memoryCapacity: 64 << 20, diskCapacity: 512 << 20)
        return URLSession(configuration: config)
    }()

    struct Region: Decodable, Sendable { let region: String; let films: Int }

    func regions() async throws -> [Region] {
        try await get(baseURL.appending(path: "regions"))
    }

    func search(_ query: String) async throws -> [SearchHit] {
        var comps = URLComponents(url: baseURL.appending(path: "search"), resolvingAgainstBaseURL: false)!
        comps.queryItems = [URLQueryItem(name: "q", value: query), URLQueryItem(name: "limit", value: "12")]
        return try await get(comps.url!)
    }

    func createSession(seed: Int, target: Int, region: String, installID: UUID) async throws -> SessionResponse {
        try await post(baseURL.appending(path: "sessions"), body: [
            "seed_tmdb_id": seed, "target": target, "region": region, "install_id": installID.uuidString,
        ])
    }

    func verdict(session: UUID, tmdbId: Int, verdict: Verdict) async throws -> SessionResponse {
        try await post(baseURL.appending(path: "sessions/\(session.uuidString)/verdicts"),
                       body: ["tmdb_id": tmdbId, "verdict": verdict.rawValue])
    }

    func finish(session: UUID) async throws -> SessionResponse {
        try await post(baseURL.appending(path: "sessions/\(session.uuidString)/finish"), body: [:])
    }

    func showdown(session: UUID, duels: [Duel], pick: Int) async throws -> SessionResponse {
        try await post(baseURL.appending(path: "sessions/\(session.uuidString)/showdown"), body: [
            "duels": duels.map { ["winner": $0.winner, "loser": $0.loser] }, "pick": pick,
        ])
    }

    func feedback(session: UUID, stars: Int, text: String?) async throws {
        struct OK: Decodable { let ok: Bool }
        var body: [String: any Sendable] = ["stars": stars]
        if let text { body["text"] = text }
        let _: OK = try await post(baseURL.appending(path: "sessions/\(session.uuidString)/feedback"), body: body)
    }

    // MARK: - plumbing

    private func get<T: Decodable>(_ url: URL) async throws -> T {
        try await send(URLRequest(url: url))
    }

    private func post<T: Decodable>(_ url: URL, body: [String: any Sendable]) async throws -> T {
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject: body as [String: Any])
        return try await send(req)
    }

    private func send<T: Decodable>(_ req: URLRequest) async throws -> T {
        let (data, resp) = try await Self.session.data(for: req)
        let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
        #if DEBUG
        print("API \(req.httpMethod ?? "GET") \(req.url?.path ?? "?") -> \(status)")
        #endif
        guard (200..<300).contains(status) else {
            let message = (try? Self.decoder.decode(Detail.self, from: data))?.detail ?? "Server returned \(status)"
            throw APIError(status: status, message: message)
        }
        return try Self.decoder.decode(T.self, from: data)
    }
}
