import * as admin from 'firebase-admin';

// Initialize Firebase Admin (runs once)
admin.initializeApp();

export const db = admin.firestore();
export const auth = admin.auth();

/**
 * Check if user has a specific role
 */
export async function hasRole(
  userId: string,
  requiredRole: 'superAdmin' | 'contentManager'
): Promise<boolean> {
  const roleDoc = await db.collection('adminRoles').doc(userId).get();
  
  if (!roleDoc.exists) return false;
  
  const roleData = roleDoc.data();
  return roleData?.isActive === true && roleData?.roleName === requiredRole;
}

/**
 * Check if user is Super Admin
 */
export async function isSuperAdmin(userId: string): Promise<boolean> {
  return hasRole(userId, 'superAdmin');
}

/**
 * Check if user is Content Manager or Super Admin
 */
export async function isContentManager(userId: string): Promise<boolean> {
  const isCM = await hasRole(userId, 'contentManager');
  const isSA = await hasRole(userId, 'superAdmin');
  return isCM || isSA;
}

/**
 * Calculate XP for lesson completion
 */
export function calculateLessonXP(score: number): number {
  const baseXP = 10;
  const bonusXP = score >= 90 ? 5 : 0;
  return baseXP + bonusXP;
}

/**
 * Get today's date as YYYY-MM-DD string in UTC
 */
export function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get yesterday's date as YYYY-MM-DD string in UTC
 */
export function getYesterdayDateString(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return yesterday.toISOString().split('T')[0];
}

/**
 * Create audit log entry
 */
export async function createAuditLog(params: {
  actorId: string;
  action: string;
  targetId: string;
  targetType: string;
  details?: any;
}): Promise<string> {
  const logRef = db.collection('auditLogs').doc();
  
  await logRef.set({
    logId: logRef.id,
    actorId: params.actorId,
    action: params.action,
    targetId: params.targetId,
    targetType: params.targetType,
    details: params.details || null,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });
  
  return logRef.id;
}
