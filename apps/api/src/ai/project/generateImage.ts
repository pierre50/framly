import { fal } from "@fal-ai/client";
import type { VideoCharacter } from "@framly/shared";
import OpenAI from "openai";
import { isFakeMode } from "./decompose/dev/fakeData";
import {
	resolveXAIImageResolution,
	XAI_IMAGE_GENERATIONS_API_URL,
	XAI_IMAGE_MODEL,
} from "./xai";
export { XAI_IMAGE_MODEL } from "./xai";

interface FluxOutput {
	images: { url: string }[];
}

export type ImageGenerationProvider = "fal" | "openai" | "grok";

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
	xaiApiKey?: string;
	lowQuality?: boolean;
}

export const MODEL_TEXT_TO_IMAGE = "fal-ai/flux-general";
export const OPENAI_IMAGE_MODEL = "gpt-image-1";
interface XAIImageGenerationResponse {
	data?: {
		b64_json?: string;
		url?: string;
	}[];
	error?: {
		message?: string;
	};
}

export async function generateImage({
	imagePrompt,
	fakeData,
	character,
	provider = "fal",
	openaiApiKey,
	xaiApiKey,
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

	if (provider === "grok") {
		if (!xaiApiKey) {
			throw new Error("XAI_API_KEY manquante pour la génération d'image Grok");
		}

		return generateXAIImage(imagePrompt, xaiApiKey, lowQuality);
	}

	return generateFalImage(imagePrompt, character);
}

async function generateFalImage(
	imagePrompt: string,
	_character?: VideoCharacter,
): Promise<GeneratedImageAsset> {
	const result = await fal.subscribe(MODEL_TEXT_TO_IMAGE, {
		input: {
			prompt: imagePrompt,
			image_size: { width: 540, height: 960 },
			num_inference_steps: 28,
			num_images: 1,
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

async function generateXAIImage(
	imagePrompt: string,
	apiKey: string,
	lowQuality: boolean,
): Promise<GeneratedImageAsset> {
	const response = await fetch(XAI_IMAGE_GENERATIONS_API_URL, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			model: XAI_IMAGE_MODEL,
			prompt: imagePrompt,
			n: 1,
			aspect_ratio: "9:16",
			resolution: resolveXAIImageResolution(lowQuality),
			response_format: "b64_json",
		}),
	});

	const data = (await response
		.json()
		.catch(() => null)) as XAIImageGenerationResponse | null;
	if (!response.ok) {
		const message =
			data?.error?.message ??
			`xAI image generation failed with status ${response.status}`;
		throw new Error(message);
	}

	const imageBase64 = data?.data?.[0]?.b64_json;
	if (imageBase64) {
		return {
			provider: "grok",
			contentType: "image/jpeg",
			buffer: Buffer.from(imageBase64, "base64"),
		};
	}

	const url = data?.data?.[0]?.url;
	if (!url) {
		throw new Error("No image data returned by xAI Grok");
	}

	return {
		provider: "grok",
		url,
	};
}
