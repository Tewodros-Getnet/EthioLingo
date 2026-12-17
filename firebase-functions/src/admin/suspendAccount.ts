import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Suspend Account Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Suspends learner account
 * 3. Creates audit log
 * 
 * Called from web dashboard by Super Admin only
 */
export const suspendAccount = functions.https.onCall(async (data, context) => {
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
      'Only Super Admin can suspend accounts'
    );
  }

  const { targetUserId, reason } = data;

  // Validate inputs
  if (!targetUserId || !reason) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: targetUserId, reason'
    );
  }

  try {
    // Get user
    const userDoc = await db.collection('users').doc(targetUserId).get();

    if (!userDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    const userData = userDoc.data()!;

    if (userData.status === 'suspended') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Account is already suspended'
      );
    }

    // Suspend account
    await userDoc.ref.update({
      status: 'suspended',
    });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'accountSuspended',
      targetId: targetUserId,
      targetType: 'user',
      details: { reason },
    });

    return {
      userId: targetUserId,
      status: 'suspended',
      suspendedBy: userId,
      suspendedAt: new Date().toISOString(),
      reason,
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error suspending account:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
