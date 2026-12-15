/**
 * Compresses an uploaded image file in-browser so multiple photos fit comfortably
 * inside Firestore's 1 MiB document size limit without extra storage buckets.
 */
export async function compressImageFileToBase64(
  file: File,
  maxDimension = 720,
  maxLength = 90000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected photo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  let currentMaxDim = maxDimension;
  let encoded = '';

  for (let pass = 0; pass < 3; pass += 1) {
    const scale = Math.min(1, currentMaxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing unavailable in this browser.');
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.78;
    encoded = canvas.toDataURL('image/jpeg', quality);
    while (encoded.length > maxLength && quality > 0.34) {
      quality -= 0.12;
      encoded = canvas.toDataURL('image/jpeg', quality);
    }

    if (encoded.length <= maxLength) break;
    currentMaxDim = Math.round(currentMaxDim * 0.72);
  }

  return encoded;
}
