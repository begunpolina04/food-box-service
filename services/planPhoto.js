const sharp = require("sharp");
const { randomUUID } = require("node:crypto");

async function makePlanPhoto(value) {
  if (value === undefined) return {};
  if (value === null) return { photo: null, photoKey: null };
  if (typeof value !== "string" || value.length > 2_800_000) {
    throw new Error("Выберите JPG, PNG или WebP размером до 2 МБ.");
  }

  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw new Error("Поддерживаются только JPG, PNG и WebP.");
  const input = Buffer.from(match[1], "base64");
  if (input.length > 2 * 1024 * 1024) throw new Error("Фото должно быть не больше 2 МБ.");

  const isJpeg = input[0] === 255 && input[1] === 216;
  const isPng = input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) throw new Error("Файл не является фотографией JPG, PNG или WebP.");

  try {
    const photo = await sharp(input, { limitInputPixels: 24_000_000 })
      .rotate().resize(1000, 750, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 83 }).toBuffer();
    return { photo, photoKey: randomUUID() };
  } catch {
    throw new Error("Не удалось открыть фото. Выберите другой файл.");
  }
}

module.exports = { makePlanPhoto };
