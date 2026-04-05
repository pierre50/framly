import { fal } from "@fal-ai/client";
import type { VideoCharacter } from "@framly/shared";
import { getCharacterLoras } from "./characterModels";
import { isFakeMode } from "./fakeMode";

interface FluxOutput {
	images: { url: string }[];
}

const MODEL_TEXT_TO_IMAGE = "fal-ai/flux-general";

export async function generateImage(
	imagePrompt: string,
	fakeData?: string,
	character?: VideoCharacter,
): Promise<string> {
	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
		const seed = Math.floor(Math.random() * 1000000);
		return `https://picsum.photos/seed/${seed}/540/960`;
	}

	return generateTextToImage(imagePrompt, character);
}

async function generateTextToImage(
	imagePrompt: string,
	character?: VideoCharacter,
): Promise<string> {
	const loras = getCharacterLoras(character);
	const result = await fal.subscribe(MODEL_TEXT_TO_IMAGE, {
		input: {
			prompt: imagePrompt,
			image_size: { width: 540, height: 960 },
			num_inference_steps: 28,
			num_images: 1,
			loras,
			guidance_scale: 3.5,
		},
	});

	const output = result.data as FluxOutput;
	const url = output?.images?.[0]?.url;
	if (!url) throw new Error(`No image URL returned for prompt: ${imagePrompt}`);
	return url;
}
