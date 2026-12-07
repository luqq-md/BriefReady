const ALLOWED_INPUT_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.86;

/**
 * Downscales and normalizes a captured photo or uploaded screenshot to a crisp,
 * fast-uploading JPEG data URL (max 1600px on the longest edge).
 */
export async function prepareImageFileForOcr(file: File | Blob): Promise<string> {
  const mime = (file.type || '').toLowerCase();
  if (mime && !ALLOWED_INPUT_TYPES.has(mime)) {
    throw new Error('Please choose a JPEG, PNG, or WebP photo or screenshot.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  // Load into an Image element so we can resize oversized phone camera photos cleanly
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This file could not be decoded as an image.'));
    image.src = rawDataUrl;
  });

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) {
    throw new Error('The image appears to be empty.');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
