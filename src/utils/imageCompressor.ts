/**
 * Image processing and compression utility.
 * Resizes large images to max dimensions and converts to optimized WebP/JPEG data URLs
 * to keep IndexedDB storage light and performant.
 */

export interface ProcessedImage {
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
}

export function processImageFile(
  file: File,
  maxWidth = 1440,
  maxHeight = 1440,
  quality = 0.82
): Promise<ProcessedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const src = e.target?.result as string;
      if (!src) {
        reject(new Error('Empty image result'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        const aspectRatio = width > 0 && height > 0 ? width / height : 1;

        if (width > maxWidth || height > maxHeight) {
          if (width / maxWidth > height / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: src,
            width,
            height,
            aspectRatio,
          });
          return;
        }

        // Draw with smooth scaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer webp, fallback to jpeg
        try {
          const webpData = canvas.toDataURL('image/webp', quality);
          if (webpData.startsWith('data:image/webp')) {
            resolve({
              dataUrl: webpData,
              width,
              height,
              aspectRatio,
            });
            return;
          }
        } catch {
          // Fall through to jpeg
        }

        const jpegData = canvas.toDataURL('image/jpeg', quality);
        resolve({
          dataUrl: jpegData,
          width,
          height,
          aspectRatio,
        });
      };

      img.src = src;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Detect platform from a URL (e.g. instagram.com or pinterest.com)
 */
export function detectPlatformFromUrl(url: string): 'instagram' | 'pinterest' | 'web' {
  if (!url) return 'web';
  const lower = url.toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('pinterest.com') || lower.includes('pin.it')) return 'pinterest';
  return 'web';
}
