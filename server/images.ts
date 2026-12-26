import "server-only";

import { AppError } from "@/lib/errors";
import { PHOTO_MAX_BYTES, PHOTO_MAX_LABEL, PHOTO_TYPES } from "@/lib/photo";
import { utapi } from "./uploadthing";

// Server-only on purpose. These used to live in a "use server" file, which
// made them callable from the browser with any file key.

/** Uploads a resume photo and returns its public URL. */
export async function uploadPhoto(file: File): Promise<string> {
  // The editor converts photos to JPEG before sending them; these checks are
  // for anything that skips it.
  if (!PHOTO_TYPES.includes(file.type)) {
    throw new AppError("The photo must be a JPG, PNG, WebP or GIF image.", { status: 400 });
  }
  if (file.size > PHOTO_MAX_BYTES) {
    throw new AppError(`The photo must be ${PHOTO_MAX_LABEL} or smaller.`, { status: 400 });
  }
  const result = await utapi.uploadFiles(file);
  const url = result.data?.ufsUrl;
  if (!url) {
    throw new AppError("Couldn't upload the photo. Try again.", { status: 502 });
  }
  return url;
}

/**
 * The UploadThing file key in a photo URL, or null when the URL isn't one of
 * our uploads (a sample avatar, the template placeholder, anything else).
 */
export function uploadedFileKey(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { protocol, hostname, pathname } = new URL(url);
    const ours = protocol === "https:" && (hostname.endsWith(".ufs.sh") || hostname === "utfs.io");
    if (!ours) return null;
    return pathname.match(/^\/f\/([^/]+)$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

/** Deletes an uploaded photo. URLs that aren't our uploads are ignored. */
export async function deletePhoto(url: string | null | undefined): Promise<void> {
  const key = uploadedFileKey(url);
  if (key) await utapi.deleteFiles(key);
}
