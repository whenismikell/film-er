import Foundation
import Observation

/// User settings (ADR-0007 target, ADR-0012 region) persisted in UserDefaults.
@MainActor @Observable
final class Settings {
    static let targets = [15, 30, 50, 100]
    static let quickRegions = ["CY", "GR", "US", "GB", "DE", "FR"]

    /// Backend on the Hetzner server (ADR-0018), behind the site's HTTPS proxy (ADR-0027).
    static let defaultAPIBase = "https://film-er.michalismikellis.dev/api"
    /// The plain-HTTP address used before the backend had HTTPS; an install that saved it moves to the default.
    static let retiredAPIBases: Set<String> = ["http://2.28.114.134:8010"]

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
        let savedBase = defaults.string(forKey: "apiBase")
        if let savedBase, Settings.retiredAPIBases.contains(savedBase) { defaults.removeObject(forKey: "apiBase") }
        apiBase = savedBase.flatMap { Settings.retiredAPIBases.contains($0) ? nil : $0 } ?? Settings.defaultAPIBase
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
        APIClient(baseURL: URL(string: apiBase) ?? URL(string: Settings.defaultAPIBase)!)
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
