import sharp from "sharp";

export async function optimizeImage(
	buffer: Buffer,
): Promise<{ data: string; mimeType: string }> {
	const image = sharp(buffer);

	const resizedBuffer = await image
		.resize({ width: 1200, withoutEnlargement: true })
		.jpeg({ quality: 75 })
		.toBuffer();

	return {
		data: resizedBuffer.toString("base64"),
		mimeType: "image/jpeg",
	};
}
