# ADR-0001: Native iPhone app built with SwiftUI

- **Status:** accepted
- **Date:** 2026-10-12

## Context
The product is a swipe-driven, gesture-heavy iPhone app destined for the App Store. The owner wants it "as native as Apple as possible".

## Decision
Build a native iOS app in Swift and SwiftUI. No cross-platform UI framework (React Native, Flutter, KMP). Gestures, haptics, transitions and typography follow Apple's Human Interface Guidelines.

## Consequences
- Swipe cards, springs and haptics come from first-party APIs and will feel right on device.
- iPhone only for now; iPad, Mac and Android are out of scope unless a later ADR says otherwise.
- Any server-side component (recommendation, catalogue) is a separate decision; see later ADRs.
