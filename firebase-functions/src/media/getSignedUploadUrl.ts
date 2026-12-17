import * as functions from 'firebase-functions';
import { isContentManager } from '../utils/helpers';

/**
 * Get Signed Upload URL Cloud Function
 * 
 * Callable function that:
 * 1. Verifies user is Content Manager or Super Admin
 * 2. Generates signed Cloudinary upload URL
 * 
 * Called from web dashboard for file uploads
 * 
 * NOTE: This is a placeholder. In production, you would:
 * 1. Configure Cloudinary credentials in Firebase Functions config
 * 2. Use Cloudinary SDK to generate signed URLs
 * 3. Return the signed URL for direct upload from browser
 */
export const getSignedUploadUrl = functions.https.onCall(async (data, context) => {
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

  const { fileType, fileName, languageId } = data;

  // Validate inputs
  if (!fileType || !fileName || !languageId) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required fields: fileType, fileName, languageId'
    );
  }

  if (!['audio', 'image'].includes(fileType)) {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'fileType must be "audio" or "image"'
    );
  }

  try {
    // TODO: Implement Cloudinary signed URL generation
    // This requires:
    // 1. npm install cloudinary
    // 2. Configure Cloudinary credentials in Functions config
    // 3. Use cloudinary.uploader.upload_stream() or similar
    
    // Placeholder response
    return {
      uploadUrl: 'https://api.cloudinary.com/v1_1/YOUR_CLOUD_NAME/auto/upload',
      signature: 'placeholder_signature',
      timestamp: Math.round(Date.now() / 1000),
      publicId: `${languageId}/${Date.now()}-${fileName}`,
      apiKey: 'placeholder_api_key',
      folder: fileType === 'audio' ? 'ethiolingo/audio' : 'ethiolingo/images',
    };
  } catch (error: any) {
    console.error('Error generating signed URL:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});
