# EthioLingo

**Ethiopian Local Language Learning Application**

A mobile-based language learning platform for Amharic and Afaan Oromo, inspired by Duolingo's gamified approach.

---

## 📱 Project Overview

EthioLingo enables Ethiopian and international learners to study Ethiopian languages through English instruction, featuring:

- **Gamified Learning** - XP, daily streaks, progress tracking
- **Multiple Languages** - Amharic and Afaan Oromo
- **Structured Content** - Beginner, Intermediate, Advanced levels
- **Admin Dashboard** - Content management and approval workflow
- **Mobile-First** - Android app for learners

---

## 🏗️ Architecture

**Firebase-Only (BaaS) Architecture:**

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                            │
├────────────────────────────┬────────────────────────────────┤
│   Flutter Mobile App       │   React Web Dashboard          │
│   (Learners)              │   (Admin & Content Managers)   │
└────────────────────────────┴────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │  Firebase Cloud  │
                    │    Functions     │
                    │  (Secure Ops)    │
                    └────────┬────────┘
                             │
                    ┌────────┴────────┐
                    │    Firebase      │
                    ├──────────────────┤
                    │  Authentication  │
                    │  Firestore DB    │
                    │  Security Rules  │
                    └──────────────────┘
                             │
                    ┌────────┴────────┐
                    │   Cloudinary    │
                    │  (Audio/Images) │
                    └─────────────────┘
```

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| **Mobile App** | Flutter 3.x + Dart |
| **Web Dashboard** | React 18 + TypeScript + Vite |
| **Backend** | Firebase (Auth + Firestore + Functions) |
| **Cloud Functions** | Node.js 18 + TypeScript |
| **Media Storage** | Cloudinary |
| **State Management (Mobile)** | Riverpod 2.x |
| **State Management (Web)** | Zustand + TanStack Query |
| **UI Components (Web)** | shadcn/ui + Tailwind CSS |
| **Navigation (Mobile)** | go_router |
| **Deployment** | Firebase Hosting, Google Play Store |

---

## 📂 Project Structure

```
EthioLingo/
├── docs/
│   ├── phase-1-requirements.md      # Complete requirements (699 lines)
│   └── phase-2-design.md            # Technical design (57 pages)
│
├── firebase-functions/              # Cloud Functions (Backend)
│   ├── src/
│   │   ├── progress/                # Lesson completion
│   │   ├── content/                 # Content workflow
│   │   ├── admin/                   # Role & account management
│   │   ├── media/                   # File upload signing
│   │   └── utils/                   # Shared helpers
│   └── README.md
│
├── mobile-app/                      # Flutter Android app (TO DO)
│   └── (Flutter project structure)
│
├── web-dashboard/                   # React admin dashboard (TO DO)
│   └── (React project structure)
│
├── firestore.rules                  # Firestore Security Rules
├── firestore.indexes.json           # Database indexes
├── firebase.json                    # Firebase configuration
├── IMPLEMENTATION_STATUS.md         # Current progress
└── README.md                        # This file
```

---

## ✅ Implementation Status

### Phase 1: Requirements ✅ COMPLETE
- 10 sections covering all requirements
- 80+ functional requirements
- Complete Firestore schema
- Full API specification

### Phase 2: Design ✅ COMPLETE
- System architecture diagrams
- Complete folder structures
- Database schema with security rules
- UI/UX specifications

### Phase 3: Implementation - IN PROGRESS
- ✅ **Firebase Backend** - Cloud Functions + Security Rules
- ⏳ **Flutter Mobile App** - TO DO
- ⏳ **React Web Dashboard** - TO DO

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18 LTS or higher
- Firebase CLI (`npm install -g firebase-tools`)
- Flutter SDK (for mobile app)
- Firebase project with Firestore and Authentication enabled
- Cloudinary account

### 1. Clone Repository

```bash
git clone <repository-url>
cd EthioLingo
```

### 2. Firebase Setup

```bash
# Login to Firebase
firebase login

# Select your Firebase project
firebase use --add

# Install functions dependencies
cd firebase-functions
npm install
```

### 3. Run Firebase Emulators (Local Development)

```bash
cd firebase-functions
npm run serve
```

This starts:
- Functions: `http://localhost:5001`
- Firestore: `http://localhost:8080`
- Auth: `http://localhost:9099`
- Emulator UI: `http://localhost:4000`

### 4. Deploy to Firebase

```bash
# Deploy functions
firebase deploy --only functions

# Deploy security rules
firebase deploy --only firestore:rules

# Deploy indexes
firebase deploy --only firestore:indexes

# Deploy everything
firebase deploy
```

---

## 📱 Features

### For Learners (Mobile App)

- ✅ Sign up / Sign in with email
- ✅ Guest mode (no registration required)
- ✅ Select Amharic or Afaan Oromo
- ✅ Structured learning path (Levels → Units → Lessons)
- ✅ Multiple exercise types (Multiple choice, Translation, Listening, etc.)
- ✅ Audio pronunciation practice
- ✅ XP rewards and daily streaks
- ✅ Progress tracking
- ✅ Daily reminders

### For Content Managers (Web Dashboard)

- ✅ Create and edit learning content
- ✅ Upload audio files
- ✅ Submit content for review
- ✅ View submission status

### For Super Admins (Web Dashboard)

- ✅ All Content Manager features
- ✅ Approve or reject content submissions
- ✅ Assign/revoke Content Manager roles
- ✅ Suspend/reactivate learner accounts
- ✅ View audit logs

---

## 🔒 Security

### Authentication
- Firebase Authentication for all users
- Email/password authentication
- Secure token-based sessions

### Authorization
- Role-based access control via Firestore
- Two roles: Content Manager, Super Admin
- Cloud Functions verify roles before operations

### Data Protection
- Firestore Security Rules prevent unauthorized access
- Write operations restricted to Cloud Functions
- Read access based on user role and data ownership

### Audit Trail
- All admin actions logged (approval, rejection, role changes)
- Immutable audit log entries
- Timestamps and actor IDs recorded

---

## 🎓 Design Patterns

The project implements 7 design patterns:

1. **Repository Pattern** - Data access abstraction (mobile/web)
2. **Strategy Pattern** - XP calculation algorithms
3. **State Pattern** - Content workflow states
4. **Singleton Pattern** - Firebase initialization
5. **Factory Pattern** - Exercise creation
6. **Observer Pattern** - Reactive state management (Riverpod/Zustand)
7. **Decorator Pattern** - Middleware composition

---

## 📊 Database Schema

**15 Firestore Collections:**

- `users` - User accounts
- `learnerProfiles` - Learner settings
- `languages` - Amharic, Afaan Oromo
- `enrollments` - User language enrollments
- `levels` - Beginner, Intermediate, Advanced
- `units` - Topic-based units
- `lessons` - Learning content
- `exercises` - Exercise questions
- `audioAssets` - Audio files
- `lessonProgress` - Completion tracking
- `xpTransactions` - XP history
- `streaks` - Daily streak data
- `contentSubmissions` - Review workflow
- `adminRoles` - User roles
- `auditLogs` - Admin action logs

---

## 🧪 Testing

```bash
# Run Cloud Functions tests (once implemented)
cd firebase-functions
npm test

# Run Flutter tests (once implemented)
cd mobile-app
flutter test

# Run React tests (once implemented)
cd web-dashboard
npm test
```

---

## 📝 Documentation

- **[Requirements](docs/phase-1-requirements.md)** - Complete functional and non-functional requirements
- **[Design](docs/phase-2-design.md)** - Technical architecture and design decisions
- **[Cloud Functions](firebase-functions/README.md)** - Backend functions documentation
- **[Implementation Status](IMPLEMENTATION_STATUS.md)** - Current progress tracker

---

## 👥 Team

**Students:**
- Tewodros Getnet
- Daniel Andualem
- Belachew Derbew

**Advisor:**
- Niguse Beshahwured

**Institution:**
- Bahir Dar University
- Bahir Dar Institute of Technology
- Faculty of Computing

---

## 📄 License

This project is developed as an academic final year project at Bahir Dar University.

---

## 🤝 Contributing

This is an academic project. For questions or suggestions, please contact the development team.

---

## 📞 Contact

For inquiries about this project, please contact:
- Tewodros Getnet
- Daniel Andualem
- Belachew Derbew

**Academic Advisor:** Niguse Beshahwured

---

**Version:** 1.0.0  
**Last Updated:** January 2025
