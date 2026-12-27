import { readJsonResponse } from './safeFetch';

export interface UploadedMediaResult {
  url: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video';
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB before automatic browser resize/compression
const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

const EXT_TO_IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  bmp: 'image/bmp',
  heic: 'image/heic',
  heif: 'image/heif',
  tif: 'image/tiff',
  tiff: 'image/tiff',
};

function inferMimeType(file: File, expectedKind: 'image' | 'video'): string {
  const raw = (file.type || '').split(';')[0].trim().toLowerCase();
  if (expectedKind === 'video') {
    if (raw.startsWith('video/')) return raw;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (ext === 'webm') return 'video/webm';
    if (ext === 'mov') return 'video/quicktime';
    if (ext === 'm4v') return 'video/x-m4v';
    return 'video/mp4';
  }
  if (raw === 'image/x-png') return 'image/png';
  if (raw === 'image/pjpeg' || raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/x-ms-bmp') return 'image/bmp';
  if (raw.startsWith('image/')) return raw;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXT_TO_IMAGE_MIME[ext] || '';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function readBlobAsBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma !== -1 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'));
    reader.readAsDataURL(blob);
  });
}

async function optimizeImageForUpload(
  file: File,
  mimeType: string
): Promise<{ blob: Blob; mimeType: string }> {
  // Never alter SVG or animated GIF
  if (mimeType === 'image/svg+xml' || mimeType === 'image/gif') {
    return { blob: file, mimeType };
  }
  // Small already-compatible files can pass straight through
  const safeDirect = ['image/png', 'image/jpeg', 'image/webp'].includes(mimeType);
  if (safeDirect && file.size <= 450 * 1024) {
    return { blob: file, mimeType };
  }

  // Try resizing/converting via canvas to keep uploads fast and proxy-safe
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const MAX_DIM = 1600;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, mimeType });
          return;
        }
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve({ blob: file, mimeType });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        const quality = targetMime === 'image/jpeg' ? 0.85 : undefined;
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve({ blob: file, mimeType });
              return;
            }
            // If PNG stayed larger than 2.5 MB, re-encode as compact JPEG
            if (targetMime === 'image/png' && blob.size > 2.5 * 1024 * 1024) {
              canvas.toBlob(
                (jpgBlob) => {
                  resolve(
                    jpgBlob && jpgBlob.size < blob.size
                      ? { blob: jpgBlob, mimeType: 'image/jpeg' }
                      : { blob, mimeType: targetMime }
                  );
                },
                'image/jpeg',
                0.85
              );
              return;
            }
            resolve({ blob, mimeType: targetMime });
          },
          targetMime,
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ blob: file, mimeType });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, mimeType });
    };
    img.src = objectUrl;
  });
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
    throw new Error('Choisis une image valide (PNG, JPG, WebP, GIF, SVG, AVIF ou BMP).');
  }
  if (file.size > maxBytes) {
    throw new Error(
      expectedKind === 'video'
        ? 'La vidéo dépasse la limite de 60 Mo.'
        : 'L’image dépasse la limite de 15 Mo.'
    );
  }

  if (expectedKind === 'image') {
    const optimized = await optimizeImageForUpload(file, mimeType);
    const dataBase64 = await readBlobAsBase64(optimized.blob);

    // Primary path: JSON base64 (reliable across proxies & WAFs)
    try {
      const jsonRes = await fetch('/api/upload-media-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: optimized.mimeType,
          dataBase64,
        }),
      });
      const parsed = await readJsonResponse<UploadedMediaResult>(
        jsonRes,
        `Échec de l’import de l’image (code ${jsonRes.status}).`
      );
      if (!parsed.error && parsed.data?.url) {
        return parsed.data;
      }
      // If JSON route returned 404/405/415, fall back to binary route below
      if (![404, 405, 415].includes(jsonRes.status)) {
        throw new Error(parsed.error || 'Échec de l’import de l’image.');
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        // Still try binary fallback only when endpoint might be missing
        const maybeNetwork = err.message.includes('(code 404)') || err.message.includes('(code 405)');
        if (!maybeNetwork) throw err;
      }
    }

    // Fallback: raw binary upload
    const binRes = await fetch('/api/upload-media', {
      method: 'POST',
      headers: { 'Content-Type': optimized.mimeType },
      body: optimized.blob,
    });
    const binParsed = await readJsonResponse<UploadedMediaResult>(
      binRes,
      `Échec de l’import de l’image (code ${binRes.status}).`
    );
    if (binParsed.error || !binParsed.data?.url) {
      throw new Error(binParsed.error || 'Échec de l’import de l’image depuis le bureau.');
    }
    return binParsed.data;
  }

  // Video upload via raw binary endpoint
  const response = await fetch('/api/upload-media', {
    method: 'POST',
    headers: { 'Content-Type': mimeType },
    body: file,
  });
  const parsed = await readJsonResponse<UploadedMediaResult>(
    response,
    `Échec de l’import de la vidéo (code ${response.status}).`
  );
  if (parsed.error || !parsed.data?.url) {
    throw new Error(parsed.error || 'Échec de l’import du fichier depuis le bureau.');
  }
  return parsed.data;
}
