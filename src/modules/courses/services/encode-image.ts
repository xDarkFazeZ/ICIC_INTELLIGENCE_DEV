import sharp from "sharp";

export async function encodeCourseImage(file: File) {
  if (file.type !== "image/webp" || !file.size || file.size > 700 * 1024)
    throw Error("INVALID_IMAGE");
  const source = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 800 * 450,
    failOn: "warning",
  });
  const meta = await source.metadata();
  if (
    meta.format !== "webp" ||
    meta.width !== 800 ||
    meta.height !== 450 ||
    (meta.pages ?? 1) !== 1
  )
    throw Error("INVALID_IMAGE");
  for (const quality of [92, 84, 75, 65, 50, 35]) {
    const bytes = await source
      .clone()
      .flatten({ background: "#fff" })
      .webp({ quality })
      .toBuffer();
    if (bytes.length <= 150 * 1024) return bytes;
  }
  throw Error("IMAGE_TOO_LARGE");
}
