# film-er for iPhone

The product: a native SwiftUI app ([ADR-0001](../docs/adr/0001-native-ios-swiftui.md)) for the latest iOS
([ADR-0024](../docs/adr/0024-latest-ios-only.md)), built with Swift 6 and complete strict concurrency.

```bash
brew install xcodegen      # once
xcodegen                   # Filmer.xcodeproj from project.yml
open Filmer.xcodeproj      # run the Filmer scheme on an iPhone or a simulator
```

## Layout

```
Filmer/
├── FilmerApp.swift
├── Models/APIModels.swift        the API's JSON, as Codable types
├── Networking/APIClient.swift    async/await client for the backend in ../api
├── State/
│   ├── SessionModel.swift        the session loop: seed, prefetched queue, verdicts, showdown, pick
│   └── Settings.swift            shortlist target, region, API address
└── Views/
    ├── SeedSearchView.swift      search for the seed film
    ├── SwipeView.swift           the deck: drag, stamps, flip to details
    ├── CardView.swift            poster front; details back, with where to watch (ProviderPills.swift)
    ├── FlipCard.swift, PosterView.swift
    ├── ShowdownView.swift        winner-stays duels
    ├── PickView.swift            tonight's film, with confetti
    ├── Confetti.swift, TextMorph.swift, OKLCH.swift
    └── SettingsView.swift
```

Scoring lives on the server ([ADR-0025](../docs/adr/0025-server-side-scoring-prefetch.md)); the app holds a
prefetched queue of six cards, so a swipe never waits on the network.

The API address defaults to the server's plain-HTTP port and can be changed in the app's Settings screen.
Before any release it moves to `https://film-er.michalismikellis.dev/api` and the App Transport Security
exception in `project.yml` is removed ([design overview, section 8](../docs/README.md)).
