# EthioLingo Mobile App

Flutter Android application for learners to study Ethiopian languages.

## Status: ⏳ IN PROGRESS

**Completed:**
- ✅ Project structure created
- ✅ Dependencies configured in `pubspec.yaml`
- ✅ Clean Architecture folder structure
- ✅ Main entry point (`main.dart`)

**To Do:**
- Core layer (constants, theme, utils)
- Domain layer (entities, repositories, use cases)
- Data layer (models, repository implementations, datasources)
- Presentation layer (screens, widgets, providers)
- Firebase integration
- Navigation with go_router
- State management with Riverpod

## Architecture

```
lib/
├── main.dart                        # Entry point
├── app.dart                         # App widget
│
├── core/                            # Shared utilities
│   ├── constants/
│   ├── errors/
│   ├── theme/
│   └── utils/
│
├── domain/                          # Business logic
│   ├── entities/
│   ├── repositories/
│   └── usecases/
│
├── data/                            # Data layer
│   ├── models/
│   ├── repositories/
│   ├── datasources/
│   └── services/
│
├── presentation/                    # UI layer
│   ├── screens/
│   ├── widgets/
│   └── providers/
│
└── routing/                         # Navigation
    └── app_router.dart
```

## Running the App

```bash
# Get dependencies
flutter pub get

# Run on emulator/device
flutter run

# Build APK
flutter build apk --release
```

## Firebase Configuration

1. Download `google-services.json` from Firebase Console
2. Place in `android/app/`
3. Configure in `android/app/build.gradle`

## Next Steps

The mobile app implementation needs to be completed following the design document at `/docs/phase-2-design.md`.

Key files to implement:
1. Firebase service and configuration
2. All entity models
3. Repository interfaces and implementations
4. Use cases for auth, lessons, progress
5. All 15 screens
6. State management providers
7. Navigation with go_router

Refer to Phase 2 Design Document (Section 4) for complete specifications.
