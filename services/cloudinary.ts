import * as FileSystem from 'expo-file-system';

const CLOUD_NAME = 'ytbgrbeb';
const UPLOAD_PRESET = 'flatapp_uploads';
const BASE_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}`;

export type UploadResult = {
  url: string;
  publicId: string;
};

async function uploadToCloudinary(
  fileUri: string,
  resourceType: 'image' | 'raw',
  folder: string
): Promise<UploadResult> {
  const fileName = fileUri.split('/').pop() || 'file';
  const fileType = resourceType === 'image' ? 'image/jpeg' : 'application/pdf';

  const formData = new FormData();
  formData.append('file', {
    uri: fileUri,
    name: fileName,
    type: fileType,
  } as any);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', folder);

  const response = await fetch(`${BASE_URL}/${resourceType}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Upload échoué');
  }

  const data = await response.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
  };
}

export async function uploadProfilePhoto(uid: string, imageUri: string): Promise<UploadResult> {
  return uploadToCloudinary(imageUri, 'image', `users/${uid}/profile`);
}

export async function uploadDocument(
  uid: string,
  fileUri: string,
  docType: 'cni' | 'scolarite' | 'revenus' | 'garant'
): Promise<UploadResult> {
  const ext = fileUri.split('.').pop()?.toLowerCase();
  const resourceType = ext === 'pdf' ? 'raw' : 'image';
  return uploadToCloudinary(fileUri, resourceType, `users/${uid}/documents`);
}

export async function deleteFile(publicId: string): Promise<void> {
  // La suppression nécessite une signature côté serveur
  // À implémenter via Cloud Function Firebase en V2
  console.warn('deleteFile: nécessite une Cloud Function — non implémenté en V1');
}
