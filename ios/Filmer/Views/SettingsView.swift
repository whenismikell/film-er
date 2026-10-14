import SwiftUI

struct SettingsView: View {
    @Environment(Settings.self) private var settings
    @Environment(\.dismiss) private var dismiss

    /// Known regions sorted by localized name, with the current one always present.
    private var regionOptions: [String] {
        var set = Set(settings.availableRegions)
        set.insert(settings.region)
        return set.sorted { Settings.regionName($0).localizedCaseInsensitiveCompare(Settings.regionName($1)) == .orderedAscending }
    }

    var body: some View {
        @Bindable var settings = settings
        NavigationStack {
            Form {
                Section("Round length") {
                    Picker("Films to shortlist", selection: $settings.target) {
                        ForEach(Settings.targets, id: \.self) { Text("\($0)").tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .controlSize(.large)
                    .frame(height: 56)        // the control stretches to match the grouped rows' height
                    .listRowInsets(EdgeInsets())
                    .listRowBackground(Color.clear)
                }

                Section("Where you watch") {
                    Picker("Country", selection: $settings.region) {
                        ForEach(regionOptions, id: \.self) { code in
                            Text(Settings.regionName(code)).tag(code)
                        }
                    }
                    .pickerStyle(.menu)
                }

                Section {
                    Toggle("Show helper screens", isOn: $settings.showHelpers)
                }

                Section {
                } footer: {
                    Text("This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data by JustWatch.")
                        .padding(.top, 8)
                }
            }
            .task { await settings.refreshRegions() }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } }
            }
        }
    }
}
