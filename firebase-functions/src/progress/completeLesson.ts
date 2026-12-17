import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import {
  db,
  calculateLessonXP,
  getTodayDateString,
  getYesterdayDateString,
} from '../utils/helpers';

/**
 * Complete Lesson Cloud Function
 * 
 * Callable function that:
 * 1. Saves lesson progress
 * 2. Awards XP (only on first completion - idempotent)
 * 3. Updates daily streak
 * 
 * Called from mobile/web apps after user completes a lesson
 */
export const completeLesson = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated to complete lessons'
    );
  }

  const userId = context.auth.uid;
  const { lessonId, score, accuracy, answers } = data;

  // Validate inputs
  if (!lessonId || typeof score !== 'number' || typeof accuracy !== 'number') {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: lessonId, score, accuracy'
    );
  }

  if (score < 0 || score > 100) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Score must be between 0 and 100'
    );
  }

  try {
    // Get lesson to find languageId
    const lessonDoc = await db.collection('lessons').doc(lessonId).get();
    if (!lessonDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Lesson not found');
    }

    const lessonData = lessonDoc.data()!;
    
    // Get unit to find level
    const unitDoc = await db.collection('units').doc(lessonData.unitId).get();
    if (!unitDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Unit not found');
    }

    // Get level to find languageId
    const levelDoc = await db.collection('levels').doc(unitDoc.data()!.levelId).get();
    if (!levelDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Level not found');
    }

    const languageId = levelDoc.data()!.languageId;

    // Check existing progress
    const progressQuery = await db
      .collection('lessonProgress')
      .where('profileId', '==', userId)
      .where('lessonId', '==', lessonId)
      .limit(1)
      .get();

    let progressId: string;
    let isFirstCompletion = true;

    if (!progressQuery.empty) {
      // Update existing progress
      const existingProgress = progressQuery.docs[0];
      progressId = existingProgress.id;
      isFirstCompletion = existingProgress.data().status !== 'completed';

      await existingProgress.ref.update({
        score,
        accuracy,
        status: 'completed',
        attempts: admin.firestore.FieldValue.increment(1),
        lastAttemptedAt: admin.firestore.FieldValue.serverTimestamp(),
        firstCompletedAt: isFirstCompletion
          ? admin.firestore.FieldValue.serverTimestamp()
          : existingProgress.data().firstCompletedAt,
      });
    } else {
      // Create new progress
      const progressRef = db.collection('lessonProgress').doc();
      progressId = progressRef.id;

      await progressRef.set({
        progressId: progressRef.id,
        profileId: userId,
        lessonId,
        score,
        accuracy,
        status: 'completed',
        attempts: 1,
        firstCompletedAt: admin.firestore.FieldValue.serverTimestamp(),
        lastAttemptedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    // Award XP only on first completion (idempotent check)
    let xpAwarded = 0;

    if (isFirstCompletion) {
      // Check if XP was already awarded
      const existingXP = await db
        .collection('xpTransactions')
        .where('profileId', '==', userId)
        .where('lessonId', '==', lessonId)
        .where('reason', '==', 'lessonCompletion')
        .limit(1)
        .get();

      if (existingXP.empty) {
        xpAwarded = calculateLessonXP(score);

        const xpRef = db.collection('xpTransactions').doc();
        await xpRef.set({
          transactionId: xpRef.id,
          profileId: userId,
          languageId,
          amount: xpAwarded,
          reason: 'lessonCompletion',
          lessonId,
          metadata: { score, accuracy },
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    // Calculate total XP for this language
    const xpSnapshot = await db
      .collection('xpTransactions')
      .where('profileId', '==', userId)
      .where('languageId', '==', languageId)
      .get();

    const newXPTotal = xpSnapshot.docs.reduce(
      (sum, doc) => sum + (doc.data().amount || 0),
      0
    );

    // Update streak
    const today = getTodayDateString();
    const yesterday = getYesterdayDateString();
    const streakRef = db.collection('streaks').doc(userId);
    const streakDoc = await streakRef.get();

    let newStreakCount = 1;

    if (!streakDoc.exists) {
      // Create new streak
      await streakRef.set({
        profileId: userId,
        currentCount: 1,
        longestStreak: 1,
        lastQualifiedDate: today,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      newStreakCount = 1;
    } else {
      const streakData = streakDoc.data()!;
      const lastDate = streakData.lastQualifiedDate;

      if (lastDate === today) {
        // Already qualified today
        newStreakCount = streakData.currentCount;
      } else if (lastDate === yesterday) {
        // Continue streak
        newStreakCount = streakData.currentCount + 1;
        await streakRef.update({
          currentCount: newStreakCount,
          longestStreak: Math.max(newStreakCount, streakData.longestStreak),
          lastQualifiedDate: today,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      } else {
        // Streak broken - reset to 1
        newStreakCount = 1;
        await streakRef.update({
          currentCount: 1,
          lastQualifiedDate: today,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    // Return result
    return {
      progressId,
      xpAwarded,
      newXPTotal,
      streakUpdated: true,
      newStreakCount,
      levelUnlocked: false, // Not implemented yet
      newLevelId: null,
    };
  } catch (error: any) {
    console.error('Error completing lesson:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
