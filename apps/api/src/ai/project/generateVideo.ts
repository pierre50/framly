import { fal } from "@fal-ai/client";
import type { SceneDurationOption } from "@framly/shared";
import sharp from "sharp";
import { isFakeMode } from "./decompose/dev/fakeData";
import {
	XAI_DEFAULT_VIDEO_RESOLUTION,
	getXAIVideoStatusApiUrl,
	mapXAIVideoDuration,
	XAI_VIDEO_GENERATIONS_API_URL,
	XAI_VIDEO_MODEL,
	XAI_VIDEO_POLL_INTERVAL_MS,
	XAI_VIDEO_POLL_TIMEOUT_MS,
} from "./xai";

export const FAL_KLING_MODEL_HQ = "fal-ai/kling-video/v2/master/image-to-video";
export const FAL_KLING_MODEL_LQ =
	"fal-ai/kling-video/v1/standard/image-to-video";
export const OPENAI_VIDEO_MODEL_HQ = "sora-2-pro";
export const OPENAI_VIDEO_MODEL_LQ = "sora-2";
const OPENAI_VIDEO_API_URL = "https://api.openai.com/v1/videos";
const FALLBACK_FAKE_VIDEO_URL =
	"https://samplelib.com/lib/preview/mp4/sample-5s.mp4";
const OPENAI_POLL_INTERVAL_MS = 5_000;
const OPENAI_POLL_TIMEOUT_MS = 10 * 60 * 1000;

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
const XAI_NO_SUBTITLE_DIRECTIVE =
	"No subtitles, no captions, no text overlays, no burned-in text, no on-screen writing.";

function enforceXAIVideoNoSubtitle(prompt: string): string {
	const trimmedPrompt = prompt.trim();
	if (!trimmedPrompt) return XAI_NO_SUBTITLE_DIRECTIVE;

	const normalizedPrompt = trimmedPrompt.toLowerCase();
	const alreadyBlocksSubtitles =
		normalizedPrompt.includes("no subtitles") ||
		normalizedPrompt.includes("no subtitle") ||
		normalizedPrompt.includes("no captions") ||
		normalizedPrompt.includes("no text overlays") ||
		normalizedPrompt.includes("no burned-in text") ||
		normalizedPrompt.includes("no on-screen writing");

	return alreadyBlocksSubtitles
		? trimmedPrompt
		: `${trimmedPrompt}. ${XAI_NO_SUBTITLE_DIRECTIVE}`;
}

interface KlingOutput {
	video: { url: string };
}

interface OpenAIVideoJob {
	id?: string;
	status?: string;
	error?: { message?: string } | null;
}

interface XAIVideoGenerationRequest {
	request_id?: string;
	error?: {
		message?: string;
	} | null;
}

interface XAIVideoResponse {
	status?: string;
	model?: string;
	progress?: number;
	video?: {
		url?: string;
		duration?: number;
		respect_moderation?: boolean;
	} | null;
	error?: {
		message?: string;
	} | null;
	failure?: {
		message?: string;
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
	xaiApiKey?: string;
	lowQuality?: boolean;
	cancellationRequested?: () => Promise<boolean>;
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

class VideoGenerationCancelledError extends Error {
	constructor() {
		super("Video generation cancelled");
		this.name = "VideoGenerationCancelledError";
	}
}

async function throwIfCancellationRequested(
	cancellationRequested?: () => Promise<boolean>,
) {
	if (cancellationRequested && (await cancellationRequested())) {
		throw new VideoGenerationCancelledError();
	}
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
	cancellationRequested?: () => Promise<boolean>,
): Promise<OpenAIVideoJob> {
	const startedAt = Date.now();

	while (Date.now() - startedAt < OPENAI_POLL_TIMEOUT_MS) {
		await throwIfCancellationRequested(cancellationRequested);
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

function getXAIVideoError(video: XAIVideoResponse): string | null {
	if (video.error?.message) return video.error.message;
	if (video.failure?.message) return video.failure.message;

	switch (video.status) {
		case "failed":
		case "expired":
			return `xAI Grok video generation ${video.status}`;
		default:
			return null;
	}
}

async function createXAIVideoGeneration(
	apiKey: string,
	finalPrompt: string,
	imageUrl: string,
	duration: SceneDurationOption,
	_lowQuality: boolean,
): Promise<string> {
	const response = await fetch(XAI_VIDEO_GENERATIONS_API_URL, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			model: XAI_VIDEO_MODEL,
			prompt: finalPrompt,
			image: { url: imageUrl },
			duration: mapXAIVideoDuration(duration),
			aspect_ratio: "9:16",
			// Grok video stays on 480p by default for now: it is faster, cheaper,
			// and the product currently does not rely on a visible quality jump.
			resolution: XAI_DEFAULT_VIDEO_RESOLUTION,
		}),
	});

	const data = (await response
		.json()
		.catch(() => null)) as XAIVideoGenerationRequest | null;
	if (!response.ok) {
		const message =
			data?.error?.message ??
			`xAI Grok video creation failed with status ${response.status}`;
		throw new Error(message);
	}

	if (!data?.request_id) {
		throw new Error("xAI did not return a video request id");
	}

	return data.request_id;
}

async function pollXAIVideoGeneration(
	apiKey: string,
	requestId: string,
	cancellationRequested?: () => Promise<boolean>,
): Promise<XAIVideoResponse> {
	const startedAt = Date.now();
	while (Date.now() - startedAt < XAI_VIDEO_POLL_TIMEOUT_MS) {
		await throwIfCancellationRequested(cancellationRequested);
		const response = await fetch(getXAIVideoStatusApiUrl(requestId), {
			headers: {
				Authorization: `Bearer ${apiKey}`,
			},
		});
		const data = (await response
			.json()
			.catch(() => null)) as XAIVideoResponse | null;

		if (!response.ok) {
			const message =
				data?.error?.message ??
				`xAI Grok video polling failed with status ${response.status}`;
			throw new Error(message);
		}

		if (!data) {
			throw new Error("xAI returned an empty video polling response");
		}

		if (data.status === "done") {
			return data;
		}

		const statusError = getXAIVideoError(data);
		if (statusError) {
			throw new Error(statusError);
		}

		await sleep(XAI_VIDEO_POLL_INTERVAL_MS);
	}

	throw new Error("xAI Grok video generation timed out");
}

async function generateXAIGrokVideo(
	imageUrl: string,
	duration: SceneDurationOption,
	videoPrompt: string | undefined,
	apiKey: string,
	lowQuality = false,
	cancellationRequested?: () => Promise<boolean>,
): Promise<GeneratedVideoAsset> {
	const finalPrompt = enforceXAIVideoNoSubtitle(
		videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT,
	);

	async function run(prompt: string): Promise<GeneratedVideoAsset> {
		await throwIfCancellationRequested(cancellationRequested);
		const requestId = await createXAIVideoGeneration(
			apiKey,
			prompt,
			imageUrl,
			duration,
			lowQuality,
		);
		const completedVideo = await pollXAIVideoGeneration(
			apiKey,
			requestId,
			cancellationRequested,
		);
		await throwIfCancellationRequested(cancellationRequested);
		const videoUrl = completedVideo.video?.url;
		if (!videoUrl) {
			throw new Error("No video URL returned by xAI Grok");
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
	cancellationRequested?: () => Promise<boolean>,
): Promise<GeneratedVideoAsset> {
	const finalPrompt = videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT;

	async function run(prompt: string): Promise<GeneratedVideoAsset> {
		await throwIfCancellationRequested(cancellationRequested);
		const jobId = await createOpenAIVideoJob(
			apiKey,
			prompt,
			imageUrl,
			duration,
			lowQuality,
		);
		await pollOpenAIVideoJob(apiKey, jobId, cancellationRequested);
		await throwIfCancellationRequested(cancellationRequested);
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
	xaiApiKey,
	lowQuality = false,
	cancellationRequested,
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
			cancellationRequested,
		);
	}

	if (provider === "grok") {
		if (!xaiApiKey) {
			throw new Error("XAI_API_KEY manquante pour la génération vidéo Grok");
		}

		return generateXAIGrokVideo(
			imageUrl,
			duration,
			videoPrompt,
			xaiApiKey,
			lowQuality,
			cancellationRequested,
		);
	}

	return generateFalVideo(imageUrl, duration, videoPrompt, lowQuality);
}
