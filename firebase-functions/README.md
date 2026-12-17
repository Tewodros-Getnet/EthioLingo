# EthioLingo Cloud Functions

Firebase Cloud Functions for secure backend operations in the EthioLingo application.

## Overview

These Cloud Functions replace a custom Node.js API, providing secure server-side operations that clients cannot perform directly. They work alongside Firestore Security Rules to enforce authorization.

## Architecture

```
Mobile/Web App
    ↓ (calls Cloud Function)
Cloud Function
    ↓ (verifies auth & role)
    ↓ (performs secure operation)
Firestore Database
```

## Functions

### Progress Functions

**`completeLesson`** - Callable function
- Saves lesson progress
- Awards XP (idempotent - only on first completion)
- Updates daily streak
- **Called by:** Mobile app, Web dashboard (learners)
- **Auth required:** Yes
- **Role required:** Any authenticated user

### Content Workflow Functions

**`submitContentForReview`** - Callable function
- Submits draft/rejected content for Super Admin review
- Changes status to `pendingReview`
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Content Manager or Super Admin

**`approveContent`** - Callable function
- Approves pending content
- Changes status to `published`
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

**`rejectContent`** - Callable function
- Rejects pending content with comment
- Changes status to `rejected`
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

### Admin Functions

**`assignRole`** - Callable function
- Assigns Content Manager or Super Admin role to user
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

**`revokeRole`** - Callable function
- Revokes user's admin role
- Prevents revoking own Super Admin role
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

**`suspendAccount`** - Callable function
- Suspends a learner account
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

**`reactivateAccount`** - Callable function
- Reactivates a suspended account
- Creates audit log
- **Called by:** Web dashboard
- **Auth required:** Yes
- **Role required:** Super Admin only

### Media Functions

**`getSignedUploadUrl`** - Callable function
- Generates signed Cloudinary upload URL
- **Called by:** Web dashboard (for file uploads)
- **Auth required:** Yes
- **Role required:** Content Manager or Super Admin
- **Status:** Placeholder (needs Cloudinary integration)

## Installation

1. Install dependencies:
```bash
cd firebase-functions
npm install
```

2. Install Firebase CLI globally:
```bash
npm install -g firebase-tools
```

3. Login to Firebase:
```bash
firebase login
```

4. Initialize Firebase project:
```bash
firebase use --add
# Select your Firebase project
```

## Development

### Run Functions Locally (Emulator)

```bash
cd firebase-functions
npm run serve
```

This starts:
- Functions emulator on `http://localhost:5001`
- Firestore emulator on `http://localhost:8080`
- Auth emulator on `http://localhost:9099`
- Emulator UI on `http://localhost:4000`

### Build Functions

```bash
npm run build
```

### Test Functions

```bash
npm test
```

## Deployment

### Deploy All Functions

```bash
firebase deploy --only functions
```

### Deploy Specific Function

```bash
firebase deploy --only functions:completeLesson
```

### Deploy Firestore Rules

```bash
firebase deploy --only firestore:rules
```

### Deploy Firestore Indexes

```bash
firebase deploy --only firestore:indexes
```

### Deploy Everything

```bash
firebase deploy
```

## Calling Functions from Clients

### Flutter (Mobile)

```dart
import 'package:cloud_functions/cloud_functions.dart';

// Get functions instance
final functions = FirebaseFunctions.instance;

// Call completeLesson function
final result = await functions.httpsCallable('completeLesson').call({
  'lessonId': 'lesson123',
  'score': 90,
  'accuracy': 0.9,
  'answers': [...],
});

print(result.data['xpAwarded']); // 15
print(result.data['newStreakCount']); // 7
```

### React (Web Dashboard)

```typescript
import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();

// Call approveContent function
const approveContent = httpsCallable(functions, 'approveContent');
const result = await approveContent({ submissionId: 'sub123' });

console.log(result.data.status); // 'approved'
```

## Error Handling

Functions throw `HttpsError` with standard codes:

- `unauthenticated` - User not authenticated
- `permission-denied` - User lacks required role
- `invalid-argument` - Invalid input data
- `not-found` - Resource doesn't exist
- `failed-precondition` - Invalid state transition
- `already-exists` - Resource already exists
- `internal` - Unexpected error

### Example Error Handling (Flutter)

```dart
try {
  final result = await functions.httpsCallable('approveContent').call({
    'submissionId': 'sub123',
  });
} on FirebaseFunctionsException catch (e) {
  switch (e.code) {
    case 'permission-denied':
      print('You are not authorized');
      break;
    case 'not-found':
      print('Submission not found');
      break;
    default:
      print('Error: ${e.message}');
  }
}
```

## Folder Structure

```
firebase-functions/
├── src/
│   ├── index.ts                 # Exports all functions
│   ├── utils/
│   │   └── helpers.ts           # Shared utilities
│   ├── progress/
│   │   └── completeLesson.ts
│   ├── content/
│   │   ├── submitForReview.ts
│   │   ├── approveContent.ts
│   │   └── rejectContent.ts
│   ├── admin/
│   │   ├── assignRole.ts
│   │   ├── revokeRole.ts
│   │   ├── suspendAccount.ts
│   │   └── reactivateAccount.ts
│   └── media/
│       └── getSignedUploadUrl.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Security

✅ **Authentication** - All functions verify Firebase ID token  
✅ **Authorization** - Role checks via Firestore `adminRoles` collection  
✅ **Idempotency** - XP awarding is idempotent (checks for existing transaction)  
✅ **Audit Logging** - All admin actions create audit log entries  
✅ **Input Validation** - All inputs are validated before processing  

## Monitoring

View function logs:

```bash
firebase functions:log
```

Or in Firebase Console:
- Navigate to Functions section
- Click on a function
- View logs, metrics, and errors

## Cost Optimization

- Functions use Node.js 18 runtime (faster cold starts)
- Minimal dependencies to reduce deployment size
- Efficient Firestore queries with proper indexing
- Idempotent operations to prevent duplicate processing

## Troubleshooting

### Function Not Found

Make sure function is deployed:
```bash
firebase deploy --only functions:functionName
```

### Permission Denied

Check:
1. User is authenticated
2. User has correct role in `adminRoles` collection
3. Role `isActive` field is `true`

### Timeout Errors

Default timeout is 60 seconds. Increase if needed:

```typescript
export const myFunction = functions
  .runWith({ timeoutSeconds: 300 })
  .https.onCall(async (data, context) => {
    // ...
  });
```

## Support

For questions or issues:
- **Team:** Tewodros Getnet, Daniel Andualem, Belachew Derbew
- **Advisor:** Niguse Beshahwured
- **Institution:** Bahir Dar University — Bahir Dar Institute of Technology
