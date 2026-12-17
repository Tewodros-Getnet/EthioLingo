import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Approve Content Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Updates content status to 'published'
 * 3. Updates submission status to 'approved'
 * 4. Creates audit log
 * 
 * Called from web dashboard by Super Admin only
 */
export const approveContent = functions.https.onCall(async (data, context) => {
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
      'Only Super Admin can approve content'
    );
  }

  const { submissionId } = data;

  // Validate input
  if (!submissionId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required field: submissionId'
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
        'Can only approve pending submissions'
      );
    }

    // Update content status to published
    await db
      .collection('lessons')
      .doc(submissionData.contentId)
      .update({
        status: 'published',
        publishedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    // Update submission status
    await submissionDoc.ref.update({
      reviewStatus: 'approved',
      reviewerId: userId,
      reviewedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'contentApproved',
      targetId: submissionData.contentId,
      targetType: 'lesson',
      details: { submissionId },
    });

    return {
      submissionId,
      contentId: submissionData.contentId,
      status: 'approved',
      publishedAt: new Date().toISOString(),
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error approving content:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
