const SKIP_COMPRESSION_MIME = new Set(["image/svg+xml", "image/gif"]);

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image for compression."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function buildCompressedFileName(originalName, mimeType) {
  const base = String(originalName || "image").replace(/\.[^.]+$/, "") || "image";
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return `${base}.${ext}`;
}

/**
 * Resizes and compresses standard image uploads while keeping aspect ratio.
 * Returns the original file unchanged for non-raster/animated files or when compression isn't smaller.
 */
export async function compressImageFile(
  file,
  {
    maxWidth = 1400,
    maxHeight = 1400,
    quality = 0.82,
    minBytesToCompress = 120 * 1024,
    mimeType = "image/jpeg"
  } = {}
) {
  if (!file || typeof document === "undefined") return file;
  const type = String(file.type || "").toLowerCase();
  if (!type.startsWith("image/") || SKIP_COMPRESSION_MIME.has(type)) {
    return file;
  }

  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    if (scale === 1 && file.size <= minBytesToCompress) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await canvasToBlob(canvas, mimeType, quality);
    if (!blob) return file;
    if (scale === 1 && blob.size >= file.size) {
      return file;
    }

    const compressedName = buildCompressedFileName(file.name, blob.type || mimeType);
    return new File([blob], compressedName, {
      type: blob.type || mimeType,
      lastModified: Date.now()
    });
  } catch {
    return file;
  }
}

/**
 * Crops & compresses any uploaded profile picture into an exact square dashboard-sized avatar (320x320)
 * so huge photos never overflow the UI and upload instantaneously (~15-40 KB).
 */
export async function compressProfileAvatar(file, { size = 320, quality = 0.84 } = {}) {
  if (!file || typeof document === "undefined") return file;
  const type = String(file.type || "").toLowerCase();
  if (!type.startsWith("image/") || SKIP_COMPRESSION_MIME.has(type)) {
    return file;
  }

  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const side = Math.min(srcW, srcH);
    const sx = Math.round((srcW - side) / 2);
    const sy = Math.round((srcH - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    const blob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (!blob) return file;

    const compressedName = buildCompressedFileName(file.name, "image/jpeg");
    return new File([blob], compressedName, {
      type: "image/jpeg",
      lastModified: Date.now()
    });
  } catch {
    return file;
  }
}
