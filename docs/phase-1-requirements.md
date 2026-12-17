# EthioLingo — Phase 1: Requirements Document

**Project:** Ethiopian Local Language Learning Application (EthioLingo)  
**Version:** 1.0  
**Date:** 2025  
**Authors:** Tewodros Getnet, Daniel Andualem, Belachew Derbew  
**Advisor:** Niguse Beshahwured  
**Institution:** Bahir Dar University — Bahir Dar Institute of Technology, Faculty of Computing  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Actors](#2-actors)
3. [Functional Requirements](#3-functional-requirements)
4. [Non-Functional Requirements](#4-non-functional-requirements)
5. [Business Rules](#5-business-rules)
6. [System Constraints](#6-system-constraints)
7. [Use Cases](#7-use-cases)
8. [Data Requirements](#8-data-requirements)
9. [API Requirements](#9-api-requirements)
10. [Security Requirements](#10-security-requirements)

---

## 1. Project Overview

### 1.1 Purpose

EthioLingo is a mobile-based language learning application that enables Ethiopian and
international learners to study selected Ethiopian languages through English as the
instructional language. It is inspired by the gamified learning model of Duolingo, adapted
for Amharic and Afaan Oromo as the initial target languages.

### 1.2 System Components

The system consists of three connected components:

```
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│  Flutter Mobile App │    │  React Web Dashboard │    │  Node.js REST API   │
│  (Android)          │    │  (Admin + CM)        │    │  (Trusted Backend)  │
│                     │    │                      │    │                     │
│  Target: Learners   │    │  Target: Super Admin │    │  Handles: Content   │
│  and Guests         │    │  and Content Managers│    │  approval, roles,   │
│                     │    │                      │    │  media signing,     │
│                     │    │                      │    │  progress sync      │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
          │                          │                          │
          └──────────────────────────┴──────────────────────────┘
                                     │
                    ┌────────────────┴─────────────────┐
                    │         Firebase Backend          │
                    │  Authentication  │  Firestore     │
                    └───────────────────────────────────┘
                                     │
                    ┌────────────────┴─────────────────┐
                    │            Cloudinary             │
                    │      Audio Files │ Images         │
                    └───────────────────────────────────┘
```

### 1.3 Technology Stack

| Layer | Technology |
|---|---|
| Mobile app | Flutter 3.x + Dart |
| Web dashboard | React 18 + TypeScript + Vite |
| REST API | Node.js 20 LTS + Express + TypeScript |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Media storage | Cloudinary |
| Mobile state management | Riverpod 2.x |
| Web state management | Zustand + TanStack Query |
| UI components (web) | shadcn/ui + Tailwind CSS |
| Forms (web) | React Hook Form + Zod |
| HTTP client (mobile) | Dio |
| Navigation (mobile) | go_router |
| Models (mobile) | freezed + json_serializable |
| Web hosting | Vercel |
| API hosting | Railway |
| CI/CD | GitHub Actions |

### 1.4 Scope

**In scope:**
- Android mobile learner application
- Web-based administration and content management dashboard
- Node.js REST API for trusted backend operations
- Amharic and Afaan Oromo as target learning languages
- English as the sole instructional language
- Gamification: XP, daily streak, daily goals, reminders
- Content governance: draft → review → approve → publish workflow

**Out of scope:**
- iOS application (future release)
- Offline-first / lesson download feature (future release)
- Automated pronunciation scoring (excluded unless a validated
  speech service for Amharic and Afaan Oromo is confirmed)
- Payment or subscription features
- Public leaderboards
- Desktop learner application

---

## 2. Actors

| ID | Actor | Description | Access Point |
|---|---|---|---|
| A-01 | Guest | Unregistered user exploring the app | Mobile app |
| A-02 | Learner | Registered user studying a target language | Mobile app |
| A-03 | Content Manager (CM) | Creates and edits learning content | Web dashboard |
| A-04 | Super Administrator (SA) | Approves content, manages roles, monitors learners | Web dashboard |
| A-05 | System | Automated actions: XP award, streak update, audit logging | API + Firestore |

### 2.1 Actor Relationships

```
Guest
  └── can register → becomes Learner
  └── can study lessons in guest mode

Learner
  └── can enroll in up to 2 target languages
  └── shares one streak across all enrollments

Content Manager
  └── created and managed by Super Administrator
  └── cannot approve or publish content

Super Administrator
  └── has all Content Manager permissions
  └── additionally: approve, publish, assign roles, manage accounts
```

---

## 3. Functional Requirements

Priority levels: **High (H)** | **Medium (M)** | **Low (L)**

---

### 3.1 Onboarding and Language Selection

| ID | Requirement | Priority |
|---|---|---|
| FR-01.1 | The system shall display a welcome screen on first app launch | H |
| FR-01.2 | The system shall allow a user to continue as a guest without registering | H |
| FR-01.3 | The system shall allow a user to select English as the instructional language on first launch | H |
| FR-01.4 | The system shall allow a user to select Amharic or Afaan Oromo as a target language | H |
| FR-01.5 | The system shall allow a registered learner to enroll in a second target language from the same account | H |
| FR-01.6 | The system shall maintain separate learning progress for each enrolled target language | H |
| FR-01.7 | The system shall display the learner's active target language on the home screen | H |
| FR-01.8 | The system shall allow a learner to switch between enrolled languages from the home screen | H |

---

### 3.2 Authentication

| ID | Requirement | Priority |
|---|---|---|
| FR-02.1 | The system shall allow a user to register with email and password | H |
| FR-02.2 | The system shall allow a registered user to sign in with email and password | H |
| FR-02.3 | The system shall allow a signed-in user to sign out | H |
| FR-02.4 | The system shall allow a user to request a password reset via email | M |
| FR-02.5 | When a guest registers, the system shall offer to transfer eligible guest progress to the new account | H |
| FR-02.6 | The system shall reject sign-in with invalid credentials and display a clear error message | H |
| FR-02.7 | The system shall prevent duplicate account registration with the same email | H |
| FR-02.8 | Admin and Content Manager sign-in shall occur through the web dashboard only | H |

---

### 3.3 Learning Content Structure

| ID | Requirement | Priority |
|---|---|---|
| FR-03.1 | Each target language shall be organized into Beginner, Intermediate, and Advanced levels | H |
| FR-03.2 | Each level shall contain one or more topic-based units | H |
| FR-03.3 | Each unit shall contain one or more lessons | H |
| FR-03.4 | Each lesson shall contain an explanation, vocabulary list, example sentences, audio references, and exercises | H |
| FR-03.5 | A learner shall be able to access any available lesson within their current level in any order | H |
| FR-03.6 | A learner shall be required to pass the current level assessment to unlock the next level | H |
| FR-03.7 | Locked levels shall be visually indicated as locked on the learning path screen | H |

---

### 3.4 Lesson Experience

| ID | Requirement | Priority |
|---|---|---|
| FR-04.1 | The system shall display the lesson explanation, vocabulary, and examples before exercises begin | H |
| FR-04.2 | The system shall play native-speaker audio for vocabulary items and example sentences | H |
| FR-04.3 | The system shall present exercises one at a time in a defined sequence | H |
| FR-04.4 | The system shall provide immediate feedback after each exercise response | H |
| FR-04.5 | The system shall show the correct answer and an explanation when a learner answers incorrectly | H |
| FR-04.6 | The system shall allow unlimited retries on lesson exercises without a hearts or lives restriction | H |
| FR-04.7 | The system shall mark a lesson as complete when all exercises in the lesson are finished | H |
| FR-04.8 | The system shall display a lesson completion summary showing score, XP earned, and streak status | H |

---

### 3.5 Exercise Types

| ID | Requirement | Priority |
|---|---|---|
| FR-05.1 | The system shall provide multiple-choice exercises with one correct answer | H |
| FR-05.2 | The system shall provide translation exercises from English to the target language | H |
| FR-05.3 | The system shall provide translation exercises from the target language to English | H |
| FR-05.4 | The system shall provide listening exercises where the learner identifies a word or phrase from audio | H |
| FR-05.5 | The system shall provide matching exercises pairing words with their translations or meanings | H |
| FR-05.6 | The system shall provide sentence-building exercises using selectable word tiles | H |

---

### 3.6 Pronunciation Practice

| ID | Requirement | Priority |
|---|---|---|
| FR-06.1 | The system shall play native-speaker audio for the target word or sentence | H |
| FR-06.2 | The system shall allow a learner to record their own voice using the device microphone | M |
| FR-06.3 | The system shall allow a learner to replay their recording alongside the native audio for self-comparison | M |
| FR-06.4 | If microphone permission is denied, the system shall explain how to enable it and allow audio listening only | M |
| FR-06.5 | Automated pronunciation scoring is excluded from this release | L |

---

### 3.7 Gamification

| ID | Requirement | Priority |
|---|---|---|
| FR-07.1 | The system shall award XP to a learner upon successfully completing a lesson | H |
| FR-07.2 | The system shall award XP upon passing a level assessment | H |
| FR-07.3 | XP values per activity type shall be configurable in the system without a code change | H |
| FR-07.4 | The system shall ensure completing the same lesson more than once does not award XP again | H |
| FR-07.5 | The system shall maintain one shared daily streak across all enrolled languages for a registered learner | H |
| FR-07.6 | The streak shall increment by one when a learner completes a qualifying activity on a calendar day | H |
| FR-07.7 | The streak shall reset to zero if no qualifying activity is completed on a calendar day | H |
| FR-07.8 | The system shall display the current XP total, streak count, and daily goal progress on the home screen | H |
| FR-07.9 | The system shall allow a learner to set a custom daily XP goal | M |
| FR-07.10 | The system shall display encouraging feedback messages on lesson completion | M |

---

### 3.8 Progress Tracking

| ID | Requirement | Priority |
|---|---|---|
| FR-08.1 | The system shall display the learner's current level per enrolled language | H |
| FR-08.2 | The system shall display completed and remaining lessons per unit | H |
| FR-08.3 | The system shall display the score achieved on each completed lesson | M |
| FR-08.4 | The system shall display accuracy percentage per completed lesson | M |
| FR-08.5 | The system shall display a weekly learning activity summary | M |
| FR-08.6 | The system shall display total XP earned per language | H |

---

### 3.9 Reminders

| ID | Requirement | Priority |
|---|---|---|
| FR-09.1 | The system shall allow a learner to enable daily learning reminders | M |
| FR-09.2 | The system shall allow a learner to set a preferred reminder time | M |
| FR-09.3 | The system shall allow a learner to disable reminders | M |
| FR-09.4 | The system shall request notification permission from the device before scheduling reminders | M |

---

### 3.10 Content Management — Web Dashboard

| ID | Requirement | Priority |
|---|---|---|
| FR-10.1 | A Content Manager shall be able to create a new language entry | H |
| FR-10.2 | A Content Manager shall be able to create a new level under a language | H |
| FR-10.3 | A Content Manager shall be able to create a new unit under a level | H |
| FR-10.4 | A Content Manager shall be able to create a new lesson under a unit | H |
| FR-10.5 | A Content Manager shall be able to add vocabulary items to a lesson | H |
| FR-10.6 | A Content Manager shall be able to add exercises to a lesson | H |
| FR-10.7 | A Content Manager shall be able to upload audio files linked to vocabulary and sentences | H |
| FR-10.8 | A Content Manager shall be able to save content as a draft without submitting for review | H |
| FR-10.9 | A Content Manager shall be able to submit a draft for Super Administrator review | H |
| FR-10.10 | A Content Manager shall be able to edit draft or rejected content | H |
| FR-10.11 | A Content Manager shall not be able to publish content directly | H |
| FR-10.12 | A Content Manager shall not be able to edit content that is currently published or pending review | H |

---

### 3.11 Content Approval Workflow

| ID | Requirement | Priority |
|---|---|---|
| FR-11.1 | Submitted content shall immediately enter a pending review state | H |
| FR-11.2 | The Super Administrator shall be able to view all pending submissions in a review queue | H |
| FR-11.3 | The Super Administrator shall be able to preview the full content of a submission before deciding | H |
| FR-11.4 | The Super Administrator shall be able to approve a pending submission | H |
| FR-11.5 | The Super Administrator shall be able to reject a submission and provide a written comment | H |
| FR-11.6 | Approved content shall become published and immediately visible to learners | H |
| FR-11.7 | Rejected content shall be returned to the Content Manager for revision with the reviewer comment | H |
| FR-11.8 | The currently published version shall remain live while an update to it is pending review | H |
| FR-11.9 | All approval and rejection decisions shall be recorded in an audit log with actor ID and timestamp | H |

---

### 3.12 Role and Account Management — Web Dashboard

| ID | Requirement | Priority |
|---|---|---|
| FR-12.1 | The Super Administrator shall be able to create Content Manager accounts | H |
| FR-12.2 | The Super Administrator shall be able to disable a Content Manager account | H |
| FR-12.3 | The Super Administrator shall be able to reactivate a disabled Content Manager account | H |
| FR-12.4 | A Content Manager shall not be able to assign, modify, or view roles | H |
| FR-12.5 | The Super Administrator shall be able to search learner accounts by email or display name | H |
| FR-12.6 | The Super Administrator shall be able to view a learner's profile, enrolled languages, XP, and streak | M |
| FR-12.7 | The Super Administrator shall be able to suspend a learner account | H |
| FR-12.8 | The Super Administrator shall be able to reactivate a suspended learner account | H |

---

## 4. Non-Functional Requirements

| ID | Attribute | Requirement | Priority |
|---|---|---|---|
| NFR-01 | Performance | Lesson screens and published content shall load within 3 seconds on a standard 4G connection | H |
| NFR-02 | Performance | The admin dashboard shall load content lists within 2 seconds on a standard broadband connection | H |
| NFR-03 | Availability | The system shall display a clear error state when a network request fails, with a retry option | H |
| NFR-04 | Security | All API routes shall require a verified Firebase Authentication ID token | H |
| NFR-05 | Security | Role-based access shall be enforced on the backend and in Firestore Security Rules, not only in the UI | H |
| NFR-06 | Security | Passwords shall never be stored in Firestore; Firebase Authentication manages all credentials | H |
| NFR-07 | Security | Private service-account credentials shall never be embedded in the mobile app or browser code | H |
| NFR-08 | Privacy | The system shall collect only data required for learning and administration purposes | H |
| NFR-09 | Privacy | Learner audio recordings shall be accessible only to the owner | H |
| NFR-10 | Usability | The mobile UI shall be usable by a first-time learner without requiring a tutorial | H |
| NFR-11 | Usability | The admin dashboard shall provide inline validation feedback on all form fields | H |
| NFR-12 | Maintainability | All learning content shall be manageable through the dashboard without a mobile app code change | H |
| NFR-13 | Scalability | The Firestore schema shall support adding new target languages without structural redesign | M |
| NFR-14 | Compatibility | The Flutter app shall support Android 6.0 (API level 23) and above | H |
| NFR-15 | Auditability | All content approval decisions and admin role changes shall be logged with actor ID and timestamp | H |
| NFR-16 | Reliability | XP shall not be awarded more than once for the same lesson completion event | H |

---

## 5. Business Rules

| ID | Rule Name | Description |
|---|---|---|
| BR-01 | Instructional language | English is the only instructional language in this release |
| BR-02 | Target languages | Amharic and Afaan Oromo are the only target languages in this release |
| BR-03 | Multiple enrollments | One learner account may enroll in both Amharic and Afaan Oromo simultaneously |
| BR-04 | Separate progress | Each enrolled language maintains completely independent progress, XP, and level |
| BR-05 | Level structure | Each language has exactly three levels: Beginner, Intermediate, Advanced |
| BR-06 | Flexible lesson access | A learner may access lessons within their current level in any order |
| BR-07 | Level gate | A learner must pass the level assessment with the configured passing score to unlock the next level |
| BR-08 | Guest progress | Guest progress is associated with a temporary local profile; on registration, the system offers to transfer it |
| BR-09 | Shared streak | One streak is maintained per registered learner account across all enrolled languages |
| BR-10 | Streak qualifying activity | Completing at least one lesson counts as the qualifying daily activity for the streak |
| BR-11 | Streak reset | Missing a full calendar day resets the streak count to zero |
| BR-12 | XP idempotency | Completing the same lesson a second time does not award XP again |
| BR-13 | Unlimited retries | Lesson exercises have no attempt limit; there is no hearts or lives mechanic |
| BR-14 | Content gate | No content is visible to learners without Super Administrator approval and publication |
| BR-15 | Published version protection | An update submitted for review does not replace the currently published version until approved |
| BR-16 | Role boundary | Content Managers cannot approve, publish, or manage administrative roles |
| BR-17 | Audit permanence | Audit log entries for approvals, rejections, and role changes cannot be deleted or edited |

---

## 6. System Constraints

| ID | Constraint |
|---|---|
| C-01 | The mobile app targets Android only in this release |
| C-02 | English is the only instructional language in this release |
| C-03 | No payment, subscription, or in-app purchase features |
| C-04 | No public leaderboards |
| C-05 | No offline lesson download feature in this release |
| C-06 | Automated pronunciation scoring is excluded unless a validated speech service is confirmed |
| C-07 | No dedicated desktop learner application |
| C-08 | The admin dashboard is web-only |

---

## 7. Use Cases

### 7.1 Use Case List

| ID | Use Case | Primary Actor | Priority |
|---|---|---|---|
| UC-01 | Onboard as guest | Guest | H |
| UC-02 | Register account | Guest | H |
| UC-03 | Sign in | Learner | H |
| UC-04 | Select or add target language | Learner / Guest | H |
| UC-05 | Study a lesson | Learner / Guest | H |
| UC-06 | Complete level assessment | Learner / Guest | H |
| UC-07 | Practice pronunciation | Learner | M |
| UC-08 | View learning progress | Learner | H |
| UC-09 | Set daily reminder | Learner | M |
| UC-10 | Create and edit content | Content Manager | H |
| UC-11 | Submit content for review | Content Manager | H |
| UC-12 | Review and approve or reject content | Super Administrator | H |
| UC-13 | Manage Content Manager accounts | Super Administrator | H |
| UC-14 | Manage learner accounts | Super Administrator | H |
| UC-15 | View audit logs | Super Administrator | M |

---

### 7.2 Use Case Detail

---

#### UC-01: Onboard as Guest

| Field | Detail |
|---|---|
| **Primary Actor** | Guest |
| **Description** | A new user opens the app and begins learning without creating an account |
| **Precondition** | App is installed; published content is available |
| **Postcondition** | Guest profile is initialized locally; learner reaches the learning home screen |
| **Basic Flow** | 1. Open app → 2. Select "Continue as Guest" → 3. Select instructional language (English) → 4. Select target language → 5. Land on learning home screen |
| **Alternative Flow** | If no published content is available, display a message and allow retry |

---

#### UC-02: Register Account

| Field | Detail |
|---|---|
| **Primary Actor** | Guest |
| **Description** | Guest creates a registered learner account |
| **Precondition** | Network is available |
| **Postcondition** | Authenticated account session is established; profile is created in Firestore |
| **Basic Flow** | 1. Tap "Register" → 2. Enter email and password → 3. Submit → 4. Firebase creates account → 5. System creates learner profile in Firestore → 6. If guest progress exists, offer to transfer |
| **Alternative Flow** | Duplicate email shows clear error; invalid password shows validation message |

---

#### UC-05: Study a Lesson

| Field | Detail |
|---|---|
| **Primary Actor** | Learner / Guest |
| **Description** | Learner opens a lesson, studies content, completes exercises, and receives a completion result |
| **Precondition** | Lesson is published; learner is at or above the lesson's level |
| **Postcondition** | Lesson progress is saved; XP is awarded if first completion; streak is updated |
| **Basic Flow** | 1. Select lesson from learning path → 2. Read explanation and vocabulary → 3. Play audio examples → 4. Answer exercises one by one → 5. Receive feedback per answer → 6. Complete all exercises → 7. View completion summary with score and XP |
| **Alternative Flow** | Incorrect answer shows correct answer and explanation; learner retries the same exercise |

---

#### UC-06: Complete Level Assessment

| Field | Detail |
|---|---|
| **Primary Actor** | Learner / Guest |
| **Description** | Learner takes the level assessment to unlock the next level |
| **Precondition** | Assessment is published; learner is in the current level |
| **Postcondition** | If passed, next level is unlocked; result is saved to Firestore |
| **Basic Flow** | 1. Select level assessment → 2. Answer all assessment exercises → 3. Submit → 4. System calculates score → 5. If score >= passing threshold, unlock next level → 6. Display result |
| **Alternative Flow** | If learner does not pass, display score and recommended lessons to review; allow retry |

---

#### UC-11: Submit Content for Review

| Field | Detail |
|---|---|
| **Primary Actor** | Content Manager |
| **Description** | Content Manager submits a draft lesson for Super Administrator review |
| **Precondition** | Content Manager is authenticated; content is in Draft state |
| **Postcondition** | Content state changes to PendingReview; Super Administrator sees it in the review queue |
| **Basic Flow** | 1. Open draft content → 2. Review all fields → 3. Click "Submit for Review" → 4. System validates required fields → 5. System calls API to change state to PendingReview → 6. Confirmation displayed |
| **Alternative Flow** | If required fields are missing, validation errors are shown and submission is blocked |

---

#### UC-12: Review and Approve or Reject Content

| Field | Detail |
|---|---|
| **Primary Actor** | Super Administrator |
| **Description** | Super Administrator reviews a pending content submission and approves or rejects it |
| **Precondition** | Super Administrator is authenticated; content is in PendingReview state |
| **Postcondition** | Approved: content becomes Published and visible to learners. Rejected: content returns to Content Manager with comments |
| **Basic Flow** | 1. Open review queue → 2. Select submission → 3. Preview all content fields, audio, and exercises → 4. Click "Approve" or "Reject" → 5. If rejecting, enter comment → 6. Confirm → 7. System calls API to process decision → 8. Audit log entry created |
| **Alternative Flow** | If approval validation fails, system prevents publication and shows error |

---

## 8. Data Requirements

### 8.1 Core Firestore Collections

```
users/{userId}
  Fields: userId, email, status (active|suspended), createdAt

learnerProfiles/{profileId}
  Fields: profileId, userId, displayName,
          familiarLanguageCode, dailyGoalXP,
          reminderEnabled, reminderTime, createdAt

languages/{languageId}
  Fields: languageId, name, code (am|om),
          isActive, createdAt

enrollments/{enrollmentId}
  Fields: enrollmentId, profileId, languageId,
          status, enrolledAt

levels/{levelId}
  Fields: levelId, languageId, name (Beginner|Intermediate|Advanced),
          sequence (1|2|3), assessmentId

units/{unitId}
  Fields: unitId, levelId, title, sequence

lessons/{lessonId}
  Fields: lessonId, unitId, title, explanation,
          status (draft|pendingReview|published|rejected),
          version, updatedAt

exercises/{exerciseId}
  Fields: exerciseId, lessonId, type
          (multipleChoice|translation|listening|matching|sentenceBuilder),
          prompt, options, answerData, sequence, audioAssetId

audioAssets/{audioId}
  Fields: audioId, languageId, cloudinaryUrl,
          cloudinaryPublicId, transcript, speakerInfo

lessonProgress/{progressId}
  Fields: progressId, profileId, lessonId,
          score, status (completed|inProgress),
          completedAt, attempts

xpTransactions/{transactionId}
  Fields: transactionId, profileId, languageId,
          amount, reason, lessonId, createdAt

streaks/{profileId}
  Fields: profileId, currentCount,
          lastQualifiedDate, updatedAt

contentSubmissions/{submissionId}
  Fields: submissionId, contentId, contentType,
          submittedBy, reviewStatus
          (pending|approved|rejected),
          reviewerId, reviewerComment,
          submittedAt, reviewedAt, version

adminRoles/{userId}
  Fields: userId, roleName (superAdmin|contentManager),
          assignedBy, assignedAt, isActive

auditLogs/{logId}
  Fields: logId, actorId, action, targetId,
          targetType, details, timestamp
```

### 8.2 Key Data Relationships

```
UserAccount (1) ──────── (1) LearnerProfile
LearnerProfile (1) ───── (many) Enrollments
Enrollment (many) ─────── (1) Language
Language (1) ──────────── (many) Levels
Level (1) ─────────────── (many) Units
Unit (1) ──────────────── (many) Lessons
Lesson (1) ─────────────── (many) Exercises
Lesson (1) ─────────────── (many) LessonProgress (one per learner)
LearnerProfile (1) ─────── (1) Streak
LearnerProfile (1) ─────── (many) XPTransactions
Exercise (many) ──────── (1) AudioAsset (optional)
ContentSubmission (1) ─── (1) Lesson or Exercise (the submitted content)
AdminRole (1) ──────────── (1) UserAccount
```

---

## 9. API Requirements

The Node.js REST API handles only operations that require a trusted server-side environment.
Direct Firestore reads from clients are allowed for public content.

### 9.1 API Base URL

```
Production: https://api.ethiolingo.com
Development: http://localhost:3000
```

### 9.2 Authentication

All API routes require:
```
Header: Authorization: Bearer <Firebase ID Token>
```

The API verifies the token using the Firebase Admin SDK on every request.

### 9.3 Required Endpoints

#### Progress

| Method | Path | Actor | Description |
|---|---|---|---|
| POST | /api/progress/complete-lesson | Learner | Save lesson completion and award XP if first completion |

#### Content Workflow

| Method | Path | Actor | Description |
|---|---|---|---|
| POST | /api/content/submit | CM | Submit draft content for review |
| POST | /api/content/approve | SA | Approve a pending submission |
| POST | /api/content/reject | SA | Reject a submission with a comment |

#### Media

| Method | Path | Actor | Description |
|---|---|---|---|
| POST | /api/media/sign-upload | CM / SA | Get a signed Cloudinary upload URL |

#### Admin — Roles

| Method | Path | Actor | Description |
|---|---|---|---|
| POST | /api/admin/roles/assign | SA | Assign Content Manager role to a user |
| POST | /api/admin/roles/revoke | SA | Revoke Content Manager role |

#### Admin — Accounts

| Method | Path | Actor | Description |
|---|---|---|---|
| POST | /api/admin/accounts/suspend | SA | Suspend a learner account |
| POST | /api/admin/accounts/reactivate | SA | Reactivate a suspended learner account |
| GET | /api/admin/audit-logs | SA | Retrieve paginated audit log entries |

---

## 10. Security Requirements

### 10.1 Authentication

```
- Firebase Authentication handles all user identity and credentials
- Passwords are never stored in Firestore
- All API routes verify the Firebase ID token before processing
- Admin dashboard sign-in is separate from learner sign-in
```

### 10.2 Authorization Levels

| Operation | Guest | Learner | Content Manager | Super Admin |
|---|---|---|---|---|
| Read published lessons | ✅ | ✅ | ✅ | ✅ |
| Complete lessons and save own progress | ✅ local | ✅ | ✅ own | ✅ own |
| Create and edit draft content | ❌ | ❌ | ✅ | ✅ |
| Submit content for review | ❌ | ❌ | ✅ | ✅ |
| Approve or reject content | ❌ | ❌ | ❌ | ✅ |
| Publish content | ❌ | ❌ | ❌ | ✅ |
| Assign or revoke roles | ❌ | ❌ | ❌ | ✅ |
| Suspend learner accounts | ❌ | ❌ | ❌ | ✅ |
| View audit logs | ❌ | ❌ | ❌ | ✅ |
| View another learner's private progress | ❌ | ❌ | ❌ | ✅ only if authorized |

### 10.3 Firestore Security Rule Principles

```
1. Learners can only read their own progress documents
2. Learners can only write progress through the API (not direct Firestore writes)
3. adminRoles collection is read/write only by Super Administrator via API
4. contentSubmissions cannot be modified by Content Managers once submitted
5. auditLogs are append-only and readable only by Super Administrator
6. Published lesson content is readable by all authenticated users and guests
```

### 10.4 API Security Controls

```
1. Every route: verify Firebase ID token
2. Privileged routes: verify role from adminRoles collection
3. Progress routes: verify that the profileId in the request matches the authenticated user
4. Content routes: verify content ownership before allowing edit
5. All inputs validated with Zod schemas before processing
6. Signed Cloudinary uploads only — no unsigned uploads allowed
```

---

## Document Status

```
Phase 1 — Requirements:   ✅ Complete
Phase 2 — Design:         ⬜ Not started
Phase 3 — Implementation: ⬜ Not started
```

---

*Next: Phase 2 — Design Document will be written based on this requirements file.*
