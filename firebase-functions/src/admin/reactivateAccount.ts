import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Reactivate Account Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Reactivates suspended account
 * 3. Creates audit log
 * 
 * Called from web dashboard by Super Admin only
 */
export const reactivateAccount = functions.https.onCall(async (data, context) => {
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
      'Only Super Admin can reactivate accounts'
    );
  }

  const { targetUserId } = data;

  // Validate input
  if (!targetUserId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required field: targetUserId'
    );
  }

  try {
    // Get user
    const userDoc = await db.collection('users').doc(targetUserId).get();

    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data()!;

    if (userData.status !== 'suspended') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Account is not suspended'
      );
    }

    // Reactivate account
    await userDoc.ref.update({
      status: 'active',
    });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'accountReactivated',
      targetId: targetUserId,
      targetType: 'user',
      details: {},
    });

    return {
      userId: targetUserId,
      status: 'active',
      reactivatedBy: userId,
      reactivatedAt: new Date().toISOString(),
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error reactivating account:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
