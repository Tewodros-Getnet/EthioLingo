/**
 * EthioLingo Cloud Functions
 * 
 * This file exports all Cloud Functions for the EthioLingo application.
 * Functions replace the custom Node.js API for secure operations.
 */

export { completeLesson } from './progress/completeLesson';
export { submitContentForReview } from './content/submitForReview';
export { approveContent } from './content/approveContent';
export { rejectContent } from './content/rejectContent';
export { assignRole } from './admin/assignRole';
export { revokeRole } from './admin/revokeRole';
export { suspendAccount } from './admin/suspendAccount';
export { reactivateAccount } from './admin/reactivateAccount';
export { getSignedUploadUrl } from './media/getSignedUploadUrl';
