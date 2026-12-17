import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isContentManager } from '../utils/helpers';

/**
 * Submit Content For Review Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Content Manager
 * 2. Updates content status to 'pendingReview'
 * 3. Creates submission record
 * 
 * Called from web dashboard by Content Managers
 */
export const submitContentForReview = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;

  // Verify role
  if (!(await isContentManager(userId))) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'User must be a Content Manager or Super Admin'
    );
  }

  const { contentId, contentType, version } = data;

  // Validate inputs
  if (!contentId || !contentType || !version) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: contentId, contentType, version'
    );
  }

  if (!['lesson', 'exercise'].includes(contentType)) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'contentType must be "lesson" or "exercise"'
    );
  }

  try {
    // Get content
    const contentRef = db.collection('lessons').doc(contentId);
    const contentDoc = await contentRef.get();

    if (!contentDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Content not found');
    }

    const contentData = contentDoc.data()!;

    // Verify status
    if (contentData.status !== 'draft' && contentData.status !== 'rejected') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Can only submit draft or rejected content'
      );
    }

    // Update content status
    await contentRef.update({
      status: 'pendingReview',
      submittedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Create submission record
    const submissionRef = db.collection('contentSubmissions').doc();
    await submissionRef.set({
      submissionId: submissionRef.id,
      contentId,
      contentType,
      submittedBy: userId,
      reviewStatus: 'pending',
      reviewerId: null,
      reviewerComment: null,
      submittedAt: admin.firestore.FieldValue.serverTimestamp(),
      reviewedAt: null,
      version,
    });

    return {
      submissionId: submissionRef.id,
      status: 'pendingReview',
      submittedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    console.error('Error submitting content:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
