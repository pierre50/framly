import { fal } from "@fal-ai/client";
import type { VideoCharacter } from "@framly/shared";
import OpenAI from "openai";
import { getCharacterLoras } from "./characterModels";
import { isFakeMode } from "./fakeMode";

interface FluxOutput {
	images: { url: string }[];
}

export type ImageGenerationProvider = "fal" | "openai";

export interface GeneratedImageAsset {
	contentType?: string;
	provider: ImageGenerationProvider;
	url?: string;
	buffer?: Buffer;
}

interface GenerateImageOptions {
	imagePrompt: string;
	fakeData?: string;
	character?: VideoCharacter;
	provider?: ImageGenerationProvider;
	openaiApiKey?: string;
	lowQuality?: boolean;
}

export const MODEL_TEXT_TO_IMAGE = "fal-ai/flux-general";
export const OPENAI_IMAGE_MODEL = "gpt-image-1";

export async function generateImage({
	imagePrompt,
	fakeData,
	character,
	provider = "fal",
	openaiApiKey,
	lowQuality = false,
}: GenerateImageOptions): Promise<GeneratedImageAsset> {
	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
		const seed = Math.floor(Math.random() * 1000000);
		return {
			provider,
			url: `https://picsum.photos/seed/${seed}/540/960`,
		};
	}

	if (provider === "openai") {
		if (!openaiApiKey) {
			throw new Error("OPENAI_API_KEY manquante pour la génération d'image");
		}

		return generateOpenAIImage(imagePrompt, openaiApiKey, lowQuality);
	}

	return generateFalImage(imagePrompt, character);
}

async function generateFalImage(
	imagePrompt: string,
	character?: VideoCharacter,
): Promise<GeneratedImageAsset> {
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

	return {
		provider: "fal",
		url,
	};
}

async function generateOpenAIImage(
	imagePrompt: string,
	apiKey: string,
	lowQuality: boolean,
): Promise<GeneratedImageAsset> {
	const openai = new OpenAI({ apiKey });
	const response = await openai.images.generate({
		model: OPENAI_IMAGE_MODEL,
		prompt: imagePrompt,
		size: "1024x1536",
		quality: lowQuality ? "low" : "medium",
		n: 1,
	});

	const imageBase64 = response.data?.[0]?.b64_json;
	if (!imageBase64) {
		throw new Error("No image data returned by OpenAI");
	}

	return {
		provider: "openai",
		contentType: "image/png",
		buffer: Buffer.from(imageBase64, "base64"),
	};
}
