/**
 * The shop's copy of a product photo, made in the browser before upload: the longest side at most 1600 pixels,
 * WebP (JPEG where the browser cannot write WebP), at most 1 MB. The original file is uploaded too, unchanged.
 * Matches COPY_LONG_EDGE and MAX_COPY_BYTES in the API's media service.
 */
export const COPY_LONG_EDGE = 1600;
export const MAX_COPY_BYTES = 1024 * 1024;

/** The longest side scaled down to `longEdge`, never up. */
export function copySize(width: number, height: number, longEdge = COPY_LONG_EDGE) {
  const scale = Math.min(1, longEdge / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * A smaller copy of `file`, or null when none can be made or it would not be smaller. A null is not a problem:
 * the photo is still uploaded and the shop shows the original.
 */
export async function makeShopCopy(file: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const size = copySize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    // A browser that cannot write WebP quietly writes PNG instead, so the type is checked.
    let blob = await encode(canvas, 'image/webp', 0.8);
    if (blob?.type !== 'image/webp') {
      // JPEG has no transparency: paint white under any transparent parts rather than let them turn black.
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, size.width, size.height);
      blob = await encode(canvas, 'image/jpeg', 0.82);
      if (blob?.type !== 'image/jpeg') return null;
    }
    return blob.size <= MAX_COPY_BYTES && blob.size < file.size ? blob : null;
  } catch {
    return null;
  }
}
