import { fal } from "@fal-ai/client";
import { isFakeMode } from "./fakeMode";

const FAL_IMAGE_MODEL = "fal-ai/flux/schnell";

interface FluxOutput {
	images: { url: string }[];
}

export async function generateImage(
	imagePrompt: string,
	fakeData?: string,
): Promise<string> {
	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
		const seed = Math.floor(Math.random() * 1000000);
		return `https://picsum.photos/seed/${seed}/540/960`;
	}

	const result = await fal.subscribe(FAL_IMAGE_MODEL, {
		input: {
			prompt: imagePrompt,
			image_size: { width: 540, height: 960 },
			num_inference_steps: 4,
			num_images: 1,
		},
	});

	const output = result.data as FluxOutput;
	const url = output?.images?.[0]?.url;
	if (!url)
		throw new Error(`No image URL returned by FAL for prompt: ${imagePrompt}`);
	return url;
}
