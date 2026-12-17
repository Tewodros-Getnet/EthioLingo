import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { db, auth, isSuperAdmin, createAuditLog } from '../utils/helpers';

/**
 * Assign Role Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Super Admin
 * 2. Verifies target user exists
 * 3. Assigns role to target user
 * 4. Creates audit log
 * 
 * Called from web dashboard by Super Admin only
 */
export const assignRole = functions.https.onCall(async (data, context) => {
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
      'Only Super Admin can assign roles'
    );
  }

  const { targetUserId, roleName } = data;

  // Validate inputs
  if (!targetUserId || !roleName) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: targetUserId, roleName'
    );
  }

  if (!['contentManager', 'superAdmin'].includes(roleName)) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'roleName must be "contentManager" or "superAdmin"'
    );
  }

  try {
    // Verify target user exists in Firebase Auth
    try {
      await auth.getUser(targetUserId);
    } catch (error) {
      throw new functions.https.HttpsError('not-found', 'User not found');
    }

    // Check if user already has an active role
    const existingRoleDoc = await db
      .collection('adminRoles')
      .doc(targetUserId)
      .get();

    if (existingRoleDoc.exists && existingRoleDoc.data()?.isActive) {
      throw new functions.https.HttpsError(
        'already-exists',
        'User already has an active role'
      );
    }

    // Create or update role
    await db
      .collection('adminRoles')
      .doc(targetUserId)
      .set({
        userId: targetUserId,
        roleName,
        assignedBy: userId,
        assignedAt: admin.firestore.FieldValue.serverTimestamp(),
        isActive: true,
        revokedAt: null,
        revokedBy: null,
      });

    // Create audit log
    const auditLogId = await createAuditLog({
      actorId: userId,
      action: 'roleAssigned',
      targetId: targetUserId,
      targetType: 'role',
      details: { roleName },
    });

    return {
      userId: targetUserId,
      roleName,
      assignedBy: userId,
      assignedAt: new Date().toISOString(),
      auditLogId,
    };
  } catch (error: any) {
    console.error('Error assigning role:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
