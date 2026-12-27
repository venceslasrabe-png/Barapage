export interface UploadedMediaResult {
  url: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video';
}

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

function inferMimeType(file: File, expectedKind: 'image' | 'video'): string {
  if (file.type) return file.type.toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (expectedKind === 'video') {
    if (ext === 'webm') return 'video/webm';
    if (ext === 'mov') return 'video/quicktime';
    if (ext === 'm4v') return 'video/x-m4v';
    return 'video/mp4';
  }
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'svg') return 'image/svg+xml';
  if (ext === 'gif') return 'image/gif';
  return 'image/jpeg';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export async function uploadDesktopMedia(
  file: File,
  expectedKind: 'image' | 'video'
): Promise<UploadedMediaResult> {
  const mimeType = inferMimeType(file, expectedKind);
  const maxBytes = expectedKind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;

  if (expectedKind === 'video' && !mimeType.startsWith('video/')) {
    throw new Error('Choisis un fichier vidéo au format MP4, WebM ou MOV.');
  }
  if (expectedKind === 'image' && !mimeType.startsWith('image/')) {
    throw new Error('Choisis une image au format PNG, JPG, WebP, SVG ou GIF.');
  }
  if (file.size > maxBytes) {
    throw new Error(
      expectedKind === 'video'
        ? 'La vidéo dépasse la limite de 60 Mo.'
        : 'L’image dépasse la limite de 10 Mo.'
    );
  }

  const response = await fetch('/api/upload-media', {
    method: 'POST',
    headers: {
      'Content-Type': mimeType,
    },
    body: file,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Échec de l’import du fichier depuis le bureau.');
  }
  return data as UploadedMediaResult;
}
