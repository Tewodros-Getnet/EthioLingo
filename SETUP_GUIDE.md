# EthioLingo - Setup Guide

Complete guide to set up and run the EthioLingo project.

---

## Prerequisites

### Required Software

1. **Node.js** - Version 18 LTS or higher
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **Firebase CLI**
   ```bash
   npm install -g firebase-tools
   ```

3. **Flutter SDK** (for mobile app)
   - Download: https://flutter.dev/docs/get-started/install
   - Verify: `flutter doctor`

4. **Git**
   - Download: https://git-scm.com/

### Required Accounts

1. **Firebase Account** (Google account)
   - Create project at: https://console.firebase.google.com/

2. **Cloudinary Account** (for media storage)
   - Sign up at: https://cloudinary.com/

---

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project

1. Go to https://console.firebase.google.com/
2. Click "Add project"
3. Enter project name: `ethiolingo` (or your choice)
4. Enable Google Analytics (optional)
5. Click "Create project"

### 1.2 Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click "Get started"
3. Enable **Email/Password** sign-in method
4. Click "Save"

### 1.3 Create Firestore Database

1. In Firebase Console, go to **Firestore Database**
2. Click "Create database"
3. Select **Production mode** (we'll deploy our security rules)
4. Choose your region (e.g., `us-central1`)
5. Click "Enable"

### 1.4 Enable Cloud Functions

1. In Firebase Console, go to **Functions**
2. Click "Get started"
3. Upgrade to **Blaze (Pay as you go)** plan
   - Required for Cloud Functions
   - Has generous free tier
   - You can set billing alerts

---

## Step 2: Local Project Setup

### 2.1 Clone Repository

```bash
git clone <your-repository-url>
cd EthioLingo
```

### 2.2 Initialize Firebase

```bash
# Login to Firebase
firebase login

# Link to your Firebase project
firebase use --add

# Select your project from the list
# Give it an alias (e.g., "default")
```

### 2.3 Install Cloud Functions Dependencies

```bash
cd firebase-functions
npm install
```

---

## Step 3: Configure Environment

### 3.1 Get Firebase Admin Credentials

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Go to **Service accounts** tab
3. Click "Generate new private key"
4. Save the JSON file securely (DO NOT commit to Git)

### 3.2 Configure Cloudinary

1. Sign in to Cloudinary
2. Go to Dashboard
3. Note your:
   - Cloud name
   - API Key
   - API Secret

### 3.3 Set Firebase Functions Config (Optional)

For Cloudinary integration in Cloud Functions:

```bash
firebase functions:config:set \
  cloudinary.cloud_name="YOUR_CLOUD_NAME" \
  cloudinary.api_key="YOUR_API_KEY" \
  cloudinary.api_secret="YOUR_API_SECRET"
```

---

## Step 4: Deploy Firestore Security Rules

```bash
# From project root
firebase deploy --only firestore:rules
```

Verify rules are deployed:
1. Go to Firebase Console → Firestore Database
2. Click "Rules" tab
3. You should see your rules

---

## Step 5: Deploy Firestore Indexes

```bash
# From project root
firebase deploy --only firestore:indexes
```

This creates composite indexes for efficient queries.

---

## Step 6: Deploy Cloud Functions

```bash
# From project root
firebase deploy --only functions
```

This will:
- Build TypeScript to JavaScript
- Upload functions to Firebase
- Make them available at URLs

**Deployment takes 5-10 minutes for first deploy.**

---

## Step 7: Verify Deployment

### 7.1 Check Functions

1. Go to Firebase Console → Functions
2. You should see 9 deployed functions:
   - `completeLesson`
   - `submitContentForReview`
   - `approveContent`
   - `rejectContent`
   - `assignRole`
   - `revokeRole`
   - `suspendAccount`
   - `reactivateAccount`
   - `getSignedUploadUrl`

### 7.2 Test with Emulator

```bash
cd firebase-functions
npm run serve
```

Open http://localhost:4000 for Emulator UI

---

## Step 8: Create Initial Super Admin

You need at least one Super Admin to manage the system.

### Method 1: Using Firebase Console

1. Create a user via Authentication
2. Note the user's UID
3. Go to Firestore Database
4. Create a document in `adminRoles` collection:
   - Document ID: `<user-uid>`
   - Fields:
     ```
     userId: <user-uid>
     roleName: "superAdmin"
     assignedBy: "system"
     assignedAt: (current timestamp)
     isActive: true
     revokedAt: null
     revokedBy: null
     ```

### Method 2: Using Firebase CLI (Firestore)

```bash
firebase firestore:write adminRoles/<USER_UID> '{
  "userId": "<USER_UID>",
  "roleName": "superAdmin",
  "assignedBy": "system",
  "assignedAt": {"_seconds": 1234567890, "_nanoseconds": 0},
  "isActive": true,
  "revokedAt": null,
  "revokedBy": null
}'
```

---

## Step 9: Configure Mobile App (Once Implemented)

### 9.1 Get Firebase Config for Android

1. In Firebase Console, go to **Project Settings**
2. Scroll to "Your apps"
3. Click "Add app" → Android icon
4. Register app:
   - Android package name: `com.ethiolingo.app` (or your choice)
   - App nickname: "EthioLingo Mobile"
   - Click "Register app"
5. Download `google-services.json`
6. Place in `mobile-app/android/app/`

### 9.2 Install Dependencies

```bash
cd mobile-app
flutter pub get
```

### 9.3 Run on Emulator/Device

```bash
flutter run
```

---

## Step 10: Configure Web Dashboard (Once Implemented)

### 10.1 Get Firebase Config for Web

1. In Firebase Console, go to **Project Settings**
2. Scroll to "Your apps"
3. Click "Add app" → Web icon
4. Register app:
   - App nickname: "EthioLingo Dashboard"
   - Check "Also set up Firebase Hosting"
   - Click "Register app"
5. Copy the Firebase config object

### 10.2 Create Environment File

Create `web-dashboard/.env`:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
```

### 10.3 Install Dependencies

```bash
cd web-dashboard
npm install
```

### 10.4 Run Development Server

```bash
npm run dev
```

Open http://localhost:5173

---

## Development Workflow

### Local Development

1. **Start Firebase Emulators:**
   ```bash
   cd firebase-functions
   npm run serve
   ```

2. **Run Mobile App:**
   ```bash
   cd mobile-app
   flutter run
   ```

3. **Run Web Dashboard:**
   ```bash
   cd web-dashboard
   npm run dev
   ```

### Deploy Changes

**Cloud Functions:**
```bash
firebase deploy --only functions
```

**Security Rules:**
```bash
firebase deploy --only firestore:rules
```

**Everything:**
```bash
firebase deploy
```

---

## Troubleshooting

### Firebase CLI Issues

**Error: "Not authorized"**
```bash
firebase logout
firebase login
```

**Error: "No project active"**
```bash
firebase use --add
```

### Cloud Functions Issues

**Error: "Billing account not configured"**
- Upgrade to Blaze plan in Firebase Console

**Error: "Function not found"**
- Make sure function is deployed: `firebase deploy --only functions`

**Error: "Permission denied"**
- Check Firestore Security Rules
- Verify user has correct role in `adminRoles` collection

### Firestore Issues

**Error: "Missing or insufficient permissions"**
- Deploy security rules: `firebase deploy --only firestore:rules`

**Error: "Index not found"**
- Deploy indexes: `firebase deploy --only firestore:indexes`
- Or click the auto-generated index link in error message

---

## Production Deployment Checklist

- [ ] Firebase project upgraded to Blaze plan
- [ ] All Cloud Functions deployed
- [ ] Firestore Security Rules deployed
- [ ] Firestore Indexes deployed
- [ ] Super Admin account created
- [ ] Cloudinary configured
- [ ] Mobile app built and signed
- [ ] Web dashboard deployed to hosting
- [ ] Environment variables set for production
- [ ] Billing alerts configured
- [ ] Backup strategy implemented

---

## Support

For setup issues, contact:
- Tewodros Getnet
- Daniel Andualem
- Belachew Derbew

**Advisor:** Niguse Beshahwured  
**Institution:** Bahir Dar University
