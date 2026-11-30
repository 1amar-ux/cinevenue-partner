# CineVenue Partner — Mobile & Cross-Platform Client Architecture

## 1. Native Mobile Support

CineVenue Partner features native mobile client support located in `lib/`, `android/`, and `ios/`:
- **Framework**: Flutter 3.8+ / Dart.
- **Android Target**: Android SDK 34 (UpsideDownCake) / Java 17.
- **iOS Target**: iOS 15+ / Swift.

## 2. Directory Structure

```text
cinevenue-partner/
├── android/          # Android Studio gradle project (Manifest, build.gradle, res)
├── ios/              # Xcode workspace (Runner, Info.plist, Podfile)
├── lib/              # Flutter Dart application
│   ├── core/         # Theme, constants, responsive layouts
│   ├── models/       # Dart domain models
│   ├── providers/    # State management providers
│   ├── screens/      # Native mobile screens and WebView portals
│   └── services/     # Partner repository and HTTP callers
└── pubspec.yaml      # Flutter package configuration
```

## 3. Web & Mobile Parity

Both the React 19 web application (`src/`) and the Flutter mobile client (`lib/`) share:
- Identical role permissions (`THEATRE_OWNER`, `GENERAL_MANAGER`, `FLOOR_MANAGER`, `CASHIER`, `TICKET_CHECKER`).
- Identical API contracts to CineVenue Core (`http://localhost:3000/api/v1`).
- Common brand assets and color palettes (`#D4AF37` Gold, `#0A0A0B` Obsidian Black).
