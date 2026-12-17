import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Reject Content Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Updates content status to 'rejected'
 * 3. Updates submission with rejection comment
 * 4. Creates audit log
 * 
 * Called from web dashboard by Super Admin only
 */
export const rejectContent = functions.https.onCall(async (data, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'User must be authenticated'
    );
  }

  const userId = context.auth.uid;

  // Verify role (Super Admin only)
  if (!(await isSuperAdmin(userId))) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only Super Admin can reject content'
    );
  }

  const { submissionId, comment } = data;

  // Validate inputs
  if (!submissionId || !comment) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: submissionId, comment'
    );
  }

  try {
    // Get submission
    const submissionDoc = await db
      .collection('contentSubmissions')
      .doc(submissionId)
      .get();

    if (!submissionDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Submission not found');
    }

    const submissionData = submissionDoc.data()!;

    // Verify status
    if (submissionData.reviewStatus !== 'pending') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Can only reject pending submissions'
      );
    }

    // Update content status to rejected
    await db
      .collection('lessons')
      .doc(submissionData.contentId)
      .update({
        status: 'rejected',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // Update submission status
    await submissionDoc.ref.update({
      reviewStatus: 'rejected',
      reviewerId: userId,
      reviewerComment: comment,
      reviewedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'contentRejected',
      targetId: submissionData.contentId,
      targetType: 'lesson',
      details: { submissionId, comment },
    });

    return {
      submissionId,
      contentId: submissionData.contentId,
      status: 'rejected',
      reviewerComment: comment,
      rejectedAt: new Date().toISOString(),
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error rejecting content:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
