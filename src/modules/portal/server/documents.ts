import "server-only";
import sharp from "sharp";
import { maxDocumentBytes } from "../documents";

/** Decide el tipo por el contenido, no por el nombre. Las fotos se reducen y pierden su ubicación. */
export async function readDocument(file: File) {
  if (!file.size || file.size > maxDocumentBytes) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-")
    return { bytes, mime: "application/pdf", extension: "pdf" };
  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return null;
    const output = await image.rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff" }).jpeg({ quality: 80 }).toBuffer();
    return { bytes: output, mime: "image/jpeg", extension: "jpg" };
  } catch {
    return null;
  }
}
