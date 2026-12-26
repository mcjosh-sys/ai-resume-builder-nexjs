/**
 * Resume photo limits, shared by the photo picker, the header form and the
 * server. A photo is sent to the server inside the save request, which Next
 * caps (see `serverActions.bodySizeLimit` in next.config.ts), so the photo
 * limit leaves room in that request for the resume itself.
 */
export const PHOTO_MAX_BYTES = 1.5 * 1024 * 1024;
export const PHOTO_MAX_LABEL = "1.5 MB";
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** A resume prints the photo at about 3 cm; 800 px is ample at any zoom. */
const MAX_SIDE = 800;
/** Small JPEG, PNG and WebP files are kept as they are. */
const KEEP_BELOW_BYTES = 300 * 1024;

export class PhotoError extends Error {}

/**
 * Prepares a picked photo for upload in the browser: anything larger than
 * 800 px or 300 KB is scaled down and saved as a JPEG, so a photo straight
 * from a phone camera uploads quickly and fits the save request. Throws a
 * PhotoError with a message for the user when the file can't be used.
 */
export async function preparePhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new PhotoError("Choose an image file: JPG, PNG or WebP.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // If this browser can't read it, it can't show it in the preview either.
    throw new PhotoError("This image format isn't supported here. Use a JPG, PNG or WebP.");
  }

  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= KEEP_BELOW_BYTES && PHOTO_TYPES.includes(file.type)) {
      return file;
    }

    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new PhotoError("Couldn't process this image. Try another one.");
    // JPEG has no transparency: put transparent areas on white, not black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob) throw new PhotoError("Couldn't process this image. Try another one.");
    if (blob.size > PHOTO_MAX_BYTES) {
      throw new PhotoError(`The photo must be ${PHOTO_MAX_LABEL} or smaller.`);
    }

    const name = `${file.name.replace(/\.[^.]*$/, "") || "photo"}.jpg`;
    return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
