// Scales a label photo down in the browser (spec B.7): about 1,600 px on the
// long edge, JPEG, turned as the user chose. The result lives only in memory
// and is dropped with the dialog; nothing is stored.

import {
  JPEG_QUALITIES,
  IMAGE_MAX_BYTES,
  base64Bytes,
  drawTransform,
  nextQuality,
  scaledSize,
} from "./capture.js";

export class PhotoError extends Error {
  /** @param {"photo_unreadable"|"photo_too_large"} key text key of the reason */
  constructor(key) {
    super(key);
    this.key = key;
  }
}

/** Decodes a chosen file; the orientation stored in the photo is applied. */
export async function decodePhoto(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("photo_unreadable");
  }
}

function toBlob(canvas, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",", 2)[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Renders the decoded photo scaled and turned. Returns {mimeType, data, url,
 * width, height, bytes}; `url` is an object URL for the thumbnail, to be
 * revoked by the caller.
 */
export async function renderPhoto(bitmap, turns) {
  const unturned = scaledSize(bitmap.width, bitmap.height, 0);
  const size = scaledSize(bitmap.width, bitmap.height, turns);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  const { x, y, angle } = drawTransform(unturned.width, unturned.height, turns);
  context.translate(x, y);
  context.rotate(angle);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, unturned.width, unturned.height);

  let quality = JPEG_QUALITIES[0];
  let blob = await toBlob(canvas, quality);
  while (blob) {
    const lower = nextQuality(blob.size, quality);
    if (lower === null) break;
    quality = lower;
    blob = await toBlob(canvas, quality);
  }
  // Frees the pixel memory at once instead of waiting for the collector.
  canvas.width = 0;
  canvas.height = 0;
  if (!blob) throw new PhotoError("photo_unreadable");
  const data = await blobToBase64(blob);
  const bytes = base64Bytes(data);
  if (bytes > IMAGE_MAX_BYTES) throw new PhotoError("photo_too_large");
  return {
    mimeType: "image/jpeg",
    data,
    url: URL.createObjectURL(blob),
    width: size.width,
    height: size.height,
    bytes,
  };
}
