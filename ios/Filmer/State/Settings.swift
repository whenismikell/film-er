import Foundation
import Observation

/// User settings (ADR-0007 target, ADR-0012 region) persisted in UserDefaults.
@MainActor @Observable
final class Settings {
    static let targets = [15, 30, 50, 100]
    static let quickRegions = ["CY", "GR", "US", "GB", "DE", "FR"]

    /// Backend on the Hetzner server (ADR-0018). Plain HTTP by IP during development; HTTPS once it has a domain.
    static let defaultAPIBase = "http://2.28.114.134:8010"

    var target: Int { didSet { defaults.set(target, forKey: "target") } }
    var region: String { didSet { defaults.set(region, forKey: "region") } }
    var apiBase: String { didSet { defaults.set(apiBase, forKey: "apiBase") } }
    var showHelpers: Bool { didSet { defaults.set(showHelpers, forKey: "showHelpers") } }
    /// Country codes the backend has availability for; refreshed from the server, cached between launches.
    private(set) var availableRegions: [String] { didSet { defaults.set(availableRegions, forKey: "availableRegions") } }
    private(set) var completedSessions: Int { didSet { defaults.set(completedSessions, forKey: "completedSessions") } }
    let installID: UUID

    private let defaults = UserDefaults.standard

    init() {
        let stored = defaults.integer(forKey: "target")
        target = Settings.targets.contains(stored) ? stored : 30
        region = defaults.string(forKey: "region") ?? (Locale.current.region?.identifier ?? "US")
        apiBase = defaults.string(forKey: "apiBase") ?? Settings.defaultAPIBase
        showHelpers = defaults.object(forKey: "showHelpers") as? Bool ?? true
        availableRegions = defaults.stringArray(forKey: "availableRegions") ?? Settings.quickRegions
        completedSessions = defaults.integer(forKey: "completedSessions")
        if let s = defaults.string(forKey: "installID"), let id = UUID(uuidString: s) {
            installID = id
        } else {
            installID = UUID()
            defaults.set(installID.uuidString, forKey: "installID")
        }
    }

    var client: APIClient {
        APIClient(baseURL: URL(string: apiBase) ?? URL(string: "http://127.0.0.1:8000")!)
    }

    func refreshRegions() async {
        if let list = try? await client.regions().map(\.region), !list.isEmpty {
            availableRegions = list
        }
    }

    static func regionName(_ code: String) -> String {
        Locale.current.localizedString(forRegionCode: code) ?? code
    }

    /// ADR-0010: ask for feedback on every third completed session.
    func recordCompletedSession() -> Bool {
        completedSessions += 1
        return completedSessions % 3 == 0
    }
}
