import type { ProjectAiCall } from "../types/video.js";

interface ProjectAiCallCostEstimate {
	usd: number;
	isLogged: boolean;
}

interface TokenPrice {
	inputUsdPerMillion: number;
	outputUsdPerMillion: number;
}

const TEXT_MODEL_PRICES: { pattern: RegExp; price: TokenPrice }[] = [
	// OpenAI GPT-5 family (most specific first)
	{
		pattern: /^gpt-5-nano(?:$|-)/i,
		price: { inputUsdPerMillion: 0.05, outputUsdPerMillion: 0.4 },
	},
	{
		pattern: /^gpt-5-mini(?:$|-)/i,
		price: { inputUsdPerMillion: 0.25, outputUsdPerMillion: 2 },
	},
	{
		pattern: /^gpt-5(?:$|-)/i,
		price: { inputUsdPerMillion: 1.25, outputUsdPerMillion: 10 },
	},
	// OpenAI GPT-4.1 family
	{
		pattern: /^gpt-4\.1-nano(?:$|-)/i,
		price: { inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.4 },
	},
	{
		pattern: /^gpt-4\.1-mini(?:$|-)/i,
		price: { inputUsdPerMillion: 0.4, outputUsdPerMillion: 1.6 },
	},
	{
		pattern: /^gpt-4\.1(?:$|-)/i,
		price: { inputUsdPerMillion: 2, outputUsdPerMillion: 8 },
	},
	// OpenAI GPT-4o family
	{
		pattern: /^gpt-4o-mini(?:$|-)/i,
		price: { inputUsdPerMillion: 0.15, outputUsdPerMillion: 0.6 },
	},
	{
		pattern: /^gpt-4o(?:$|-)/i,
		price: { inputUsdPerMillion: 2.5, outputUsdPerMillion: 10 },
	},
	// OpenAI reasoning models
	{
		pattern: /^o4-mini(?:$|-)/i,
		price: { inputUsdPerMillion: 1.1, outputUsdPerMillion: 4.4 },
	},
	{
		pattern: /^o3(?:$|-)/i,
		price: { inputUsdPerMillion: 2, outputUsdPerMillion: 8 },
	},
	// xAI Grok text models
	{
		pattern: /^grok-3-mini(?:$|-)/i,
		price: { inputUsdPerMillion: 0.3, outputUsdPerMillion: 0.5 },
	},
	{
		pattern: /^grok-[34](?:$|-)/i,
		price: { inputUsdPerMillion: 3, outputUsdPerMillion: 15 },
	},
	{
		pattern: /^grok-2(?:$|-)/i,
		price: { inputUsdPerMillion: 2, outputUsdPerMillion: 10 },
	},
	// Anthropic
	{
		pattern: /claude.*haiku/i,
		price: { inputUsdPerMillion: 1, outputUsdPerMillion: 5 },
	},
	{
		pattern: /claude.*sonnet|anthropic\/claude/i,
		price: { inputUsdPerMillion: 3, outputUsdPerMillion: 15 },
	},
];
const XAI_GROK_IMAGE_USD_PER_IMAGE = 0.07;
const XAI_TTS_USD_PER_MILLION_CHARACTERS = 4.2;
const XAI_GROK_VIDEO_ESTIMATED_USD_PER_SECOND = 0.05;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getNumber(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string") {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return null;
}

function getString(value: unknown): string | null {
	return typeof value === "string" && value.trim().length > 0
		? value
		: null;
}

function estimateTextCost(call: ProjectAiCall): number | null {
	const model = call.model ?? "";
	const price = TEXT_MODEL_PRICES.find(({ pattern }) => pattern.test(model))?.price;
	if (!price || call.inputTokens == null || call.outputTokens == null) return null;

	return (
		(call.inputTokens / 1_000_000) * price.inputUsdPerMillion +
		(call.outputTokens / 1_000_000) * price.outputUsdPerMillion
	);
}

function parseImageMegapixels(size: unknown): number | null {
	const value = getString(size);
	if (!value) return null;
	const match = value.match(/^(\d+)x(\d+)$/i);
	if (!match) return null;
	const width = Number(match[1]);
	const height = Number(match[2]);
	if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
	return Math.max(1, Math.ceil((width * height) / 1_000_000));
}

function estimateImageCost(call: ProjectAiCall): number | null {
	const payload = isRecord(call.requestPayload) ? call.requestPayload : {};
	const model = call.model?.toLowerCase() ?? "";
	const provider = call.provider.toLowerCase();
	if (provider === "fal") {
		const megapixels = parseImageMegapixels(payload.imageSize) ?? 1;
		const pricePerMegapixel = model.includes("flux-general") ? 0.075 : 0.025;
		return megapixels * pricePerMegapixel;
	}

	if (provider === "openai" && model.includes("gpt-image-1")) {
		return 0.063;
	}

	if (provider === "grok" || model.includes("grok-imagine-image")) {
		return XAI_GROK_IMAGE_USD_PER_IMAGE;
	}

	return null;
}

function estimateVideoCost(call: ProjectAiCall): number | null {
	const payload = isRecord(call.requestPayload) ? call.requestPayload : {};
	const model = call.model?.toLowerCase() ?? "";
	const provider = call.provider.toLowerCase();
	const requestedDuration = getNumber(payload.duration) ?? 5;

	if (provider === "fal") {
		if (model.includes("/v2/master")) return requestedDuration * 0.28;
		if (model.includes("/v1/standard")) return requestedDuration * 0.045;
		return null;
	}

	if (provider === "grok" || model.includes("xai/grok-imagine-video")) {
		// We currently log Grok video generations as explicit 480p requests, but
		// keep a single per-second estimate until we track a reliable public price
		// delta by resolution in the product cost model.
		return requestedDuration * XAI_GROK_VIDEO_ESTIMATED_USD_PER_SECOND;
	}

	if (provider === "openai") {
		const billedSeconds = requestedDuration <= 7 ? 8 : 12;
		if (model.includes("sora-2-pro")) return billedSeconds * 0.3;
		if (model.includes("sora-2")) return billedSeconds * 0.1;
	}

	return null;
}

function estimateAudioCost(call: ProjectAiCall): number | null {
	const payload = isRecord(call.requestPayload) ? call.requestPayload : {};
	const model = call.model?.toLowerCase() ?? "";
	const provider = call.provider.toLowerCase();
	const text =
		getString(payload.input) ??
		getString(payload.prompt) ??
		call.finalPrompt ??
		call.userPrompt ??
		"";
	const characters = text.length;

	if (provider === "piper" || provider === "kokoro") return 0;
	if (characters <= 0) return null;

	if (provider === "fal" && model.includes("minimax")) {
		return (characters / 1000) * 0.1;
	}

	if (provider === "openai") {
		const pricePerMillionCharacters = model.includes("tts-1-hd") ? 30 : 15;
		return (characters / 1_000_000) * pricePerMillionCharacters;
	}

	if (provider === "grok" || model.includes("xai-tts")) {
		return (characters / 1_000_000) * XAI_TTS_USD_PER_MILLION_CHARACTERS;
	}

	return null;
}

export function estimateProjectAiCallCostUsd(
	call: ProjectAiCall,
): ProjectAiCallCostEstimate | null {
	if (call.costUsd != null && Number.isFinite(call.costUsd)) {
		return { usd: call.costUsd, isLogged: true };
	}

	const usd =
		call.step === "decompose" || call.step === "translate_narration"
			? estimateTextCost(call)
			: call.step === "generate_audio"
				? estimateAudioCost(call)
				: call.step === "generate_image"
					? estimateImageCost(call)
					: call.step === "generate_video"
						? estimateVideoCost(call)
						: null;

	if (usd == null || !Number.isFinite(usd)) return null;
	return { usd, isLogged: false };
}
