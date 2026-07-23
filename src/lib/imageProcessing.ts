// Client-side image processing: resize + WebP conversion + thumbnail generation.
// Runs entirely in the browser via <canvas>, so uploads are smaller and pages load faster.

import { supabase } from "@/integrations/supabase/client";

export interface ProcessedImage {
  full: Blob;
  thumb: Blob;
}

export interface UploadedImage {
  imageUrl: string;
  thumbnailUrl: string;
}

const FULL_MAX_WIDTH = 1600;
const THUMB_MAX_WIDTH = 480;
const FULL_QUALITY = 0.85;
const THUMB_QUALITY = 0.75;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function drawResized(
  img: HTMLImageElement,
  maxWidth: number,
): HTMLCanvasElement {
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Conversion failed"))),
      type,
      quality,
    );
  });
}

/** Produce a resized full-size WebP and a small WebP thumbnail from a source File. */
export async function processImage(file: File): Promise<ProcessedImage> {
  const img = await loadImage(file);
  const fullCanvas = drawResized(img, FULL_MAX_WIDTH);
  const thumbCanvas = drawResized(img, THUMB_MAX_WIDTH);

  // Try WebP first, fall back to JPEG on the rare browser that lacks WebP encode.
  const type = "image/webp";
  const [full, thumb] = await Promise.all([
    canvasToBlob(fullCanvas, type, FULL_QUALITY).catch(() =>
      canvasToBlob(fullCanvas, "image/jpeg", FULL_QUALITY),
    ),
    canvasToBlob(thumbCanvas, type, THUMB_QUALITY).catch(() =>
      canvasToBlob(thumbCanvas, "image/jpeg", THUMB_QUALITY),
    ),
  ]);

  return { full, thumb };
}

function extFor(blob: Blob): string {
  return blob.type === "image/webp" ? "webp" : "jpg";
}

/** Process the file, upload both variants to the given bucket, return public URLs. */
export async function processAndUploadImage(
  file: File,
  bucket: string,
  folder = "",
): Promise<UploadedImage> {
  const { full, thumb } = await processImage(file);
  const base = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const prefix = folder ? `${folder.replace(/\/$/, "")}/` : "";
  const fullPath = `${prefix}${base}.${extFor(full)}`;
  const thumbPath = `${prefix}${base}-thumb.${extFor(thumb)}`;

  const [fullRes, thumbRes] = await Promise.all([
    supabase.storage.from(bucket).upload(fullPath, full, {
      cacheControl: "31536000",
      contentType: full.type,
      upsert: false,
    }),
    supabase.storage.from(bucket).upload(thumbPath, thumb, {
      cacheControl: "31536000",
      contentType: thumb.type,
      upsert: false,
    }),
  ]);
  if (fullRes.error) throw fullRes.error;
  if (thumbRes.error) throw thumbRes.error;

  return {
    imageUrl: supabase.storage.from(bucket).getPublicUrl(fullPath).data.publicUrl,
    thumbnailUrl: supabase.storage.from(bucket).getPublicUrl(thumbPath).data.publicUrl,
  };
}
