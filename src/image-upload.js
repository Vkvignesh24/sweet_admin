// Re-encode large photos locally before sending them. Keep the original if conversion fails.
export async function prepareImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('Choose a JPEG, PNG or WebP image.');
  if (file.size > 20 * 1024 * 1024)
    throw Error('Image is too large (20 MB input limit).');
  if (file.size < 200 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw Error('Canvas unavailable');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.86)
      );
      if (
        blob?.type === 'image/webp' &&
        blob.size < file.size &&
        blob.size <= 5 * 1024 * 1024
      )
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', {
          type: 'image/webp',
        });
    } finally {
      bitmap.close();
    }
  } catch {}
  if (file.size > 5 * 1024 * 1024)
    throw Error(
      'Image could not be compressed below 5 MB. Resize it and retry.'
    );
  return file;
}
