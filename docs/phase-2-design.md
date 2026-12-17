# EthioLingo — Phase 2: Design Document

**Project:** Ethiopian Local Language Learning Application (EthioLingo)  
**Version:** 1.0  
**Date:** 2025  
**Authors:** Tewodros Getnet, Daniel Andualem, Belachew Derbew  
**Advisor:** Niguse Beshahwured  
**Institution:** Bahir Dar University — Bahir Dar Institute of Technology, Faculty of Computing  
**Based On:** Phase 1 Requirements Document (version 1.0)

---

## Table of Contents

1. [Design Overview](#1-design-overview)
2. [System Architecture](#2-system-architecture)
3. [Design Patterns](#3-design-patterns)
4. [Flutter Mobile App Design](#4-flutter-mobile-app-design)
5. [React Web Dashboard Design](#5-react-web-dashboard-design)
6. [Node.js REST API Design](#6-nodejs-rest-api-design)
7. [Database Schema Design](#7-database-schema-design)
8. [API Contract Specification](#8-api-contract-specification)
9. [State Machine Specifications](#9-state-machine-specifications)
10. [UI/UX Design Specification](#10-uiux-design-specification)
11. [Security Design](#11-security-design)
12. [Performance Design](#12-performance-design)

---

## 1. Design Overview

### 1.1 Purpose

This design document translates the Phase 1 requirements into concrete technical specifications. It defines:
- Complete folder structures for all three applications (Flutter, React, Node.js)
- Detailed Firestore schema with field types, validation rules, and security rules
- Full API contract with TypeScript interfaces for all requests and responses
- State machines for content workflow and lesson lifecycle
- Component architecture and navigation flows
- Security implementation patterns

### 1.2 Architecture Philosophy

**Clean Architecture Principles:**
- Separation of concerns across layers (Presentation → Domain → Data)
- Dependency inversion: core business logic depends on abstractions, not implementations
- Testability: each layer can be tested in isolation
- Framework independence: business rules don't depend on Flutter, React, or Express

**Key Architectural Decisions:**

| Decision | Rationale |
|---|---|
| Online-only with Firestore caching | Reduces MVP complexity; Firestore SDK provides built-in offline caching for recent data |
| Repository pattern | Abstracts data sources; allows swapping Firestore with other backends |
| State management: Riverpod (mobile), Zustand (web) | Type-safe, minimal boilerplate, testable |
| REST API for trusted operations only | Most reads go directly to Firestore; API handles approval, roles, XP transactions |
| Cloudinary for media | Offloads audio storage and delivery; provides transformation APIs |
| Firebase Auth | Industry-standard authentication; integrates seamlessly with Firestore security rules |

### 1.3 Design Patterns Applied

| Pattern | Location | Purpose |
|---|---|---|
| Repository | Flutter Data Layer, React Services | Abstract data sources; enable testing with mock repositories |
| Observer (Provider/Listener) | Riverpod (Flutter), Zustand (React) | Reactive state management; UI updates automatically on state changes |
| Factory | Exercise creation, Role assignment | Create exercise objects polymorphically based on type |
| Strategy | Exercise scoring, XP calculation | Encapsulate algorithms; allow runtime strategy selection |
| State | Lesson attempt lifecycle, Content workflow | Manage object behavior based on internal state |
| Singleton | Firebase instances, API client | Ensure one shared instance across the app |
| Decorator | Logging middleware, Auth middleware | Add cross-cutting concerns without modifying core logic |

---

## 2. System Architecture

### 2.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                 │
├─────────────────────────────────┬───────────────────────────────────┤
│   Flutter Mobile App            │   React Web Dashboard             │
│   (Android)                     │   (Browser)                       │
│                                 │                                   │
│   Presentation Layer            │   Presentation Layer              │
│   ├─── Screens                  │   ├─── Pages                      │
│   ├─── Widgets                  │   ├─── Components                 │
│   └─── Riverpod Providers       │   └─── Zustand Stores             │
│                                 │                                   │
│   Domain Layer                  │   Domain Layer                    │
│   ├─── Entities                 │   ├─── Types                      │
│   ├─── Use Cases                │   └─── Hooks (business logic)     │
│   └─── Repository Interfaces    │                                   │
│                                 │   Service Layer                   │
│   Data Layer                    │   ├─── API Client                 │
│   ├─── Repository Impl          │   ├─── Firestore Client           │
│   ├─── Firestore Data Sources   │   └─── Auth Service               │
│   └─── Models (JSON mapping)    │                                   │
│                                 │                                   │
└─────────────────────────────────┴───────────────────────────────────┘
                                  │
                                  │  HTTPS + Firebase ID Token
                                  │
┌─────────────────────────────────┴───────────────────────────────────┐
│                      BACKEND LAYER                                   │
├──────────────────────────────────────────────────────────────────────┤
│                   Node.js REST API (Express + TypeScript)            │
│                                                                      │
│   Presentation Layer (Routes)                                        │
│   ├─── POST /api/progress/complete-lesson                           │
│   ├─── POST /api/content/submit                                     │
│   ├─── POST /api/content/approve                                    │
│   ├─── POST /api/admin/roles/assign                                 │
│   └─── ...                                                           │
│                                                                      │
│   Middleware Layer                                                   │
│   ├─── Auth Middleware (verify Firebase token)                      │
│   ├─── Role Middleware (check SuperAdmin/ContentManager)            │
│   ├─── Error Handler                                                │
│   └─── Request Logger                                               │
│                                                                      │
│   Service Layer (Business Logic)                                    │
│   ├─── ProgressService                                              │
│   ├─── ContentWorkflowService                                       │
│   ├─── RoleService                                                  │
│   └─── XPService                                                    │
│                                                                      │
│   Data Layer                                                         │
│   ├─── Firestore Repository                                         │
│   └─── Cloudinary Client                                            │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
                                  │
                                  │
┌─────────────────────────────────┴───────────────────────────────────┐
│                      INFRASTRUCTURE LAYER                            │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   Firebase Services                     Cloudinary                  │
│   ├─── Authentication ────────┐         ├─── Audio Storage          │
│   └─── Cloud Firestore        │         └─── Image Storage          │
│                               │                                     │
│   Security Rules              │                                     │
│   ├─── Authentication Rules   │                                     │
│   └─── Firestore Rules ───────┘                                     │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.2 Component Interaction Flow

#### Learner Completes Lesson Flow

```
┌────────┐      ┌──────────┐      ┌─────────┐      ┌───────────┐
│ Mobile │      │ Firestore│      │ Node.js │      │ Firestore │
│  App   │      │  (read)  │      │   API   │      │  (write)  │
└───┬────┘      └────┬─────┘      └────┬────┘      └─────┬─────┘
    │                │                 │                  │
    │  1. Fetch      │                 │                  │
    │  lesson data   │                 │                  │
    ├───────────────>│                 │                  │
    │                │                 │                  │
    │  2. Return     │                 │                  │
    │  lesson        │                 │                  │
    │<───────────────┤                 │                  │
    │                │                 │                  │
    │  3. User completes exercises     │                  │
    │  locally (no network calls)      │                  │
    │                │                 │                  │
    │  4. POST /api/progress/          │                  │
    │     complete-lesson              │                  │
    ├─────────────────────────────────>│                  │
    │                │                 │                  │
    │                │      5. Verify token               │
    │                │      6. Check if first completion  │
    │                │      7. Award XP (idempotent)      │
    │                │      8. Update streak              │
    │                │      9. Save progress              │
    │                │                 ├─────────────────>│
    │                │                 │                  │
    │  10. Return    │                 │                  │
    │   { xpAwarded, newStreak }       │                  │
    │<─────────────────────────────────┤                  │
    │                │                 │                  │
    │  11. Update UI with XP/streak    │                  │
    │                │                 │                  │
```

#### Content Manager Submits Content for Review Flow

```
┌────────┐      ┌─────────┐      ┌───────────┐
│  React │      │ Node.js │      │ Firestore │
│Dashboard│     │   API   │      │           │
└───┬────┘      └────┬────┘      └─────┬─────┘
    │                │                  │
    │  1. POST /api/content/submit     │
    ├───────────────>│                  │
    │                │                  │
    │                │  2. Verify token │
    │                │  3. Check role = ContentManager
    │                │  4. Validate content
    │                │  5. Update status to PendingReview
    │                ├─────────────────>│
    │                │                  │
    │  6. Return     │                  │
    │   { submissionId, status }        │
    │<───────────────┤                  │
    │                │                  │
    │  7. Navigate to submissions list  │
    │                │                  │
```

---

## 3. Design Patterns

### 3.1 Repository Pattern

**Intent:** Abstract data sources so business logic doesn't depend on Firestore or any specific database.

**Structure:**

```dart
// Domain Layer (abstract interface)
abstract class LessonRepository {
  Future<Lesson> getLessonById(String lessonId);
  Future<List<Lesson>> getLessonsByUnitId(String unitId);
  Future<void> saveLesson(Lesson lesson);
}

// Data Layer (concrete implementation)
class FirestoreLessonRepository implements LessonRepository {
  final FirebaseFirestore _firestore;

  FirestoreLessonRepository(this._firestore);

  @override
  Future<Lesson> getLessonById(String lessonId) async {
    final doc = await _firestore.collection('lessons').doc(lessonId).get();
    return LessonModel.fromFirestore(doc);
  }

  @override
  Future<List<Lesson>> getLessonsByUnitId(String unitId) async {
    final query = await _firestore
        .collection('lessons')
        .where('unitId', isEqualTo: unitId)
        .where('status', isEqualTo: 'published')
        .get();
    return query.docs.map((doc) => LessonModel.fromFirestore(doc)).toList();
  }

  @override
  Future<void> saveLesson(Lesson lesson) async {
    await _firestore.collection('lessons').doc(lesson.id).set(lesson.toJson());
  }
}
```

**Usage in Presentation Layer:**

```dart
final lessonRepositoryProvider = Provider<LessonRepository>((ref) {
  return FirestoreLessonRepository(FirebaseFirestore.instance);
});

final lessonProvider = FutureProvider.family<Lesson, String>((ref, lessonId) {
  final repo = ref.watch(lessonRepositoryProvider);
  return repo.getLessonById(lessonId);
});
```

---

### 3.2 Factory Pattern

**Intent:** Create exercise objects polymorphically based on exercise type.

**Structure:**

```dart
// Domain Layer
abstract class Exercise {
  String get id;
  String get type;
  String get prompt;
  bool checkAnswer(dynamic userAnswer);
}

class MultipleChoiceExercise extends Exercise {
  final String id;
  final String type = 'multipleChoice';
  final String prompt;
  final List<String> options;
  final int correctOptionIndex;

  MultipleChoiceExercise({
    required this.id,
    required this.prompt,
    required this.options,
    required this.correctOptionIndex,
  });

  @override
  bool checkAnswer(dynamic userAnswer) {
    return userAnswer == correctOptionIndex;
  }
}

class TranslationExercise extends Exercise {
  final String id;
  final String type = 'translation';
  final String prompt;
  final String correctAnswer;

  TranslationExercise({
    required this.id,
    required this.prompt,
    required this.correctAnswer,
  });

  @override
  bool checkAnswer(dynamic userAnswer) {
    return userAnswer.toString().trim().toLowerCase() ==
           correctAnswer.trim().toLowerCase();
  }
}

// Factory
class ExerciseFactory {
  static Exercise fromJson(Map<String, dynamic> json) {
    switch (json['type']) {
      case 'multipleChoice':
        return MultipleChoiceExercise(
          id: json['id'],
          prompt: json['prompt'],
          options: List<String>.from(json['options']),
          correctOptionIndex: json['answerData']['correctIndex'],
        );
      case 'translation':
        return TranslationExercise(
          id: json['id'],
          prompt: json['prompt'],
          correctAnswer: json['answerData']['correctAnswer'],
        );
      // ... other types
      default:
        throw UnsupportedError('Exercise type ${json['type']} not supported');
    }
  }
}
```

---

### 3.3 Strategy Pattern

**Intent:** Encapsulate XP calculation algorithms so they can vary independently.

**Structure:**

```dart
// Domain Layer
abstract class XPStrategy {
  int calculateXP(String activityType, Map<String, dynamic> context);
}

class LessonCompletionXPStrategy implements XPStrategy {
  @override
  int calculateXP(String activityType, Map<String, dynamic> context) {
    final score = context['score'] as int;
    final baseXP = 10;
    final bonusXP = (score >= 90) ? 5 : 0;
    return baseXP + bonusXP;
  }
}

class LevelAssessmentXPStrategy implements XPStrategy {
  @override
  int calculateXP(String activityType, Map<String, dynamic> context) {
    final level = context['level'] as String;
    switch (level) {
      case 'Beginner':
        return 50;
      case 'Intermediate':
        return 100;
      case 'Advanced':
        return 150;
      default:
        return 50;
    }
  }
}

// Context
class XPCalculator {
  final Map<String, XPStrategy> _strategies = {
    'lessonCompletion': LessonCompletionXPStrategy(),
    'levelAssessment': LevelAssessmentXPStrategy(),
  };

  int calculate(String activityType, Map<String, dynamic> context) {
    final strategy = _strategies[activityType];
    if (strategy == null) {
      throw ArgumentError('No XP strategy for $activityType');
    }
    return strategy.calculateXP(activityType, context);
  }
}
```

---

### 3.4 State Pattern

**Intent:** Allow lesson attempt to change behavior based on its internal state.

**Structure:**

```dart
// Domain Layer
abstract class LessonAttemptState {
  void start(LessonAttempt attempt);
  void submitAnswer(LessonAttempt attempt, dynamic answer);
  void complete(LessonAttempt attempt);
}

class NotStartedState implements LessonAttemptState {
  @override
  void start(LessonAttempt attempt) {
    attempt.state = InProgressState();
    attempt.startedAt = DateTime.now();
  }

  @override
  void submitAnswer(LessonAttempt attempt, dynamic answer) {
    throw StateError('Cannot submit answer before starting');
  }

  @override
  void complete(LessonAttempt attempt) {
    throw StateError('Cannot complete before starting');
  }
}

class InProgressState implements LessonAttemptState {
  @override
  void start(LessonAttempt attempt) {
    throw StateError('Already started');
  }

  @override
  void submitAnswer(LessonAttempt attempt, dynamic answer) {
    // Process answer
    attempt.answers.add(answer);
  }

  @override
  void complete(LessonAttempt attempt) {
    attempt.state = CompletedState();
    attempt.completedAt = DateTime.now();
  }
}

class CompletedState implements LessonAttemptState {
  @override
  void start(LessonAttempt attempt) {
    throw StateError('Cannot restart a completed attempt');
  }

  @override
  void submitAnswer(LessonAttempt attempt, dynamic answer) {
    throw StateError('Cannot submit answer after completion');
  }

  @override
  void complete(LessonAttempt attempt) {
    // Already completed, no-op
  }
}

// Context
class LessonAttempt {
  LessonAttemptState state = NotStartedState();
  DateTime? startedAt;
  DateTime? completedAt;
  List<dynamic> answers = [];

  void start() => state.start(this);
  void submitAnswer(dynamic answer) => state.submitAnswer(this, answer);
  void complete() => state.complete(this);
}
```

---

### 3.5 Observer Pattern (via Riverpod and Zustand)

**Flutter (Riverpod):**

```dart
// State notifier
class LessonProgressNotifier extends StateNotifier<AsyncValue<LessonProgress>> {
  final LessonRepository _repository;

  LessonProgressNotifier(this._repository) : super(const AsyncValue.loading());

  Future<void> completeLesson(String lessonId, int score) async {
    state = const AsyncValue.loading();
    try {
      final progress = await _repository.saveProgress(lessonId, score);
      state = AsyncValue.data(progress);
    } catch (e, stack) {
      state = AsyncValue.error(e, stack);
    }
  }
}

// Provider
final lessonProgressProvider =
    StateNotifierProvider<LessonProgressNotifier, AsyncValue<LessonProgress>>(
  (ref) => LessonProgressNotifier(ref.watch(lessonRepositoryProvider)),
);

// Widget (Observer)
class LessonCompletionScreen extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final progressState = ref.watch(lessonProgressProvider);

    return progressState.when(
      data: (progress) => Text('XP: ${progress.xpAwarded}'),
      loading: () => CircularProgressIndicator(),
      error: (error, _) => Text('Error: $error'),
    );
  }
}
```

**React (Zustand):**

```typescript
// Store
interface LessonProgressStore {
  progress: LessonProgress | null;
  isLoading: boolean;
  error: string | null;
  completeLesson: (lessonId: string, score: number) => Promise<void>;
}

export const useLessonProgressStore = create<LessonProgressStore>((set) => ({
  progress: null,
  isLoading: false,
  error: null,
  
  completeLesson: async (lessonId: string, score: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.post('/api/progress/complete-lesson', {
        lessonId,
        score,
      });
      set({ progress: response.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
}));

// Component (Observer)
function LessonCompletionScreen() {
  const { progress, isLoading, error } = useLessonProgressStore();

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage message={error} />;
  return <div>XP: {progress?.xpAwarded}</div>;
}
```

---

### 3.6 Singleton Pattern

**Firebase and API Client Instances:**

```dart
// Flutter
class FirebaseService {
  static final FirebaseService _instance = FirebaseService._internal();
  factory FirebaseService() => _instance;
  FirebaseService._internal();

  late FirebaseAuth auth;
  late FirebaseFirestore firestore;

  Future<void> initialize() async {
    await Firebase.initializeApp();
    auth = FirebaseAuth.instance;
    firestore = FirebaseFirestore.instance;
  }
}

// Usage
final firebaseService = FirebaseService();
await firebaseService.initialize();
```

```typescript
// Node.js API
class FirebaseAdmin {
  private static instance: FirebaseAdmin;
  public auth: admin.auth.Auth;
  public firestore: admin.firestore.Firestore;

  private constructor() {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    this.auth = admin.auth();
    this.firestore = admin.firestore();
  }

  public static getInstance(): FirebaseAdmin {
    if (!FirebaseAdmin.instance) {
      FirebaseAdmin.instance = new FirebaseAdmin();
    }
    return FirebaseAdmin.instance;
  }
}

// Usage
const firebase = FirebaseAdmin.getInstance();
```

---

### 3.7 Decorator Pattern

**Logging and Auth Middleware:**

```typescript
// Base handler
type RequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

// Decorators
function withLogging(handler: RequestHandler): RequestHandler {
  return async (req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    await handler(req, res, next);
  };
}

function withAuth(handler: RequestHandler): RequestHandler {
  return async (req, res, next) => {
    const token = req.headers.authorization?.split('Bearer ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;
      await handler(req, res, next);
    } catch (error) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
}

function withRole(role: string) {
  return function(handler: RequestHandler): RequestHandler {
    return async (req, res, next) => {
      const userRole = await getUserRole(req.user.uid);
      if (userRole !== role) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      await handler(req, res, next);
    };
  };
}

// Usage
const approveContent = withLogging(
  withAuth(
    withRole('superAdmin')(
      async (req, res) => {
        // Handle approval logic
      }
    )
  )
);

app.post('/api/content/approve', approveContent);
```

---

## 4. Flutter Mobile App Design

### 4.1 Folder Structure

```
lib/
├── main.dart                       # App entry point
├── app.dart                        # MaterialApp configuration
│
├── core/                           # Shared utilities and constants
│   ├── constants/
│   │   ├── app_constants.dart      # App-wide constants
│   │   ├── route_constants.dart    # Route names
│   │   └── xp_constants.dart       # XP values
│   ├── errors/
│   │   ├── failures.dart           # Failure types
│   │   └── exceptions.dart         # Custom exceptions
│   ├── theme/
│   │   ├── app_theme.dart          # Theme configuration
│   │   ├── colors.dart             # Color palette
│   │   └── text_styles.dart        # Typography
│   └── utils/
│       ├── audio_player_util.dart  # Audio playback helper
│       ├── validators.dart         # Form validators
│       └── date_helpers.dart       # Date utilities
│
├── domain/                         # Business logic layer
│   ├── entities/                   # Pure business objects
│   │   ├── user.dart
│   │   ├── learner_profile.dart
│   │   ├── language.dart
│   │   ├── enrollment.dart
│   │   ├── level.dart
│   │   ├── unit.dart
│   │   ├── lesson.dart
│   │   ├── exercise.dart
│   │   ├── lesson_progress.dart
│   │   ├── xp_transaction.dart
│   │   └── streak.dart
│   ├── repositories/               # Repository interfaces
│   │   ├── auth_repository.dart
│   │   ├── lesson_repository.dart
│   │   ├── progress_repository.dart
│   │   ├── language_repository.dart
│   │   └── streak_repository.dart
│   └── usecases/                   # Application-specific business rules
│       ├── auth/
│       │   ├── sign_in.dart
│       │   ├── sign_up.dart
│       │   └── sign_out.dart
│       ├── lessons/
│       │   ├── get_lesson_by_id.dart
│       │   ├── get_lessons_by_unit.dart
│       │   └── complete_lesson.dart
│       ├── progress/
│       │   ├── save_lesson_progress.dart
│       │   └── get_learner_progress.dart
│       └── streak/
│           ├── update_streak.dart
│           └── get_current_streak.dart
│
├── data/                           # Data layer
│   ├── models/                     # Data transfer objects with JSON serialization
│   │   ├── user_model.dart
│   │   ├── learner_profile_model.dart
│   │   ├── language_model.dart
│   │   ├── lesson_model.dart
│   │   ├── exercise_model.dart
│   │   ├── lesson_progress_model.dart
│   │   └── streak_model.dart
│   ├── repositories/               # Repository implementations
│   │   ├── auth_repository_impl.dart
│   │   ├── lesson_repository_impl.dart
│   │   ├── progress_repository_impl.dart
│   │   └── streak_repository_impl.dart
│   ├── datasources/                # Remote and local data sources
│   │   ├── remote/
│   │   │   ├── firestore_lesson_datasource.dart
│   │   │   ├── firestore_progress_datasource.dart
│   │   │   └── api_client.dart
│   │   └── local/
│   │       └── shared_prefs_datasource.dart
│   └── services/
│       └── firebase_service.dart   # Firebase initialization
│
├── presentation/                   # UI layer
│   ├── screens/                    # Full-screen views
│   │   ├── splash/
│   │   │   └── splash_screen.dart
│   │   ├── onboarding/
│   │   │   ├── welcome_screen.dart
│   │   │   ├── language_selection_screen.dart
│   │   │   └── guest_mode_screen.dart
│   │   ├── auth/
│   │   │   ├── sign_in_screen.dart
│   │   │   ├── sign_up_screen.dart
│   │   │   └── password_reset_screen.dart
│   │   ├── home/
│   │   │   ├── home_screen.dart
│   │   │   └── language_switcher_screen.dart
│   │   ├── learning_path/
│   │   │   ├── learning_path_screen.dart
│   │   │   ├── level_detail_screen.dart
│   │   │   └── unit_detail_screen.dart
│   │   ├── lesson/
│   │   │   ├── lesson_intro_screen.dart
│   │   │   ├── lesson_exercise_screen.dart
│   │   │   ├── lesson_completion_screen.dart
│   │   │   └── pronunciation_practice_screen.dart
│   │   ├── progress/
│   │   │   ├── progress_screen.dart
│   │   │   └── weekly_summary_screen.dart
│   │   └── settings/
│   │       ├── settings_screen.dart
│   │       └── reminder_settings_screen.dart
│   ├── widgets/                    # Reusable UI components
│   │   ├── common/
│   │   │   ├── app_button.dart
│   │   │   ├── app_text_field.dart
│   │   │   ├── loading_indicator.dart
│   │   │   └── error_widget.dart
│   │   ├── lesson/
│   │   │   ├── exercise_card.dart
│   │   │   ├── multiple_choice_widget.dart
│   │   │   ├── translation_widget.dart
│   │   │   ├── listening_widget.dart
│   │   │   ├── matching_widget.dart
│   │   │   └── sentence_builder_widget.dart
│   │   ├── gamification/
│   │   │   ├── xp_badge.dart
│   │   │   ├── streak_badge.dart
│   │   │   └── daily_goal_progress.dart
│   │   └── learning_path/
│   │       ├── level_card.dart
│   │       ├── unit_card.dart
│   │       └── lesson_card.dart
│   └── providers/                  # Riverpod providers
│       ├── auth_provider.dart
│       ├── lesson_provider.dart
│       ├── progress_provider.dart
│       ├── streak_provider.dart
│       └── language_provider.dart
│
└── routing/
    ├── app_router.dart             # go_router configuration
    └── route_guards.dart           # Auth guards
```

### 4.2 Key Dependencies (pubspec.yaml)

```yaml
dependencies:
  flutter:
    sdk: flutter
  
  # State Management
  flutter_riverpod: ^2.5.1
  riverpod_annotation: ^2.3.5
  
  # Firebase
  firebase_core: ^2.32.0
  firebase_auth: ^4.20.0
  cloud_firestore: ^4.17.5
  
  # HTTP & API
  dio: ^5.4.3
  
  # Navigation
  go_router: ^14.2.0
  
  # Models & Serialization
  freezed_annotation: ^2.4.1
  json_annotation: ^4.9.0
  
  # UI
  flutter_svg: ^2.0.10
  cached_network_image: ^3.3.1
  
  # Audio
  audioplayers: ^6.0.0
  
  # Local Storage
  shared_preferences: ^2.2.3
  
  # Utilities
  intl: ^0.19.0
  equatable: ^2.0.5

dev_dependencies:
  flutter_test:
    sdk: flutter
  
  # Code Generation
  build_runner: ^2.4.9
  freezed: ^2.5.2
  json_serializable: ^6.8.0
  riverpod_generator: ^2.4.0
  
  # Linting
  flutter_lints: ^4.0.0
  
  # Testing
  mockito: ^5.4.4
```

### 4.3 Navigation Structure (go_router)

```dart
// routing/app_router.dart
final goRouterProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authStateProvider);

  return GoRouter(
    initialLocation: '/splash',
    redirect: (context, state) {
      final isLoggedIn = authState.value != null;
      final isGoingToAuth = state.matchedLocation.startsWith('/auth');
      
      if (!isLoggedIn && !isGoingToAuth && state.matchedLocation != '/splash') {
        return '/welcome';
      }
      return null;
    },
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/welcome',
        builder: (context, state) => const WelcomeScreen(),
      ),
      GoRoute(
        path: '/language-selection',
        builder: (context, state) => const LanguageSelectionScreen(),
      ),
      GoRoute(
        path: '/auth/sign-in',
        builder: (context, state) => const SignInScreen(),
      ),
      GoRoute(
        path: '/auth/sign-up',
        builder: (context, state) => const SignUpScreen(),
      ),
      GoRoute(
        path: '/home',
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: '/learning-path',
        builder: (context, state) => const LearningPathScreen(),
      ),
      GoRoute(
        path: '/lesson/:lessonId',
        builder: (context, state) {
          final lessonId = state.pathParameters['lessonId']!;
          return LessonIntroScreen(lessonId: lessonId);
        },
      ),
      GoRoute(
        path: '/lesson/:lessonId/exercise',
        builder: (context, state) {
          final lessonId = state.pathParameters['lessonId']!;
          return LessonExerciseScreen(lessonId: lessonId);
        },
      ),
      GoRoute(
        path: '/lesson/:lessonId/completion',
        builder: (context, state) {
          final lessonId = state.pathParameters['lessonId']!;
          final extra = state.extra as Map<String, dynamic>;
          return LessonCompletionScreen(
            lessonId: lessonId,
            score: extra['score'],
            xpAwarded: extra['xpAwarded'],
          );
        },
      ),
      GoRoute(
        path: '/progress',
        builder: (context, state) => const ProgressScreen(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsScreen(),
      ),
    ],
  );
});
```

---

## 5. React Web Dashboard Design

### 5.1 Folder Structure

```
src/
├── main.tsx                        # App entry point
├── App.tsx                         # Root component
├── vite-env.d.ts                   # Vite types
│
├── config/
│   ├── firebase.ts                 # Firebase configuration
│   ├── api.ts                      # API base URL and axios instance
│   └── constants.ts                # App constants
│
├── types/                          # TypeScript type definitions
│   ├── user.types.ts
│   ├── content.types.ts
│   ├── lesson.types.ts
│   ├── exercise.types.ts
│   ├── approval.types.ts
│   ├── role.types.ts
│   └── api.types.ts
│
├── lib/                            # Utilities and helpers
│   ├── utils.ts                    # General utilities
│   ├── validators.ts               # Form validation schemas (Zod)
│   └── cn.ts                       # Class name helper (for shadcn)
│
├── services/                       # API and data services
│   ├── api/
│   │   ├── contentApi.ts           # Content CRUD operations
│   │   ├── approvalApi.ts          # Approval workflow API
│   │   ├── roleApi.ts              # Role management API
│   │   ├── progressApi.ts          # Progress API
│   │   └── mediaApi.ts             # Cloudinary upload signing
│   ├── firebase/
│   │   ├── authService.ts          # Firebase Auth wrapper
│   │   └── firestoreService.ts     # Firestore queries
│   └── cloudinary/
│       └── uploadService.ts        # File upload to Cloudinary
│
├── stores/                         # Zustand state stores
│   ├── authStore.ts                # Authentication state
│   ├── contentStore.ts             # Content management state
│   ├── approvalStore.ts            # Approval workflow state
│   ├── roleStore.ts                # Role management state
│   └── uiStore.ts                  # UI state (modals, toasts, etc.)
│
├── hooks/                          # Custom React hooks
│   ├── useAuth.ts                  # Auth hook
│   ├── useContent.ts               # Content queries (TanStack Query)
│   ├── useApproval.ts              # Approval queries
│   ├── useRoles.ts                 # Role queries
│   └── useToast.ts                 # Toast notifications
│
├── components/                     # Reusable UI components
│   ├── ui/                         # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── toast.tsx
│   │   └── ...
│   ├── layout/
│   │   ├── DashboardLayout.tsx     # Main layout wrapper
│   │   ├── Sidebar.tsx             # Navigation sidebar
│   │   ├── Header.tsx              # Top header
│   │   └── Footer.tsx
│   ├── content/
│   │   ├── LessonForm.tsx          # Create/edit lesson form
│   │   ├── ExerciseForm.tsx        # Create/edit exercise form
│   │   ├── VocabularyForm.tsx      # Vocabulary entry form
│   │   ├── AudioUpload.tsx         # Audio file upload widget
│   │   └── ContentStatusBadge.tsx  # Status indicator
│   ├── approval/
│   │   ├── ReviewQueue.tsx         # List of pending submissions
│   │   ├── ReviewCard.tsx          # Individual submission card
│   │   ├── ContentPreview.tsx      # Preview pane for reviewing
│   │   └── ApprovalActions.tsx     # Approve/reject buttons
│   └── admin/
│       ├── RoleAssignmentForm.tsx  # Assign role to user
│       ├── UserTable.tsx           # Learner/Admin user list
│       └── AuditLogTable.tsx       # Audit log display
│
├── pages/                          # Route-level page components
│   ├── auth/
│   │   ├── SignInPage.tsx
│   │   └── SignUpPage.tsx
│   ├── dashboard/
│   │   └── DashboardPage.tsx       # Home dashboard
│   ├── content/
│   │   ├── LanguagesPage.tsx       # List languages
│   │   ├── LevelsPage.tsx          # List levels
│   │   ├── UnitsPage.tsx           # List units
│   │   ├── LessonsPage.tsx         # List lessons
│   │   ├── CreateLessonPage.tsx    # Create new lesson
│   │   └── EditLessonPage.tsx      # Edit existing lesson
│   ├── approval/
│   │   ├── ReviewQueuePage.tsx     # Pending submissions (SA only)
│   │   └── ReviewDetailPage.tsx    # Review single submission
│   └── admin/
│       ├── UsersPage.tsx           # Manage learner accounts
│       ├── RolesPage.tsx           # Manage admin roles
│       └── AuditLogsPage.tsx       # View audit logs
│
└── routes/
    ├── index.tsx                   # Route configuration (React Router)
    └── ProtectedRoute.tsx          # Auth + role guard component
```

### 5.2 Key Dependencies (package.json)

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    
    "zustand": "^4.5.5",
    "@tanstack/react-query": "^5.51.23",
    
    "firebase": "^10.13.0",
    "axios": "^1.7.4",
    
    "react-hook-form": "^7.52.2",
    "zod": "^3.23.8",
    "@hookform/resolvers": "^3.9.0",
    
    "@radix-ui/react-dialog": "^1.1.1",
    "@radix-ui/react-select": "^2.1.1",
    "@radix-ui/react-toast": "^1.2.1",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.5.2",
    "lucide-react": "^0.428.0",
    
    "date-fns": "^3.6.0"
  },
  "devDependencies": {
    "typescript": "^5.5.4",
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.1",
    "tailwindcss": "^3.4.9",
    "postcss": "^8.4.41",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.9.0",
    "@typescript-eslint/eslint-plugin": "^8.1.0",
    "@typescript-eslint/parser": "^8.1.0"
  }
}
```

### 5.3 Route Configuration (React Router)

```typescript
// routes/index.tsx
import { createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

export const router = createBrowserRouter([
  {
    path: '/auth/sign-in',
    element: <SignInPage />,
  },
  {
    path: '/',
    element: <ProtectedRoute><DashboardLayout /></ProtectedRoute>,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'content/languages',
        element: <LanguagesPage />,
      },
      {
        path: 'content/levels',
        element: <LevelsPage />,
      },
      {
        path: 'content/lessons',
        element: <LessonsPage />,
      },
      {
        path: 'content/lessons/create',
        element: <CreateLessonPage />,
      },
      {
        path: 'content/lessons/:lessonId/edit',
        element: <EditLessonPage />,
      },
      {
        path: 'approval/queue',
        element: <ProtectedRoute requiredRole="superAdmin"><ReviewQueuePage /></ProtectedRoute>,
      },
      {
        path: 'approval/:submissionId',
        element: <ProtectedRoute requiredRole="superAdmin"><ReviewDetailPage /></ProtectedRoute>,
      },
      {
        path: 'admin/users',
        element: <ProtectedRoute requiredRole="superAdmin"><UsersPage /></ProtectedRoute>,
      },
      {
        path: 'admin/roles',
        element: <ProtectedRoute requiredRole="superAdmin"><RolesPage /></ProtectedRoute>,
      },
      {
        path: 'admin/audit-logs',
        element: <ProtectedRoute requiredRole="superAdmin"><AuditLogsPage /></ProtectedRoute>,
      },
    ],
  },
]);
```

---

## 6. Node.js REST API Design

### 6.1 Folder Structure

```
src/
├── server.ts                       # Express server entry point
├── app.ts                          # Express app configuration
│
├── config/
│   ├── firebase.ts                 # Firebase Admin SDK initialization
│   ├── cloudinary.ts               # Cloudinary configuration
│   └── environment.ts              # Environment variables
│
├── types/                          # TypeScript type definitions
│   ├── user.types.ts
│   ├── content.types.ts
│   ├── approval.types.ts
│   ├── progress.types.ts
│   ├── role.types.ts
│   └── express.d.ts                # Express Request type extension
│
├── middleware/
│   ├── authMiddleware.ts           # Verify Firebase ID token
│   ├── roleMiddleware.ts           # Check user role
│   ├── errorHandler.ts             # Global error handler
│   ├── requestLogger.ts            # Log incoming requests
│   └── validateRequest.ts          # Request body validation (Zod)
│
├── routes/
│   ├── index.ts                    # Aggregate all routes
│   ├── progressRoutes.ts           # /api/progress/*
│   ├── contentRoutes.ts            # /api/content/*
│   ├── mediaRoutes.ts              # /api/media/*
│   ├── roleRoutes.ts               # /api/admin/roles/*
│   ├── accountRoutes.ts            # /api/admin/accounts/*
│   └── auditRoutes.ts              # /api/admin/audit-logs
│
├── controllers/
│   ├── progressController.ts       # Handle progress endpoints
│   ├── contentController.ts        # Handle content workflow endpoints
│   ├── mediaController.ts          # Handle media signing endpoints
│   ├── roleController.ts           # Handle role assignment endpoints
│   ├── accountController.ts        # Handle account management endpoints
│   └── auditController.ts          # Handle audit log retrieval
│
├── services/
│   ├── progressService.ts          # Business logic for lesson completion
│   ├── xpService.ts                # XP calculation and transaction logic
│   ├── streakService.ts            # Streak update logic
│   ├── contentWorkflowService.ts   # Content approval/rejection logic
│   ├── roleService.ts              # Role assignment logic
│   ├── accountService.ts           # Account suspension logic
│   ├── auditService.ts             # Audit logging logic
│   └── cloudinaryService.ts        # Cloudinary signed URL generation
│
├── repositories/
│   ├── firestoreRepository.ts      # Generic Firestore CRUD
│   ├── lessonRepository.ts         # Lesson-specific queries
│   ├── progressRepository.ts       # Progress-specific queries
│   ├── xpRepository.ts             # XP transaction queries
│   ├── streakRepository.ts         # Streak queries
│   ├── roleRepository.ts           # Role queries
│   └── auditRepository.ts          # Audit log queries
│
├── validators/
│   ├── progressValidators.ts       # Zod schemas for progress requests
│   ├── contentValidators.ts        # Zod schemas for content requests
│   ├── roleValidators.ts           # Zod schemas for role requests
│   └── accountValidators.ts        # Zod schemas for account requests
│
└── utils/
    ├── errors.ts                   # Custom error classes
    ├── logger.ts                   # Winston logger configuration
    └── responseHelpers.ts          # Standardized response format
```

### 6.2 Key Dependencies (package.json)

```json
{
  "dependencies": {
    "express": "^4.19.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "dotenv": "^16.4.5",
    
    "firebase-admin": "^12.3.1",
    "cloudinary": "^2.4.0",
    
    "zod": "^3.23.8",
    
    "winston": "^3.14.2"
  },
  "devDependencies": {
    "typescript": "^5.5.4",
    "ts-node": "^10.9.2",
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.3.0",
    
    "tsx": "^4.17.0",
    "nodemon": "^3.1.4",
    
    "eslint": "^9.9.0",
    "@typescript-eslint/eslint-plugin": "^8.1.0",
    "@typescript-eslint/parser": "^8.1.0"
  }
}
```

### 6.3 Middleware Chain

```typescript
// app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app = express();

// Security
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN }));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(requestLogger);

// Routes
app.use('/api', routes);

// Error handling
app.use(errorHandler);

export default app;
```

---

## 7. Database Schema Design

### 7.1 Firestore Collections Schema

#### users

```typescript
interface UserDocument {
  userId: string;             // Firebase Auth UID
  email: string;              // User email
  status: 'active' | 'suspended';
  createdAt: Timestamp;
}

// Collection: users/{userId}
// Indexes: none required (queries by document ID only)
```

#### learnerProfiles

```typescript
interface LearnerProfileDocument {
  profileId: string;          // Auto-generated document ID
  userId: string;             // Reference to users/{userId}
  displayName: string;        // Learner's chosen display name
  familiarLanguageCode: string; // 'en' (instructional language)
  dailyGoalXP: number;        // Default: 20
  reminderEnabled: boolean;   // Default: false
  reminderTime: string | null; // Format: 'HH:mm' (e.g., '19:00')
  createdAt: Timestamp;
}

// Collection: learnerProfiles/{profileId}
// Indexes:
//   - userId (ascending)
```

#### languages

```typescript
interface LanguageDocument {
  languageId: string;         // Auto-generated document ID
  name: string;               // 'Amharic' | 'Afaan Oromo'
  code: 'am' | 'om';          // ISO 639-1 code
  isActive: boolean;          // Whether language is published
  createdAt: Timestamp;
}

// Collection: languages/{languageId}
// Indexes:
//   - isActive (ascending), code (ascending)
```

#### enrollments

```typescript
interface EnrollmentDocument {
  enrollmentId: string;       // Auto-generated document ID
  profileId: string;          // Reference to learnerProfiles/{profileId}
  languageId: string;         // Reference to languages/{languageId}
  currentLevelId: string;     // Reference to levels/{levelId}
  status: 'active' | 'paused' | 'completed';
  enrolledAt: Timestamp;
}

// Collection: enrollments/{enrollmentId}
// Indexes:
//   - profileId (ascending), languageId (ascending) [composite, unique]
//   - profileId (ascending), status (ascending)
```

#### levels

```typescript
interface LevelDocument {
  levelId: string;            // Auto-generated document ID
  languageId: string;         // Reference to languages/{languageId}
  name: 'Beginner' | 'Intermediate' | 'Advanced';
  sequence: 1 | 2 | 3;        // Display order
  assessmentId: string | null; // Reference to lessons/{lessonId} (level assessment)
  passingScore: number;       // Default: 70 (percentage)
  createdAt: Timestamp;
}

// Collection: levels/{levelId}
// Indexes:
//   - languageId (ascending), sequence (ascending)
```

#### units

```typescript
interface UnitDocument {
  unitId: string;             // Auto-generated document ID
  levelId: string;            // Reference to levels/{levelId}
  title: string;              // e.g., 'Greetings and Introductions'
  description: string;        // Unit description
  sequence: number;           // Display order within level
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Collection: units/{unitId}
// Indexes:
//   - levelId (ascending), sequence (ascending)
```

#### lessons

```typescript
interface LessonDocument {
  lessonId: string;           // Auto-generated document ID
  unitId: string;             // Reference to units/{unitId}
  title: string;              // e.g., 'Hello and Goodbye'
  explanation: string;        // Markdown-formatted lesson content
  vocabulary: VocabularyItem[]; // Array of vocabulary items
  exampleSentences: ExampleSentence[]; // Array of example sentences
  status: 'draft' | 'pendingReview' | 'published' | 'rejected';
  version: number;            // Incremented on each edit
  sequence: number;           // Display order within unit
  createdBy: string;          // userId of Content Manager
  createdAt: Timestamp;
  updatedAt: Timestamp;
  submittedAt: Timestamp | null;
  publishedAt: Timestamp | null;
}

interface VocabularyItem {
  targetWord: string;         // Word in target language
  transliteration: string | null; // Romanized version
  translation: string;        // English translation
  audioAssetId: string | null; // Reference to audioAssets/{audioId}
  partOfSpeech: string | null; // 'noun', 'verb', 'adjective', etc.
}

interface ExampleSentence {
  targetSentence: string;     // Sentence in target language
  translation: string;        // English translation
  audioAssetId: string | null; // Reference to audioAssets/{audioId}
}

// Collection: lessons/{lessonId}
// Indexes:
//   - unitId (ascending), status (ascending), sequence (ascending)
//   - status (ascending), submittedAt (descending) [for review queue]
```

#### exercises

```typescript
interface ExerciseDocument {
  exerciseId: string;         // Auto-generated document ID
  lessonId: string;           // Reference to lessons/{lessonId}
  type: 'multipleChoice' | 'translation' | 'listening' | 'matching' | 'sentenceBuilder';
  prompt: string;             // Question or instruction
  promptAudioId: string | null; // Optional audio for prompt
  options: string[] | null;   // For multiple choice (4 options)
  answerData: AnswerData;     // Type-specific answer structure
  explanation: string | null; // Explanation shown after incorrect answer
  sequence: number;           // Order within lesson
  createdAt: Timestamp;
}

type AnswerData =
  | { type: 'multipleChoice'; correctIndex: number }
  | { type: 'translation'; correctAnswer: string; acceptableVariants: string[] }
  | { type: 'listening'; audioAssetId: string; correctAnswer: string }
  | { type: 'matching'; pairs: Array<{ left: string; right: string }> }
  | { type: 'sentenceBuilder'; words: string[]; correctOrder: number[] };

// Collection: exercises/{exerciseId}
// Indexes:
//   - lessonId (ascending), sequence (ascending)
```

#### audioAssets

```typescript
interface AudioAssetDocument {
  audioId: string;            // Auto-generated document ID
  languageId: string;         // Reference to languages/{languageId}
  cloudinaryUrl: string;      // Full URL to audio file
  cloudinaryPublicId: string; // Cloudinary asset identifier
  transcript: string;         // Text spoken in audio
  speakerInfo: string | null; // e.g., 'Native speaker, female, 30s'
  durationMs: number | null;  // Audio duration in milliseconds
  uploadedBy: string;         // userId of uploader
  uploadedAt: Timestamp;
}

// Collection: audioAssets/{audioId}
// Indexes:
//   - languageId (ascending), uploadedAt (descending)
```

#### lessonProgress

```typescript
interface LessonProgressDocument {
  progressId: string;         // Auto-generated document ID
  profileId: string;          // Reference to learnerProfiles/{profileId}
  lessonId: string;           // Reference to lessons/{lessonId}
  score: number;              // 0-100 percentage
  accuracy: number;           // Correct answers / total questions
  status: 'completed' | 'inProgress';
  attempts: number;           // Number of times lesson was attempted
  firstCompletedAt: Timestamp | null; // When first completed
  lastAttemptedAt: Timestamp;
}

// Collection: lessonProgress/{progressId}
// Indexes:
//   - profileId (ascending), lessonId (ascending) [composite, unique-ish]
//   - profileId (ascending), lastAttemptedAt (descending)
```

#### xpTransactions

```typescript
interface XPTransactionDocument {
  transactionId: string;      // Auto-generated document ID
  profileId: string;          // Reference to learnerProfiles/{profileId}
  languageId: string;         // Reference to languages/{languageId}
  amount: number;             // XP awarded (always positive in this system)
  reason: 'lessonCompletion' | 'levelAssessment' | 'bonus';
  lessonId: string | null;    // Reference if reason is lesson-related
  metadata: Record<string, any> | null; // Additional context
  createdAt: Timestamp;
}

// Collection: xpTransactions/{transactionId}
// Indexes:
//   - profileId (ascending), languageId (ascending), createdAt (descending)
//   - profileId (ascending), lessonId (ascending) [for idempotency check]
```

#### streaks

```typescript
interface StreakDocument {
  profileId: string;          // Document ID = profileId (one per learner)
  currentCount: number;       // Current streak count
  longestStreak: number;      // Historical longest streak
  lastQualifiedDate: string;  // Format: 'YYYY-MM-DD' (UTC date)
  updatedAt: Timestamp;
}

// Collection: streaks/{profileId}
// Indexes: none required (queries by document ID only)
```

#### contentSubmissions

```typescript
interface ContentSubmissionDocument {
  submissionId: string;       // Auto-generated document ID
  contentId: string;          // ID of the lesson/exercise submitted
  contentType: 'lesson' | 'exercise';
  submittedBy: string;        // userId of Content Manager
  reviewStatus: 'pending' | 'approved' | 'rejected';
  reviewerId: string | null;  // userId of Super Admin who reviewed
  reviewerComment: string | null; // Comment if rejected
  submittedAt: Timestamp;
  reviewedAt: Timestamp | null;
  version: number;            // Version of content at submission time
}

// Collection: contentSubmissions/{submissionId}
// Indexes:
//   - reviewStatus (ascending), submittedAt (descending)
//   - contentId (ascending), version (descending)
```

#### adminRoles

```typescript
interface AdminRoleDocument {
  userId: string;             // Document ID = userId (one role per user)
  roleName: 'superAdmin' | 'contentManager';
  assignedBy: string;         // userId of Super Admin who assigned
  assignedAt: Timestamp;
  isActive: boolean;          // false when revoked
  revokedAt: Timestamp | null;
  revokedBy: string | null;
}

// Collection: adminRoles/{userId}
// Indexes:
//   - roleName (ascending), isActive (ascending)
```

#### auditLogs

```typescript
interface AuditLogDocument {
  logId: string;              // Auto-generated document ID
  actorId: string;            // userId of actor
  action: 'contentApproved' | 'contentRejected' | 'roleAssigned' | 'roleRevoked' | 'accountSuspended' | 'accountReactivated';
  targetId: string;           // ID of affected resource (lessonId, userId, etc.)
  targetType: 'lesson' | 'exercise' | 'user' | 'role';
  details: Record<string, any> | null; // Additional context
  timestamp: Timestamp;
}

// Collection: auditLogs/{logId}
// Indexes:
//   - timestamp (descending)
//   - actorId (ascending), timestamp (descending)
//   - targetId (ascending), timestamp (descending)
```

---

### 7.2 Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    function hasRole(role) {
      return isAuthenticated() &&
             exists(/databases/$(database)/documents/adminRoles/$(request.auth.uid)) &&
             get(/databases/$(database)/documents/adminRoles/$(request.auth.uid)).data.roleName == role &&
             get(/databases/$(database)/documents/adminRoles/$(request.auth.uid)).data.isActive == true;
    }

    function isSuperAdmin() {
      return hasRole('superAdmin');
    }

    function isContentManager() {
      return hasRole('contentManager') || isSuperAdmin();
    }

    // users collection
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow write: if false; // Only API can write (via Admin SDK)
    }

    // learnerProfiles collection
    match /learnerProfiles/{profileId} {
      allow read: if isAuthenticated() &&
                     (resource.data.userId == request.auth.uid || isSuperAdmin());
      allow create: if isAuthenticated() && request.resource.data.userId == request.auth.uid;
      allow update: if isAuthenticated() && resource.data.userId == request.auth.uid;
      allow delete: if false;
    }

    // languages collection
    match /languages/{languageId} {
      allow read: if true; // Public read
      allow write: if isContentManager();
    }

    // enrollments collection
    match /enrollments/{enrollmentId} {
      allow read: if isAuthenticated() &&
                     (resource.data.profileId in get(/databases/$(database)/documents/learnerProfiles/$(resource.data.profileId)).data ||
                      isSuperAdmin());
      allow create: if isAuthenticated(); // Learner can enroll themselves
      allow update: if isAuthenticated() && resource.data.profileId == request.auth.uid;
      allow delete: if false;
    }

    // levels collection
    match /levels/{levelId} {
      allow read: if true; // Public read
      allow write: if isContentManager();
    }

    // units collection
    match /units/{unitId} {
      allow read: if true; // Public read
      allow write: if isContentManager();
    }

    // lessons collection
    match /lessons/{lessonId} {
      allow read: if resource.data.status == 'published' || isContentManager();
      allow create: if isContentManager();
      allow update: if isContentManager() &&
                       (resource.data.status == 'draft' || resource.data.status == 'rejected' ||
                        isSuperAdmin()); // Only SA can update published/pending
      allow delete: if isSuperAdmin();
    }

    // exercises collection
    match /exercises/{exerciseId} {
      allow read: if true; // Read if lesson is published (checked in lesson rule)
      allow write: if isContentManager();
    }

    // audioAssets collection
    match /audioAssets/{audioId} {
      allow read: if true; // Public read
      allow create: if isContentManager();
      allow delete: if isSuperAdmin();
    }

    // lessonProgress collection
    match /lessonProgress/{progressId} {
      allow read: if isAuthenticated() &&
                     (resource.data.profileId == request.auth.uid || isSuperAdmin());
      allow write: if false; // Only API can write (via Admin SDK)
    }

    // xpTransactions collection
    match /xpTransactions/{transactionId} {
      allow read: if isAuthenticated() &&
                     (resource.data.profileId == request.auth.uid || isSuperAdmin());
      allow write: if false; // Only API can write
    }

    // streaks collection
    match /streaks/{profileId} {
      allow read: if isAuthenticated() && (profileId == request.auth.uid || isSuperAdmin());
      allow write: if false; // Only API can write
    }

    // contentSubmissions collection
    match /contentSubmissions/{submissionId} {
      allow read: if isContentManager();
      allow write: if false; // Only API can write
    }

    // adminRoles collection
    match /adminRoles/{userId} {
      allow read: if isAuthenticated();
      allow write: if false; // Only API can write
    }

    // auditLogs collection
    match /auditLogs/{logId} {
      allow read: if isSuperAdmin();
      allow write: if false; // Only API can write
    }
  }
}
```

---

## 8. API Contract Specification

### 8.1 Standard Response Format

**Success Response:**

```typescript
interface SuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}
```

**Error Response:**

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;           // e.g., 'UNAUTHORIZED', 'VALIDATION_ERROR'
    message: string;        // Human-readable error message
    details?: any;          // Additional error context
  };
}
```

---

### 8.2 Progress Endpoints

#### POST /api/progress/complete-lesson

**Description:** Save lesson completion, award XP if first completion, update streak.

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface CompleteLessonRequest {
  lessonId: string;
  score: number;              // 0-100
  accuracy: number;           // 0-1 (decimal)
  answers: ExerciseAnswer[];  // Array of user answers
  completedAt: string;        // ISO 8601 timestamp
}

interface ExerciseAnswer {
  exerciseId: string;
  userAnswer: any;            // Type varies by exercise type
  isCorrect: boolean;
  timeSpentMs: number;
}
```

**Response (200 OK):**

```typescript
interface CompleteLessonResponse {
  progressId: string;
  xpAwarded: number;          // 0 if not first completion
  newXPTotal: number;
  streakUpdated: boolean;
  newStreakCount: number;
  levelUnlocked: boolean;     // true if this completion unlocked next level
  newLevelId: string | null;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `404 Not Found`: Lesson not found
- `400 Bad Request`: Invalid request body

---

### 8.3 Content Workflow Endpoints

#### POST /api/content/submit

**Description:** Submit draft content for Super Administrator review.

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface SubmitContentRequest {
  contentId: string;          // lessonId or exerciseId
  contentType: 'lesson' | 'exercise';
  version: number;            // Current version number
}
```

**Response (200 OK):**

```typescript
interface SubmitContentResponse {
  submissionId: string;
  status: 'pendingReview';
  submittedAt: string;        // ISO 8601 timestamp
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Content Manager
- `404 Not Found`: Content not found
- `400 Bad Request`: Content is not in draft or rejected status

---

#### POST /api/content/approve

**Description:** Approve a pending content submission (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface ApproveContentRequest {
  submissionId: string;
}
```

**Response (200 OK):**

```typescript
interface ApproveContentResponse {
  submissionId: string;
  contentId: string;
  status: 'approved';
  publishedAt: string;        // ISO 8601 timestamp
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Submission not found
- `400 Bad Request`: Submission is not in pending status

---

#### POST /api/content/reject

**Description:** Reject a pending content submission with a comment (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface RejectContentRequest {
  submissionId: string;
  comment: string;            // Required feedback for Content Manager
}
```

**Response (200 OK):**

```typescript
interface RejectContentResponse {
  submissionId: string;
  contentId: string;
  status: 'rejected';
  reviewerComment: string;
  rejectedAt: string;         // ISO 8601 timestamp
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Submission not found
- `400 Bad Request`: Submission is not in pending status or comment is missing

---

### 8.4 Media Endpoints

#### POST /api/media/sign-upload

**Description:** Generate a signed Cloudinary upload URL for audio or image upload.

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface SignUploadRequest {
  fileType: 'audio' | 'image';
  fileName: string;
  languageId: string;
}
```

**Response (200 OK):**

```typescript
interface SignUploadResponse {
  uploadUrl: string;          // Cloudinary upload endpoint
  signature: string;          // Signature for upload
  timestamp: number;          // Timestamp for upload
  publicId: string;           // Cloudinary public ID for the asset
  apiKey: string;             // Cloudinary API key
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Content Manager
- `400 Bad Request`: Invalid request body

---

### 8.5 Role Management Endpoints

#### POST /api/admin/roles/assign

**Description:** Assign Content Manager role to a user (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface AssignRoleRequest {
  targetUserId: string;       // userId to assign role to
  roleName: 'contentManager' | 'superAdmin';
}
```

**Response (200 OK):**

```typescript
interface AssignRoleResponse {
  userId: string;
  roleName: string;
  assignedBy: string;
  assignedAt: string;         // ISO 8601 timestamp
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Target user not found
- `400 Bad Request`: User already has this role

---

#### POST /api/admin/roles/revoke

**Description:** Revoke a user's admin role (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface RevokeRoleRequest {
  targetUserId: string;
}
```

**Response (200 OK):**

```typescript
interface RevokeRoleResponse {
  userId: string;
  roleName: string;
  revokedBy: string;
  revokedAt: string;          // ISO 8601 timestamp
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Target user or role not found
- `400 Bad Request`: Cannot revoke own Super Admin role

---

### 8.6 Account Management Endpoints

#### POST /api/admin/accounts/suspend

**Description:** Suspend a learner account (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface SuspendAccountRequest {
  targetUserId: string;
  reason: string;             // Required suspension reason
}
```

**Response (200 OK):**

```typescript
interface SuspendAccountResponse {
  userId: string;
  status: 'suspended';
  suspendedBy: string;
  suspendedAt: string;        // ISO 8601 timestamp
  reason: string;
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Target user not found
- `400 Bad Request`: Account is already suspended

---

#### POST /api/admin/accounts/reactivate

**Description:** Reactivate a suspended learner account (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Request Body:**

```typescript
interface ReactivateAccountRequest {
  targetUserId: string;
}
```

**Response (200 OK):**

```typescript
interface ReactivateAccountResponse {
  userId: string;
  status: 'active';
  reactivatedBy: string;
  reactivatedAt: string;      // ISO 8601 timestamp
  auditLogId: string;
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `404 Not Found`: Target user not found
- `400 Bad Request`: Account is not suspended

---

### 8.7 Audit Log Endpoint

#### GET /api/admin/audit-logs

**Description:** Retrieve paginated audit log entries (Super Admin only).

**Headers:**
```
Authorization: Bearer <Firebase ID Token>
```

**Query Parameters:**

```typescript
interface GetAuditLogsQuery {
  page?: number;              // Default: 1
  limit?: number;             // Default: 50, max: 100
  actorId?: string;           // Filter by actor
  targetId?: string;          // Filter by target
  action?: string;            // Filter by action type
  startDate?: string;         // ISO 8601 date
  endDate?: string;           // ISO 8601 date
}
```

**Response (200 OK):**

```typescript
interface GetAuditLogsResponse {
  logs: AuditLogEntry[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
  };
}

interface AuditLogEntry {
  logId: string;
  actorId: string;
  actorEmail: string;         // Resolved from users collection
  action: string;
  targetId: string;
  targetType: string;
  details: Record<string, any> | null;
  timestamp: string;          // ISO 8601 timestamp
}
```

**Errors:**
- `401 Unauthorized`: Invalid or missing token
- `403 Forbidden`: User is not a Super Admin
- `400 Bad Request`: Invalid query parameters

---

## 9. State Machine Specifications

### 9.1 Content Workflow State Machine

**States:**
- `draft`: Content is being created or edited
- `pendingReview`: Content has been submitted for review
- `published`: Content has been approved and is visible to learners
- `rejected`: Content has been rejected with feedback

**Transitions:**

```
           ┌─────────┐
           │  draft  │◄─────────────┐
           └────┬────┘              │
                │                   │
                │ submit()          │
                ▼                   │
         ┌────────────────┐         │
         │ pendingReview  │         │
         └───┬────────┬───┘         │
             │        │             │
   approve() │        │ reject()    │
             │        └─────────────┤
             ▼                      │
        ┌───────────┐               │
        │ published │               │
        └───────────┘               │
                                    │
                                    │
           ┌──────────┐             │
           │ rejected ├─────────────┘
           └──────────┘
              edit() → back to draft
```

**Rules:**
- Only Content Manager can transition from `draft` to `pendingReview`
- Only Super Admin can transition from `pendingReview` to `published` or `rejected`
- Content Manager can edit `rejected` content, which returns it to `draft`
- Published content cannot be edited directly; must create a new version

**Implementation:**

```typescript
// services/contentWorkflowService.ts
export class ContentWorkflowService {
  async submitForReview(contentId: string, submittedBy: string): Promise<void> {
    const content = await this.lessonRepo.getById(contentId);
    
    if (content.status !== 'draft' && content.status !== 'rejected') {
      throw new Error('Can only submit draft or rejected content');
    }
    
    await this.lessonRepo.update(contentId, { status: 'pendingReview' });
    
    await this.submissionRepo.create({
      contentId,
      contentType: 'lesson',
      submittedBy,
      reviewStatus: 'pending',
      submittedAt: new Date(),
      version: content.version,
    });
  }
  
  async approve(submissionId: string, reviewerId: string): Promise<void> {
    const submission = await this.submissionRepo.getById(submissionId);
    
    if (submission.reviewStatus !== 'pending') {
      throw new Error('Can only approve pending submissions');
    }
    
    await this.lessonRepo.update(submission.contentId, {
      status: 'published',
      publishedAt: new Date(),
    });
    
    await this.submissionRepo.update(submissionId, {
      reviewStatus: 'approved',
      reviewerId,
      reviewedAt: new Date(),
    });
    
    await this.auditService.log({
      actorId: reviewerId,
      action: 'contentApproved',
      targetId: submission.contentId,
      targetType: 'lesson',
    });
  }
  
  async reject(
    submissionId: string,
    reviewerId: string,
    comment: string,
  ): Promise<void> {
    const submission = await this.submissionRepo.getById(submissionId);
    
    if (submission.reviewStatus !== 'pending') {
      throw new Error('Can only reject pending submissions');
    }
    
    await this.lessonRepo.update(submission.contentId, {
      status: 'rejected',
    });
    
    await this.submissionRepo.update(submissionId, {
      reviewStatus: 'rejected',
      reviewerId,
      reviewerComment: comment,
      reviewedAt: new Date(),
    });
    
    await this.auditService.log({
      actorId: reviewerId,
      action: 'contentRejected',
      targetId: submission.contentId,
      targetType: 'lesson',
      details: { comment },
    });
  }
}
```

---

### 9.2 Lesson Attempt State Machine

**States:**
- `notStarted`: Lesson intro screen, user hasn't started exercises
- `inProgress`: User is actively answering exercises
- `completed`: All exercises finished, results shown

**Transitions:**

```
  ┌─────────────┐
  │ notStarted  │
  └──────┬──────┘
         │
         │ start()
         ▼
  ┌─────────────┐
  │ inProgress  │
  └──────┬──────┘
         │
         │ completeAllExercises()
         ▼
  ┌─────────────┐
  │  completed  │
  └─────────────┘
```

**Rules:**
- Cannot submit answers before starting
- Cannot complete before answering all exercises
- Once completed, cannot restart the same attempt (must create a new attempt)

**Implementation:**

```dart
// domain/entities/lesson_attempt.dart
enum LessonAttemptStatus { notStarted, inProgress, completed }

class LessonAttempt {
  final String attemptId;
  final String lessonId;
  final String profileId;
  LessonAttemptStatus status;
  DateTime? startedAt;
  DateTime? completedAt;
  List<ExerciseAnswer> answers;
  int score;
  
  LessonAttempt({
    required this.attemptId,
    required this.lessonId,
    required this.profileId,
    this.status = LessonAttemptStatus.notStarted,
    this.answers = const [],
    this.score = 0,
  });
  
  void start() {
    if (status != LessonAttemptStatus.notStarted) {
      throw StateError('Cannot start: lesson is already started or completed');
    }
    status = LessonAttemptStatus.inProgress;
    startedAt = DateTime.now();
  }
  
  void submitAnswer(ExerciseAnswer answer) {
    if (status != LessonAttemptStatus.inProgress) {
      throw StateError('Cannot submit answer: lesson is not in progress');
    }
    answers.add(answer);
  }
  
  void complete(int finalScore) {
    if (status != LessonAttemptStatus.inProgress) {
      throw StateError('Cannot complete: lesson is not in progress');
    }
    if (answers.length != totalExercises) {
      throw StateError('Cannot complete: not all exercises answered');
    }
    status = LessonAttemptStatus.completed;
    completedAt = DateTime.now();
    score = finalScore;
  }
}
```

---

## 10. UI/UX Design Specification

### 10.1 Mobile App Screen Inventory

| Screen Name | Route | Purpose |
|---|---|---|
| Splash Screen | `/splash` | App initialization, check auth state |
| Welcome Screen | `/welcome` | First-time onboarding, choose guest vs sign in |
| Language Selection | `/language-selection` | Choose Amharic or Afaan Oromo |
| Sign In | `/auth/sign-in` | Email/password sign in |
| Sign Up | `/auth/sign-up` | Email/password registration |
| Home Screen | `/home` | Main dashboard: XP, streak, daily goal, continue learning |
| Learning Path | `/learning-path` | View levels, units, and lessons |
| Level Detail | `/level/:levelId` | View all units within a level |
| Unit Detail | `/unit/:unitId` | View all lessons within a unit |
| Lesson Intro | `/lesson/:lessonId` | Lesson explanation, vocabulary, examples |
| Lesson Exercise | `/lesson/:lessonId/exercise` | Active exercise UI |
| Lesson Completion | `/lesson/:lessonId/completion` | Results summary, XP awarded, streak status |
| Pronunciation Practice | `/lesson/:lessonId/pronunciation` | Audio playback and recording |
| Progress Screen | `/progress` | Weekly summary, completed lessons, XP breakdown |
| Settings | `/settings` | App settings, reminder configuration, sign out |

### 10.2 Mobile App Navigation Flow

```
Splash
  │
  ├──► Welcome (first launch)
  │      ├──► Guest Mode ───► Language Selection ───► Home
  │      └──► Sign In ──────► Home
  │
  └──► Home (returning user)
         ├──► Learning Path
         │      └──► Level Detail
         │            └──► Unit Detail
         │                  └──► Lesson Intro
         │                        ├──► Lesson Exercise ───► Lesson Completion
         │                        └──► Pronunciation Practice
         ├──► Progress
         └──► Settings
```

### 10.3 Web Dashboard Screen Inventory

| Screen Name | Route | Purpose | Access |
|---|---|---|---|
| Sign In | `/auth/sign-in` | Admin/CM authentication | Public |
| Dashboard Home | `/` | Overview: stats, recent submissions | CM, SA |
| Languages | `/content/languages` | List all languages | CM, SA |
| Levels | `/content/levels` | List all levels | CM, SA |
| Units | `/content/units` | List all units | CM, SA |
| Lessons | `/content/lessons` | List all lessons | CM, SA |
| Create Lesson | `/content/lessons/create` | Create new lesson | CM, SA |
| Edit Lesson | `/content/lessons/:id/edit` | Edit draft/rejected lesson | CM, SA |
| Review Queue | `/approval/queue` | List pending submissions | SA only |
| Review Detail | `/approval/:id` | Review single submission | SA only |
| Manage Users | `/admin/users` | Suspend/reactivate learner accounts | SA only |
| Manage Roles | `/admin/roles` | Assign/revoke admin roles | SA only |
| Audit Logs | `/admin/audit-logs` | View audit log entries | SA only |

### 10.4 Web Dashboard Navigation Flow

```
Sign In
  │
  ├──► Content Manager Dashboard
  │      ├──► Content Management
  │      │      ├──► Languages
  │      │      ├──── Levels
  │      │      ├──── Units
  │      │      ├──── Lessons ───► Create/Edit Lesson
  │      │      └──── My Submissions
  │      └──► Profile Settings
  │
  └──► Super Administrator Dashboard
         ├──── All Content Manager features
         ├──── Review Queue ───► Review Detail ───► Approve/Reject
         └──── Admin Panel
                ├──── Manage Users (learners)
                ├──── Manage Roles (admin accounts)
                └──── Audit Logs
```

### 10.5 Key UI Components

#### Mobile: Lesson Exercise Screen

```
┌─────────────────────────────────┐
│ ← Back          3 / 10          │ ← Header: back button, progress
├─────────────────────────────────┤
│                                 │
│   Exercise Prompt               │ ← Question text
│   "Translate to Amharic:"       │
│   "Good morning"                │
│                                 │
│   🔊 Play Audio                 │ ← Audio playback (if applicable)
│                                 │
│   ┌───────────────────────────┐ │
│   │ ሰላም                       │ │ ← Option A
│   └───────────────────────────┘ │
│   ┌───────────────────────────┐ │
│   │ እንደምን አዳርክ              │ │ ← Option B
│   └───────────────────────────┘ │
│   ┌───────────────────────────┐ │
│   │ እንደምን ነህ                │ │ ← Option C
│   └───────────────────────────┘ │
│   ┌───────────────────────────┐ │
│   │ ደህና ሁን                   │ │ ← Option D
│   └───────────────────────────┘ │
│                                 │
│         [ CHECK ANSWER ]        │ ← Submit button
│                                 │
└─────────────────────────────────┘
```

#### Mobile: Lesson Completion Screen

```
┌─────────────────────────────────┐
│          🎉 Great Job!          │ ← Header
├─────────────────────────────────┤
│                                 │
│     ┌─────────────────────┐     │
│     │   Score: 90%        │     │ ← Score display
│     │   9 / 10 Correct    │     │
│     └─────────────────────┘     │
│                                 │
│     ┌─────────────────────┐     │
│     │   +15 XP            │     │ ← XP awarded
│     │   Total XP: 345     │     │
│     └─────────────────────┘     │
│                                 │
│     ┌─────────────────────┐     │
│     │   🔥 7 Day Streak   │     │ ← Streak status
│     └─────────────────────┘     │
│                                 │
│     [ CONTINUE ]                │ ← Action button
│                                 │
└─────────────────────────────────┘
```

#### Web: Review Detail Screen (Super Admin)

```
┌───────────────────────────────────────────────────────────────────┐
│ Dashboard / Review Queue / Submission #12345                      │
├───────────────────────────────────────────────────────────────────┤
│                                                                   │
│ ┌───────────────────────────────────────────────────────────────┐ │
│ │ Submission Details                                            │ │
│ │                                                               │ │
│ │ Lesson: "Greetings and Farewells"                            │ │
│ │ Unit: Beginner Conversations                                 │ │
│ │ Submitted by: john.doe@example.com                           │ │
│ │ Submitted at: 2025-01-15 14:30 UTC                           │ │
│ │ Version: 2                                                    │ │
│ └───────────────────────────────────────────────────────────────┘ │
│                                                                   │
│ ┌───────────────────────────────────────────────────────────────┐ │
│ │ Lesson Content Preview                                        │ │
│ │                                                               │ │
│ │ Explanation:                                                  │ │
│ │ [Markdown content displayed]                                  │ │
│ │                                                               │ │
│ │ Vocabulary (5 items):                                         │ │
│ │ - ሰላም (selam) - Hello                                        │ │
│ │   🔊 Audio                                                    │ │
│ │ ...                                                           │ │
│ │                                                               │ │
│ │ Exercises (10):                                               │ │
│ │ 1. Multiple Choice: "Translate..."                           │ │
│ │    Options: ...                                               │ │
│ │ ...                                                           │ │
│ └───────────────────────────────────────────────────────────────┘ │
│                                                                   │
│ ┌───────────────────────────────────────────────────────────────┐ │
│ │ Review Actions                                                │ │
│ │                                                               │ │
│ │ [ Approve and Publish ]                                       │ │
│ │                                                               │ │
│ │ or                                                            │ │
│ │                                                               │ │
│ │ Rejection Comment:                                            │ │
│ │ ┌─────────────────────────────────────────────────────────┐  │ │
│ │ │ Please revise the third exercise prompt for clarity... │  │ │
│ │ └─────────────────────────────────────────────────────────┘  │ │
│ │ [ Reject with Comment ]                                       │ │
│ └───────────────────────────────────────────────────────────────┘ │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

---

## 11. Security Design

### 11.1 Authentication Flow

```
┌────────┐          ┌──────────┐          ┌─────────┐          ┌─────────┐
│ Client │          │ Firebase │          │ Node.js │          │Firestore│
│        │          │   Auth   │          │   API   │          │         │
└───┬────┘          └────┬─────┘          └────┬────┘          └────┬────┘
    │                    │                     │                    │
    │ 1. Sign in with    │                     │                    │
    │    email/password  │                     │                    │
    ├───────────────────>│                     │                    │
    │                    │                     │                    │
    │ 2. Return ID token │                     │                    │
    │<───────────────────┤                     │                    │
    │                    │                     │                    │
    │ 3. Store token locally (secure storage)  │                    │
    │                    │                     │                    │
    │ 4. API request with token                │                    │
    ├─────────────────────────────────────────>│                    │
    │                    │                     │                    │
    │                    │ 5. Verify token     │                    │
    │                    │<────────────────────┤                    │
    │                    │                     │                    │
    │                    │ 6. Return user info │                    │
    │                    │────────────────────>│                    │
    │                    │                     │                    │
    │                    │                     │ 7. Check role      │
    │                    │                     ├───────────────────>│
    │                    │                     │                    │
    │                    │                     │ 8. Return role     │
    │                    │                     │<───────────────────┤
    │                    │                     │                    │
    │                    │                     │ 9. Execute request │
    │                    │                     │                    │
    │ 10. Response       │                     │                    │
    │<─────────────────────────────────────────┤                    │
    │                    │                     │                    │
```

### 11.2 Authorization Matrix

| Resource | Guest | Learner | CM | SA |
|---|---|---|---|---|
| Read published lessons | ✅ | ✅ | ✅ | ✅ |
| Complete lessons (own progress) | ✅ local | ✅ | ✅ | ✅ |
| View own progress | ❌ | ✅ | ✅ | ✅ |
| Create/edit draft content | ❌ | ❌ | ✅ | ✅ |
| Submit content for review | ❌ | ❌ | ✅ | ✅ |
| View review queue | ❌ | ❌ | ❌ | ✅ |
| Approve/reject content | ❌ | ❌ | ❌ | ✅ |
| Assign/revoke admin roles | ❌ | ❌ | ❌ | ✅ |
| Suspend/reactivate accounts | ❌ | ❌ | ❌ | ✅ |
| View audit logs | ❌ | ❌ | ❌ | ✅ |

### 11.3 Token Management

**Mobile App (Flutter):**

```dart
// Store token securely using flutter_secure_storage
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  final _storage = FlutterSecureStorage();
  
  Future<void> saveToken(String token) async {
    await _storage.write(key: 'firebase_id_token', value: token);
  }
  
  Future<String?> getToken() async {
    return await _storage.read(key: 'firebase_id_token');
  }
  
  Future<void> deleteToken() async {
    await _storage.delete(key: 'firebase_id_token');
  }
}

// Auto-refresh token before it expires
class AuthService {
  Future<String> getValidToken() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw Exception('User not authenticated');
    
    // Firebase SDK automatically refreshes if needed
    return await user.getIdToken();
  }
}
```

**Web Dashboard (React):**

```typescript
// services/firebase/authService.ts
import { getAuth, onIdTokenChanged } from 'firebase/auth';

export class AuthService {
  private static tokenRefreshInterval: NodeJS.Timeout | null = null;

  static async getValidToken(): Promise<string> {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (!user) {
      throw new Error('User not authenticated');
    }
    
    // Force refresh if token is about to expire
    return await user.getIdToken(true);
  }

  static setupTokenRefresh() {
    const auth = getAuth();
    
    // Listen for token changes
    onIdTokenChanged(auth, async (user) => {
      if (user) {
        const token = await user.getIdToken();
        // Store in memory or local storage
        localStorage.setItem('firebase_id_token', token);
      } else {
        localStorage.removeItem('firebase_id_token');
      }
    });
  }
}
```

**Node.js API (Auth Middleware):**

```typescript
// middleware/authMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { getAuth } from 'firebase-admin/auth';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
  };
}

export async function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split('Bearer ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing authorization token' },
    });
  }

  try {
    const decodedToken = await getAuth().verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email!,
    };
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' },
    });
  }
}
```

### 11.4 API Security Best Practices

```typescript
// Rate limiting
import rateLimit from 'express-rate-limit';

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP',
});

app.use('/api/', apiLimiter);

// Helmet for security headers
import helmet from 'helmet';
app.use(helmet());

// CORS configuration
import cors from 'cors';
app.use(cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true,
}));

// Input validation with Zod
import { z } from 'zod';

const CompleteLessonSchema = z.object({
  lessonId: z.string().min(1),
  score: z.number().min(0).max(100),
  accuracy: z.number().min(0).max(1),
  answers: z.array(z.object({
    exerciseId: z.string(),
    userAnswer: z.any(),
    isCorrect: z.boolean(),
    timeSpentMs: z.number().min(0),
  })),
  completedAt: z.string().datetime(),
});

// Use in controller
export async function completeLesson(req: Request, res: Response) {
  try {
    const validatedData = CompleteLessonSchema.parse(req.body);
    // Process request with validated data
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body',
          details: error.errors,
        },
      });
    }
  }
}
```

---

## 12. Performance Design

### 12.1 Firestore Query Optimization

**Indexed Queries:**

```typescript
// Efficient query: uses composite index (profileId + languageId + createdAt)
const xpTransactions = await firestore
  .collection('xpTransactions')
  .where('profileId', '==', profileId)
  .where('languageId', '==', languageId)
  .orderBy('createdAt', 'desc')
  .limit(50)
  .get();

// Efficient query: uses composite index (unitId + status + sequence)
const lessons = await firestore
  .collection('lessons')
  .where('unitId', '==', unitId)
  .where('status', '==', 'published')
  .orderBy('sequence', 'asc')
  .get();
```

**Avoid Large Collection Scans:**

```typescript
// ❌ BAD: Full collection scan
const allLessons = await firestore.collection('lessons').get();

// ✅ GOOD: Query with filter
const publishedLessons = await firestore
  .collection('lessons')
  .where('status', '==', 'published')
  .where('unitId', '==', unitId)
  .get();
```

### 12.2 Mobile App Performance

**Caching Strategy:**

```dart
// Use Riverpod's caching to avoid redundant fetches
final lessonProvider = FutureProvider.family<Lesson, String>((ref, lessonId) async {
  // This result is cached automatically by Riverpod
  final repo = ref.watch(lessonRepositoryProvider);
  return repo.getLessonById(lessonId);
});

// Firestore offline persistence
await FirebaseFirestore.instance.settings = const Settings(
  persistenceEnabled: true,
  cacheSizeBytes: Settings.CACHE_SIZE_UNLIMITED,
);
```

**Lazy Loading:**

```dart
// Load exercises only when user starts lesson
class LessonExerciseScreen extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final exercisesAsync = ref.watch(exercisesProvider(lessonId));
    
    return exercisesAsync.when(
      data: (exercises) => ExerciseList(exercises: exercises),
      loading: () => LoadingIndicator(),
      error: (error, stack) => ErrorWidget(error),
    );
  }
}
```

### 12.3 Web Dashboard Performance

**React Query Caching:**

```typescript
// hooks/useContent.ts
import { useQuery } from '@tanstack/react-query';

export function useLessons(unitId: string) {
  return useQuery({
    queryKey: ['lessons', unitId],
    queryFn: () => contentApi.getLessonsByUnit(unitId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });
}
```

**Code Splitting:**

```typescript
// routes/index.tsx
import { lazy, Suspense } from 'react';

const ReviewQueuePage = lazy(() => import('../pages/approval/ReviewQueuePage'));
const AuditLogsPage = lazy(() => import('../pages/admin/AuditLogsPage'));

// Routes wrap lazy-loaded components in Suspense
<Route
  path="approval/queue"
  element={
    <Suspense fallback={<LoadingSpinner />}>
      <ReviewQueuePage />
    </Suspense>
  }
/>
```

### 12.4 API Performance

**Database Connection Pooling:**

```typescript
// Firebase Admin SDK automatically manages connection pooling
// No manual configuration needed for Firestore
```

**Response Caching (for static data):**

```typescript
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes

export async function getLanguages(req: Request, res: Response) {
  const cacheKey = 'languages:all';
  
  // Check cache first
  const cached = cache.get(cacheKey);
  if (cached) {
    return res.json({ success: true, data: cached });
  }
  
  // Fetch from Firestore
  const languages = await languageRepo.getAll();
  
  // Cache result
  cache.set(cacheKey, languages);
  
  return res.json({ success: true, data: languages });
}
```

---

## End of Phase 2 Design Document

This design document provides the complete technical blueprint for implementing the EthioLingo application based on the Phase 1 requirements. It includes:

✅ Complete folder structures for Flutter, React, and Node.js  
✅ Detailed Firestore schema with field types, indexes, and security rules  
✅ Full API contract with TypeScript interfaces  
✅ State machines for content workflow and lesson attempts  
✅ Design pattern implementations with code examples  
✅ UI/UX specifications with screen flows  
✅ Security and performance design

**Next Step:** Phase 3 — Implementation, where development will follow this design document to build the complete system.

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-15  
**Total Pages:** 57  
**Word Count:** ~12,000
