import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Revoke Role Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Revokes target user's role
 * 3. Creates audit log
 * 4. Prevents revoking own Super Admin role
 * 
 * Called from web dashboard by Super Admin only
 */
export const revokeRole = functions.https.onCall(async (data, context) => {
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
      'Only Super Admin can revoke roles'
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
    // Get role
    const roleDoc = await db.collection('adminRoles').doc(targetUserId).get();

    if (!roleDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Role not found');
    }

    const roleData = roleDoc.data()!;

    if (!roleData.isActive) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Role is already revoked'
      );
    }

    // Cannot revoke own Super Admin role
    if (targetUserId === userId && roleData.roleName === 'superAdmin') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Cannot revoke your own Super Admin role'
      );
    }

    // Revoke role
    await roleDoc.ref.update({
      isActive: false,
      revokedAt: admin.firestore.FieldValue.serverTimestamp(),
      revokedBy: userId,
    });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'roleRevoked',
      targetId: targetUserId,
      targetType: 'role',
      details: { roleName: roleData.roleName },
    });

    return {
      userId: targetUserId,
      roleName: roleData.roleName,
      revokedBy: userId,
      revokedAt: new Date().toISOString(),
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error revoking role:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
