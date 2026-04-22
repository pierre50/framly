import { fal } from "@fal-ai/client";
import type { SceneDurationOption } from "@framly/shared";
import sharp from "sharp";
import { isFakeMode } from "./decompose/fakeData";

export const FAL_KLING_MODEL_HQ = "fal-ai/kling-video/v2/master/image-to-video";
export const FAL_KLING_MODEL_LQ =
	"fal-ai/kling-video/v1/standard/image-to-video";
export const REPLICATE_GROK_VIDEO_MODEL = "xai/grok-imagine-video";
export const OPENAI_VIDEO_MODEL_HQ = "sora-2-pro";
export const OPENAI_VIDEO_MODEL_LQ = "sora-2";
const OPENAI_VIDEO_API_URL = "https://api.openai.com/v1/videos";
const REPLICATE_API_URL = "https://api.replicate.com/v1";
const FALLBACK_FAKE_VIDEO_URL =
	"https://samplelib.com/lib/preview/mp4/sample-5s.mp4";
const OPENAI_POLL_INTERVAL_MS = 5_000;
const OPENAI_POLL_TIMEOUT_MS = 10 * 60 * 1000;
const REPLICATE_POLL_INTERVAL_MS = 5_000;
const REPLICATE_POLL_TIMEOUT_MS = 10 * 60 * 1000;

const MODERATION_REPLACEMENTS: [RegExp, string][] = [
	[/\bviolent(ly)?\b/gi, "sudden"],
	[/\bshockwave[s]?\b/gi, "wave"],
	[
		/\b(bodies|body)\s+(thrown|hurled|flying|projected|lifted|airborne)\b/gi,
		"figures displaced",
	],
	[
		/\b(people|persons?)\s+(thrown|hurled|flying|projected)\b/gi,
		"figures displaced",
	],
	[/\bhurled\b/gi, "moved"],
	[/\bobliterate[sd]?\b/gi, "destroyed"],
	[/\bpulveri[sz]e[sd]?\b/gi, "shattered"],
	[/\bexplode[sd]?\s+outward\b/gi, "burst apart"],
	[/\bwalls\s+explode[sd]?\b/gi, "walls collapse"],
	[/\bdetonation\b/gi, "impact"],
];

export function isModerationError(err: unknown): boolean {
	if (!(err instanceof Error)) return false;
	const msg = err.message.toLowerCase();
	return (
		msg.includes("moderation") ||
		msg.includes("blocked") ||
		msg.includes("content policy") ||
		msg.includes("safety system") ||
		msg.includes("inappropriate")
	);
}

export function getModerationErrorMessage(language: string): string {
	return language === "fr"
		? "Ce prompt a été bloqué par la modération. Modifiez le prompt vidéo et régénérez."
		: "This prompt was blocked by moderation. Edit the video prompt and regenerate.";
}

export function sanitizePromptForModeration(prompt: string): string {
	let sanitized = prompt;
	for (const [pattern, replacement] of MODERATION_REPLACEMENTS) {
		sanitized = sanitized.replace(pattern, replacement);
	}
	return sanitized.replace(/\s{2,}/g, " ").trim();
}

// Prompt de fallback utilisé uniquement si aucun videoPrompt n'est fourni.
// Vaut mieux un mouvement générique correct qu'un placeholder qui casse l'énergie.
const DEFAULT_VIDEO_PROMPT =
	"Subtle cinematic camera move around the main subject, gentle push in with slight parallax, one clear readable action or reaction, cloth, hair, particles, or environmental elements moving naturally, preserve the subject identity and composition";

interface KlingOutput {
	video: { url: string };
}

interface OpenAIVideoJob {
	id?: string;
	status?: string;
	error?: { message?: string } | null;
}

interface ReplicatePrediction {
	id?: string;
	status?: string;
	output?: string | string[] | null;
	error?: string | null;
	urls?: {
		get?: string;
	};
}

export type VideoGenerationProvider = "fal" | "openai" | "grok";

export interface GeneratedVideoAsset {
	contentType?: string;
	provider: VideoGenerationProvider;
	url?: string;
	buffer?: Buffer;
}

interface GenerateVideoOptions {
	imageUrl: string;
	duration: SceneDurationOption;
	fakeData?: string;
	videoPrompt?: string;
	provider?: VideoGenerationProvider;
	openaiApiKey?: string;
	replicateApiKey?: string;
	lowQuality?: boolean;
}

async function fetchPexelsVideo(apiKey: string): Promise<string> {
	const queries = ["lifestyle", "nature", "city", "business", "travel"];
	const query = queries[Math.floor(Math.random() * queries.length)];
	const res = await fetch(
		`https://api.pexels.com/videos/search?query=${query}&per_page=15&orientation=portrait`,
		{ headers: { Authorization: apiKey } },
	);
	const data = (await res.json()) as {
		videos?: {
			video_files?: {
				quality: string;
				link: string;
				width: number;
				height: number;
			}[];
		}[];
	};
	const videos = data.videos ?? [];
	const video = videos[Math.floor(Math.random() * videos.length)];
	const file =
		video?.video_files?.find((f) => f.width === 1080 && f.height === 1920) ??
		video?.video_files?.find((f) => f.quality === "hd") ??
		video?.video_files?.[0];
	if (!file?.link) throw new Error("No Pexels video found");
	return file.link;
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapOpenAIDuration(duration: SceneDurationOption): 8 | 12 {
	// OpenAI video currently supports 8s and 12s outputs.
	// We round up to preserve enough motion, then the assembly step keeps only
	// what is actually needed in the final edit.
	return duration <= 7 ? 8 : 12;
}

async function fetchBuffer(
	url: string,
	headers?: Record<string, string>,
): Promise<Buffer> {
	const response = await fetch(url, { headers });
	if (!response.ok) {
		throw new Error(`Failed to fetch ${url}: ${response.status}`);
	}

	return Buffer.from(await response.arrayBuffer());
}

async function prepareOpenAIReferenceImage(imageUrl: string): Promise<Blob> {
	const inputBuffer = await fetchBuffer(imageUrl);
	const normalizedBuffer = await sharp(inputBuffer)
		.resize(720, 1280, { fit: "cover", position: "center" })
		.png()
		.toBuffer();

	return new Blob([new Uint8Array(normalizedBuffer)], { type: "image/png" });
}

function getOpenAIStatusError(job: OpenAIVideoJob): string | null {
	if (job.error?.message) return job.error.message;

	switch (job.status) {
		case "failed":
		case "cancelled":
			return `OpenAI video generation ${job.status}`;
		default:
			return null;
	}
}

async function createOpenAIVideoJob(
	apiKey: string,
	finalPrompt: string,
	imageUrl: string,
	duration: SceneDurationOption,
	lowQuality: boolean,
): Promise<string> {
	const inputReference = await prepareOpenAIReferenceImage(imageUrl);
	const response = await fetch(OPENAI_VIDEO_API_URL, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
		},
		body: (() => {
			const formData = new FormData();
			formData.append(
				"model",
				lowQuality ? OPENAI_VIDEO_MODEL_LQ : OPENAI_VIDEO_MODEL_HQ,
			);
			formData.append("prompt", finalPrompt);
			formData.append("size", "720x1280");
			formData.append("seconds", String(mapOpenAIDuration(duration)));
			formData.append("input_reference", inputReference, "reference.png");
			return formData;
		})(),
	});

	const data = (await response
		.json()
		.catch(() => null)) as OpenAIVideoJob | null;
	if (!response.ok) {
		const message =
			data?.error?.message ??
			`OpenAI video creation failed with status ${response.status}`;
		throw new Error(message);
	}

	if (!data?.id) {
		throw new Error("OpenAI did not return a video job id");
	}

	return data.id;
}

async function pollOpenAIVideoJob(
	apiKey: string,
	jobId: string,
): Promise<OpenAIVideoJob> {
	const startedAt = Date.now();

	while (Date.now() - startedAt < OPENAI_POLL_TIMEOUT_MS) {
		const response = await fetch(`${OPENAI_VIDEO_API_URL}/${jobId}`, {
			headers: {
				Authorization: `Bearer ${apiKey}`,
			},
		});
		const data = (await response
			.json()
			.catch(() => null)) as OpenAIVideoJob | null;

		if (!response.ok) {
			const message =
				data?.error?.message ??
				`OpenAI video polling failed with status ${response.status}`;
			throw new Error(message);
		}

		if (!data) {
			throw new Error("OpenAI returned an empty polling response");
		}

		if (data.status === "completed") {
			return data;
		}

		const statusError = getOpenAIStatusError(data);
		if (statusError) {
			throw new Error(statusError);
		}

		await sleep(OPENAI_POLL_INTERVAL_MS);
	}

	throw new Error("OpenAI video generation timed out");
}

async function downloadOpenAIVideo(
	apiKey: string,
	jobId: string,
): Promise<GeneratedVideoAsset> {
	const buffer = await fetchBuffer(`${OPENAI_VIDEO_API_URL}/${jobId}/content`, {
		Authorization: `Bearer ${apiKey}`,
	});

	return {
		provider: "openai",
		contentType: "video/mp4",
		buffer,
	};
}

function mapReplicateDuration(duration: SceneDurationOption): number {
	return Math.min(15, Math.max(1, Math.round(duration)));
}

function getReplicatePredictionError(prediction: ReplicatePrediction): string | null {
	if (prediction.error) return prediction.error;

	switch (prediction.status) {
		case "failed":
		case "canceled":
			return `Replicate Grok video generation ${prediction.status}`;
		default:
			return null;
	}
}

function getReplicateOutputUrl(output: ReplicatePrediction["output"]): string | null {
	if (typeof output === "string") return output;
	if (Array.isArray(output)) {
		return output.find((item) => typeof item === "string") ?? null;
	}
	return null;
}

async function createReplicateGrokPrediction(
	apiKey: string,
	finalPrompt: string,
	imageUrl: string,
	duration: SceneDurationOption,
	lowQuality: boolean,
): Promise<ReplicatePrediction> {
	const response = await fetch(
		`${REPLICATE_API_URL}/models/${REPLICATE_GROK_VIDEO_MODEL}/predictions`,
		{
			method: "POST",
			headers: {
				Authorization: `Token ${apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				input: {
					prompt: finalPrompt,
					image: imageUrl,
					duration: mapReplicateDuration(duration),
					aspect_ratio: "9:16",
					resolution: lowQuality ? "480p" : "720p",
				},
			}),
		},
	);

	const data = (await response
		.json()
		.catch(() => null)) as ReplicatePrediction | null;
	if (!response.ok) {
		const message =
			data?.error ??
			`Replicate Grok video creation failed with status ${response.status}`;
		throw new Error(message);
	}

	if (!data?.id && !data?.urls?.get) {
		throw new Error("Replicate did not return a prediction id");
	}

	return data;
}

async function pollReplicatePrediction(
	apiKey: string,
	initialPrediction: ReplicatePrediction,
): Promise<ReplicatePrediction> {
	const startedAt = Date.now();
	let prediction = initialPrediction;

	while (Date.now() - startedAt < REPLICATE_POLL_TIMEOUT_MS) {
		if (prediction.status === "succeeded") {
			return prediction;
		}

		const statusError = getReplicatePredictionError(prediction);
		if (statusError) {
			throw new Error(statusError);
		}

		const predictionUrl =
			prediction.urls?.get ??
			(prediction.id
				? `${REPLICATE_API_URL}/predictions/${prediction.id}`
				: null);
		if (!predictionUrl) {
			throw new Error("Replicate prediction polling URL missing");
		}

		await sleep(REPLICATE_POLL_INTERVAL_MS);

		const response = await fetch(predictionUrl, {
			headers: {
				Authorization: `Token ${apiKey}`,
			},
		});
		const data = (await response
			.json()
			.catch(() => null)) as ReplicatePrediction | null;

		if (!response.ok) {
			const message =
				data?.error ??
				`Replicate Grok video polling failed with status ${response.status}`;
			throw new Error(message);
		}

		if (!data) {
			throw new Error("Replicate returned an empty polling response");
		}

		prediction = data;
	}

	throw new Error("Replicate Grok video generation timed out");
}

async function generateReplicateGrokVideo(
	imageUrl: string,
	duration: SceneDurationOption,
	videoPrompt: string | undefined,
	apiKey: string,
	lowQuality = false,
): Promise<GeneratedVideoAsset> {
	const finalPrompt = videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT;

	async function run(prompt: string): Promise<GeneratedVideoAsset> {
		const prediction = await createReplicateGrokPrediction(
			apiKey,
			prompt,
			imageUrl,
			duration,
			lowQuality,
		);
		const completedPrediction = await pollReplicatePrediction(apiKey, prediction);
		const videoUrl = getReplicateOutputUrl(completedPrediction.output);
		if (!videoUrl) {
			throw new Error("No video URL returned by Replicate Grok");
		}

		return {
			provider: "grok",
			contentType: "video/mp4",
			buffer: await fetchBuffer(videoUrl),
		};
	}

	try {
		return await run(finalPrompt);
	} catch (err) {
		if (!isModerationError(err)) throw err;
		return run(sanitizePromptForModeration(finalPrompt));
	}
}

async function falSubscribe(
	model: string,
	imageUrl: string,
	prompt: string,
	klingDuration: "5" | "10",
): Promise<GeneratedVideoAsset> {
	const result = await fal.subscribe(model, {
		input: { image_url: imageUrl, prompt, duration: klingDuration },
	});
	const output = result.data as KlingOutput;
	const videoUrl = output?.video?.url;
	if (!videoUrl)
		throw new Error(`No video URL returned by FAL for image: ${imageUrl}`);
	return { provider: "fal", url: videoUrl };
}

async function generateFalVideo(
	imageUrl: string,
	duration: SceneDurationOption,
	videoPrompt?: string,
	lowQuality = false,
): Promise<GeneratedVideoAsset> {
	// Kling supporte "5" ou "10" uniquement.
	// Les scènes de 7s sont rendues en 10s — l'assemblage FFmpeg gère la suite.
	const klingDuration: "5" | "10" = duration <= 5 ? "5" : "10";
	const model = lowQuality ? FAL_KLING_MODEL_LQ : FAL_KLING_MODEL_HQ;
	const finalPrompt = videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT;

	try {
		return await falSubscribe(model, imageUrl, finalPrompt, klingDuration);
	} catch (err) {
		if (!isModerationError(err)) throw err;
		return falSubscribe(
			model,
			imageUrl,
			sanitizePromptForModeration(finalPrompt),
			klingDuration,
		);
	}
}

async function generateOpenAIVideo(
	imageUrl: string,
	duration: SceneDurationOption,
	videoPrompt: string | undefined,
	apiKey: string,
	lowQuality = false,
): Promise<GeneratedVideoAsset> {
	const finalPrompt = videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT;

	async function run(prompt: string): Promise<GeneratedVideoAsset> {
		const jobId = await createOpenAIVideoJob(
			apiKey,
			prompt,
			imageUrl,
			duration,
			lowQuality,
		);
		await pollOpenAIVideoJob(apiKey, jobId);
		return downloadOpenAIVideo(apiKey, jobId);
	}

	try {
		return await run(finalPrompt);
	} catch (err) {
		if (!isModerationError(err)) throw err;
		return run(sanitizePromptForModeration(finalPrompt));
	}
}

export async function generateVideo({
	imageUrl,
	duration,
	fakeData,
	videoPrompt,
	provider = "fal",
	openaiApiKey,
	replicateApiKey,
	lowQuality = false,
}: GenerateVideoOptions): Promise<GeneratedVideoAsset> {
	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 4000 + Math.random() * 3000));
		const apiKey = process.env.PEXELS_API_KEY;
		if (apiKey) {
			return {
				provider,
				url: await fetchPexelsVideo(apiKey).catch(
					() => FALLBACK_FAKE_VIDEO_URL,
				),
			};
		}
		return {
			provider,
			url: FALLBACK_FAKE_VIDEO_URL,
		};
	}

	if (provider === "openai") {
		if (!openaiApiKey) {
			throw new Error("OPENAI_API_KEY manquante pour la génération vidéo");
		}

		return generateOpenAIVideo(
			imageUrl,
			duration,
			videoPrompt,
			openaiApiKey,
			lowQuality,
		);
	}

	if (provider === "grok") {
		if (!replicateApiKey) {
			throw new Error("REPLICATE_KEY manquante pour la génération vidéo Grok");
		}

		return generateReplicateGrokVideo(
			imageUrl,
			duration,
			videoPrompt,
			replicateApiKey,
			lowQuality,
		);
	}

	return generateFalVideo(imageUrl, duration, videoPrompt, lowQuality);
}
