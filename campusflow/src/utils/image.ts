/**
 * Browser-side photo handling for the demo. Photos are shrunk with a canvas and kept as data URLs inside
 * localStorage, so nothing is uploaded anywhere. localStorage holds only about 5 MB per site, hence the limits.
 * A backend would store the original files (for example in object storage) and keep only their URLs.
 */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // size of the file the user picks
export const MAX_STORED_CHARS = 350_000; // size of the compressed data URL kept in the browser

export function validateImageFile(file: File): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return `“${file.name}” is not supported. Use a JPG, PNG or WebP image.`;
  if (file.size > MAX_PHOTO_BYTES) return `“${file.name}” is larger than ${MAX_PHOTO_BYTES / (1024 * 1024)} MB.`;
  return null;
}

const load = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`“${file.name}” could not be read as an image.`)); };
    img.src = url;
  });

function draw(img: HTMLImageElement, maxDim: number, quality: number) {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Returns a compressed JPEG data URL, or throws an Error with a user-readable message. */
export async function compressImage(file: File): Promise<string> {
  const img = await load(file);
  for (const [dim, q] of [[1024, 0.7], [800, 0.6], [640, 0.5]] as const) {
    const out = draw(img, dim, q);
    if (out.length <= MAX_STORED_CHARS) return out;
  }
  throw new Error(`“${file.name}” is too detailed to store in the browser. Choose a smaller image.`);
}
