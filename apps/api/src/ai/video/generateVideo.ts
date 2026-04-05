import { fal } from "@fal-ai/client";
import { isFakeMode } from "./fakeMode";

const FAL_KLING_MODEL_HQ = "fal-ai/kling-video/v2/master/image-to-video";
const FAL_KLING_MODEL_LQ = "fal-ai/kling-video/v1/standard/image-to-video";
const FALLBACK_FAKE_VIDEO_URL =
	"https://samplelib.com/lib/preview/mp4/sample-5s.mp4";

// Prompt de fallback utilisé uniquement si aucun videoPrompt n'est fourni.
// Vaut mieux un mouvement générique correct qu'un placeholder qui casse l'énergie.
const DEFAULT_VIDEO_PROMPT =
	"Slow dramatic push in toward subject, smooth motion, subject reacts subtly";

interface KlingOutput {
	video: { url: string };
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

export async function generateVideo(
	imageUrl: string,
	duration: 5 | 7 | 10,
	fakeData?: string,
	videoPrompt?: string,
): Promise<string> {
	if (isFakeMode(fakeData)) {
		await new Promise((r) => setTimeout(r, 4000 + Math.random() * 3000));
		const apiKey = process.env.PEXELS_API_KEY;
		if (apiKey) {
			return await fetchPexelsVideo(apiKey).catch(
				() => FALLBACK_FAKE_VIDEO_URL,
			);
		}
		return FALLBACK_FAKE_VIDEO_URL;
	}

	// Kling supporte "5" ou "10" uniquement.
	// Les scènes de 7s sont rendues en 10s — l'assemblage FFmpeg trim ensuite.
	const klingDuration: "5" | "10" = duration <= 5 ? "5" : "10";

	const model =
		process.env.LOW_QUALITY === "true"
			? FAL_KLING_MODEL_LQ
			: FAL_KLING_MODEL_HQ;

	const finalPrompt = videoPrompt?.trim() || DEFAULT_VIDEO_PROMPT;

	const result = await fal.subscribe(model, {
		input: {
			image_url: imageUrl,
			prompt: finalPrompt,
			duration: klingDuration,
		},
	});

	const output = result.data as KlingOutput;
	const videoUrl = output?.video?.url;
	if (!videoUrl)
		throw new Error(`No video URL returned by FAL for image: ${imageUrl}`);
	return videoUrl;
}
