import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SceneDurationOption, VideoVisualStyle } from "@framly/shared";
import { normalizeVideoVisualStyle } from "@framly/shared";
import { execa } from "execa";
import type { FastifyInstance } from "fastify";
import ffmpegStatic from "ffmpeg-static";
import ffmpeg from "fluent-ffmpeg";
import { isFakeMode } from "../../ai/project/decompose/dev/fakeData";

if (ffmpegStatic) ffmpeg.setFfmpegPath(ffmpegStatic);

const OUTPUT_WIDTH = 720;
const OUTPUT_HEIGHT = 1280;
const OUTPUT_FPS = 24;
const SUBTITLE_AUDIO_TAIL_SECONDS = 0.06;
const SUBTITLE_MIN_TIMELINE_SECONDS = 0.9;
const SUBTITLE_SCENE_END_GAP_SECONDS = 0.06;
// Delay before first subtitle beat when narration is embedded in the video (no separate TTS).
// The video model always generates a brief intro action before the character starts speaking.
const SUBTITLE_VIDEO_NARRATION_START_OFFSET_SECONDS = 0.6;

interface AssemblyProfile {
	subtitleMarginV: number;
	subtitleMarginH: number;
	subtitleFontSize: number;
	subtitlePrimaryColour: string;
	subtitleHighlightColour: string;
	subtitleMaxCharsPerLine: number;
	subtitleOutline: number;
	subtitleShadow: number;
	subtitleBold: boolean;
	subtitleSpacing: number;
	subtitleBorderStyle: 1 | 3;
	subtitleBackColour: string;
	ambienceVolumeWithNarration: number;
	ambienceVolumeWithoutNarration: number;
}

const DEFAULT_PROFILE: AssemblyProfile = {
	subtitleMarginV: 170,
	subtitleMarginH: 48,
	subtitleFontSize: 52,
	subtitlePrimaryColour: "&H00FFFFFF",
	subtitleHighlightColour: "&H004DD8FF",
	subtitleMaxCharsPerLine: 22,
	subtitleOutline: 3.0,
	subtitleShadow: 0,
	subtitleBold: true,
	subtitleSpacing: 0.8,
	subtitleBorderStyle: 1,
	subtitleBackColour: "&H4D000000",
	ambienceVolumeWithNarration: 0.14,
	ambienceVolumeWithoutNarration: 0.32,
};

function buildFfmpegError(
	stage: string,
	err: Error,
	stdout?: string | null,
	stderr?: string | null,
): Error {
	const details = [stderr, stdout].find(
		(value) => typeof value === "string" && value.trim().length > 0,
	);
	const message = details?.trim() || err.message || "Erreur ffmpeg inconnue";
	return new Error(`${stage}: ${message}`);
}

function getAssemblyProfile(visualStyle?: VideoVisualStyle): AssemblyProfile {
	switch (normalizeVideoVisualStyle(visualStyle)) {
		case "dreamcore":
		case "liminal":
			return {
				...DEFAULT_PROFILE,
				subtitleMarginV: 162,
				ambienceVolumeWithNarration: 0.12,
				ambienceVolumeWithoutNarration: 0.28,
			};
		case "analog_horror":
		case "archive_vhs":
			return {
				...DEFAULT_PROFILE,
				subtitleFontSize: 44,
				subtitleMaxCharsPerLine: 24,
				subtitleBorderStyle: 1,
				subtitleOutline: 3.5,
				ambienceVolumeWithNarration: 0.1,
				ambienceVolumeWithoutNarration: 0.24,
			};
		case "disposable_film":
			return {
				...DEFAULT_PROFILE,
				subtitleMarginV: 142,
				ambienceVolumeWithNarration: 0.16,
				ambienceVolumeWithoutNarration: 0.34,
			};
		case "editorial":
			return {
				...DEFAULT_PROFILE,
				subtitleMarginV: 174,
				subtitleFontSize: 46,
				subtitleBorderStyle: 1,
				subtitleOutline: 3.0,
				ambienceVolumeWithNarration: 0.12,
				ambienceVolumeWithoutNarration: 0.26,
			};
		default:
			return DEFAULT_PROFILE;
	}
}

function escapeFilterPath(filePath: string): string {
	return filePath
		.replace(/\\/g, "\\\\")
		.replace(/:/g, "\\:")
		.replace(/,/g, "\\,")
		.replace(/\[/g, "\\[")
		.replace(/\]/g, "\\]")
		.replace(/'/g, "\\'");
}

function normalizeAssColour(colour: string): string {
	return colour.endsWith("&") ? colour : `${colour}&`;
}

function formatAssTimestamp(totalSeconds: number): string {
	const totalCentiseconds = Math.max(0, Math.round(totalSeconds * 100));
	const hours = Math.floor(totalCentiseconds / 360000);
	const minutes = Math.floor((totalCentiseconds % 360000) / 6000);
	const seconds = Math.floor((totalCentiseconds % 6000) / 100);
	const centiseconds = totalCentiseconds % 100;

	return [hours, minutes, seconds]
		.map((value, index) =>
			index === 0 ? String(value) : String(value).padStart(2, "0"),
		)
		.join(":")
		.concat(`.${String(centiseconds).padStart(2, "0")}`);
}

function wrapSubtitleText(text: string, maxCharsPerLine: number): string {
	const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

	if (words.length === 0) return "";

	const lines: string[] = [];
	let currentLine = "";

	for (const word of words) {
		const candidate = currentLine ? `${currentLine} ${word}` : word;
		if (candidate.length <= maxCharsPerLine || !currentLine) {
			currentLine = candidate;
			continue;
		}

		lines.push(currentLine);
		currentLine = word;

		if (lines.length === 1) {
		}
	}

	if (currentLine) lines.push(currentLine);
	return lines.slice(0, 2).join("\n");
}

interface SubtitleBeat {
	text: string;
	weight: number;
}

const SUBTITLE_WEAK_BOUNDARY_WORDS = new Set([
	// French
	"a",
	"à",
	"afin",
	"ainsi",
	"alors",
	"après",
	"au",
	"aucun",
	"aucune",
	"aux",
	"avec",
	"car",
	"ce",
	"ces",
	"cet",
	"cette",
	"comme",
	"dans",
	"de",
	"des",
	"du",
	"elle",
	"elles",
	"en",
	"entre",
	"et",
	"eux",
	"il",
	"ils",
	"je",
	"la",
	"le",
	"les",
	"leur",
	"leurs",
	"lui",
	"ma",
	"mais",
	"mes",
	"mon",
	"ne",
	"ni",
	"nos",
	"notre",
	"on",
	"ou",
	"où",
	"par",
	"pas",
	"pour",
	"qu",
	"que",
	"qui",
	"sa",
	"se",
	"ses",
	"son",
	"sous",
	"sur",
	"ta",
	"te",
	"tes",
	"toi",
	"ton",
	"tu",
	"un",
	"une",
	"vers",
	"vos",
	"votre",
	"y",
	// English
	"a",
	"an",
	"and",
	"as",
	"at",
	"by",
	"for",
	"from",
	"in",
	"into",
	"its",
	"of",
	"on",
	"or",
	"our",
	"out",
	"the",
	"their",
	"this",
	"those",
	"through",
	"to",
	"toward",
	"under",
	"until",
	"with",
]);

function stripOuterPunctuation(word: string): string {
	return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function endsWithHardPause(word: string): boolean {
	return /[.!?:;]$/.test(word);
}

function endsWithSoftPause(word: string): boolean {
	return /[,]$/.test(word);
}

function isLightConnectorWord(word: string): boolean {
	const normalized = stripOuterPunctuation(word).toLowerCase();
	return SUBTITLE_WEAK_BOUNDARY_WORDS.has(normalized);
}

function countSubtitleWords(text: string): number {
	return text.replace(/\n/g, " ").split(" ").filter(Boolean).length;
}

function splitSubtitleLines(text: string): string[][] {
	return text
		.split("\n")
		.map((line) => line.split(" ").filter(Boolean))
		.filter((line) => line.length > 0);
}

function endsWithWeakBoundary(words: string[]): boolean {
	const lastWord = words.at(-1);
	return lastWord ? isLightConnectorWord(lastWord) : false;
}

function startsWithWeakBoundary(words: string[]): boolean {
	const firstWord = words[0];
	return firstWord ? isLightConnectorWord(firstWord) : false;
}

function isTooShortToStandAlone(words: string[]): boolean {
	if (words.length <= 1) return true;
	if (words.length === 2) {
		return words.some((word) => isLightConnectorWord(word));
	}
	return false;
}

function estimateWordWeight(word: string): number {
	const normalized = stripOuterPunctuation(word);

	if (!normalized) return 0.6;

	let weight = 1;
	if (normalized.length >= 7) weight += 0.2;
	if (/\d/.test(normalized)) weight += 0.15;
	if (!isLightConnectorWord(normalized)) weight += 0.1;
	if (endsWithHardPause(word)) weight += 0.15;
	if (endsWithSoftPause(word)) weight += 0.05;

	return weight;
}

function estimateHighlightScore(
	word: string,
	index: number,
	total: number,
): number {
	const normalized = stripOuterPunctuation(word);
	if (!normalized) return -Infinity;
	if (isLightConnectorWord(normalized)) return -Infinity;

	let score = 0.8;

	if (normalized.length >= 4) score += 0.45;
	if (normalized.length >= 7) score += 0.55;
	if (/\d/.test(normalized)) score += 1.4;
	if (/^[A-ZÀ-ÖØ-Þ]/u.test(normalized)) score += 0.45;
	if (/[!?]/.test(word)) score += 0.2;
	if (index === total - 1) score += 0.15;
	if (total <= 2) score -= 0.25;

	return score;
}

function pickHighlightedWordIndex(text: string): number | null {
	const words = text.replace(/\n/g, " ").split(" ").filter(Boolean);
	if (words.length === 0) return null;

	let bestIndex: number | null = null;
	let bestScore = 1.15;

	for (const [index, word] of words.entries()) {
		const score = estimateHighlightScore(word, index, words.length);
		if (score > bestScore) {
			bestScore = score;
			bestIndex = index;
		}
	}

	return bestIndex;
}

function escapeAssText(text: string): string {
	return text
		.replace(/\\/g, "\\\\")
		.replace(/\{/g, "\\{")
		.replace(/\}/g, "\\}");
}

function renderHighlightedAssText(
	text: string,
	profile: AssemblyProfile,
	highlightedWordIndex?: number | null,
): string {
	const lines = splitSubtitleLines(text);
	if (lines.length === 0) return "";

	let currentWordIndex = 0;

	return lines
		.map((line) =>
			line
				.map((word) => {
					const rendered = escapeAssText(word);
					const shouldHighlight = currentWordIndex === highlightedWordIndex;
					currentWordIndex += 1;

					if (!shouldHighlight) return rendered;
					return `{\\c${normalizeAssColour(profile.subtitleHighlightColour)}}${rendered}{\\r}`;
				})
				.join(" "),
		)
		.join("\\N");
}

function splitNarrationIntoSubtitleBeats(
	text: string,
	profile: AssemblyProfile,
): SubtitleBeat[] {
	const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

	if (words.length === 0) return [];

	const beats: SubtitleBeat[] = [];
	let currentWords: string[] = [];
	let currentWeight = 0;

	const flush = () => {
		if (currentWords.length === 0) return;
		beats.push({
			text: wrapSubtitleText(
				currentWords.join(" "),
				profile.subtitleMaxCharsPerLine,
			),
			weight: Math.max(currentWeight, 0.8),
		});
		currentWords = [];
		currentWeight = 0;
	};

	for (const [wordIndex, word] of words.entries()) {
		const candidateWords = [...currentWords, word];
		const candidateText = candidateWords.join(" ");
		const wrappedCandidate = wrapSubtitleText(
			candidateText,
			profile.subtitleMaxCharsPerLine,
		);
		const candidateLineCount = wrappedCandidate
			.split("\n")
			.filter(Boolean).length;
		const shouldBreakBeforeWord =
			currentWords.length >= 4 ||
			(currentWords.length >= 2 &&
				(candidateLineCount > 2 ||
					candidateText.length > profile.subtitleMaxCharsPerLine * 1.55));
		const wouldCreateWeakTrailingBeat =
			currentWords.length > 0 &&
			(endsWithWeakBoundary(currentWords) ||
				isTooShortToStandAlone(currentWords));

		if (shouldBreakBeforeWord && !wouldCreateWeakTrailingBeat) {
			flush();
		}

		currentWords.push(word);
		currentWeight += estimateWordWeight(word);

		const shouldBreakAfterWord =
			currentWords.length >= 4 ||
			(currentWords.length >= 3 &&
				(endsWithHardPause(word) ||
					(endsWithSoftPause(word) && !isLightConnectorWord(word))));
		const wouldCreateWeakLeadingBeat =
			wordIndex < words.length - 1 &&
			startsWithWeakBoundary(words.slice(wordIndex + 1));

		if (shouldBreakAfterWord && !wouldCreateWeakLeadingBeat) {
			flush();
		}
	}

	flush();

	if (beats.length <= 1) return beats;

	const merged: SubtitleBeat[] = [];

	for (const beat of beats) {
		const beatWordCount = countSubtitleWords(beat.text);
		const previous = merged.at(-1);
		if (
			previous &&
			(beatWordCount === 1 ||
				startsWithWeakBoundary(beat.text.replace(/\n/g, " ").split(" "))) &&
			countSubtitleWords(previous.text) <= 4
		) {
			const combinedFlat = `${previous.text.replace(/\n/g, " ")} ${beat.text.replace(/\n/g, " ")}`;
			const combinedWrapped = wrapSubtitleText(combinedFlat, profile.subtitleMaxCharsPerLine);
			const wordsBefore = combinedFlat.split(" ").filter(Boolean).length;
			const wordsAfter = combinedWrapped.replace(/\n/g, " ").split(" ").filter(Boolean).length;
			if (wordsBefore === wordsAfter) {
				previous.text = combinedWrapped;
				previous.weight += beat.weight;
				continue;
			}
		}

		merged.push({ ...beat });
	}

	return merged;
}

function buildAssContent(
	scenes: AssembleScene[],
	profile: AssemblyProfile,
): string {
	let currentTime = 0;
	const events: string[] = [];

	for (const scene of scenes) {
		const sceneStart = currentTime;
		const sceneDuration = scene.duration;
		const sceneVisibleDuration = Math.max(
			SUBTITLE_MIN_TIMELINE_SECONDS,
			sceneDuration - SUBTITLE_SCENE_END_GAP_SECONDS,
		);
		const beats = splitNarrationIntoSubtitleBeats(
			scene.narration?.trim() || "",
			profile,
		);

		if (beats.length > 0) {
			const audioDrivenDuration =
				typeof scene.audioDurationSeconds === "number" &&
				Number.isFinite(scene.audioDurationSeconds) &&
				scene.audioDurationSeconds > 0
					? Math.min(
							sceneVisibleDuration,
							Math.max(
								SUBTITLE_MIN_TIMELINE_SECONDS,
								Math.min(scene.audioDurationSeconds, sceneDuration) +
									SUBTITLE_AUDIO_TAIL_SECONDS,
							),
						)
					: null;
			const subtitleTimelineDuration =
				audioDrivenDuration ?? sceneVisibleDuration;
			// When narration is embedded in the video (no separate TTS audio), the actor
			// always does a brief action before speaking. Offset the subtitle window so
			// beats start when the voice actually begins instead of at the first frame.
			const subtitleStartOffset = scene.audioUrl
				? 0
				: SUBTITLE_VIDEO_NARRATION_START_OFFSET_SECONDS;
			const subtitleTimelineEnd = sceneStart + subtitleTimelineDuration;
			const effectiveDuration = Math.max(
				SUBTITLE_MIN_TIMELINE_SECONDS,
				subtitleTimelineDuration - subtitleStartOffset,
			);
			const minBeatDuration = Math.min(0.9, effectiveDuration / beats.length);
			const baseAllocatedDuration = minBeatDuration * beats.length;
			const flexibleDuration = Math.max(
				effectiveDuration - baseAllocatedDuration,
				0,
			);
			const totalWeight = beats.reduce((sum, beat) => sum + beat.weight, 0);
			let beatStart = sceneStart + subtitleStartOffset;

			beats.forEach((beat, beatIndex) => {
				const extraDuration =
					totalWeight > 0 ? (flexibleDuration * beat.weight) / totalWeight : 0;
				const beatDuration = minBeatDuration + extraDuration;
				const beatEnd =
					beatIndex === beats.length - 1
						? subtitleTimelineEnd
						: Math.min(beatStart + beatDuration, subtitleTimelineEnd);
				const highlightedWordIndex = pickHighlightedWordIndex(beat.text);
				const assText = renderHighlightedAssText(
					beat.text,
					profile,
					highlightedWordIndex,
				);

				events.push(
					`Dialogue: 0,${formatAssTimestamp(beatStart)},${formatAssTimestamp(
						beatEnd,
					)},Default,,0,0,0,,${assText}`,
				);
				beatStart = beatEnd;
			});
		}

		currentTime += sceneDuration;
	}

	if (events.length === 0) return "";

	return [
		"[Script Info]",
		"ScriptType: v4.00+",
		"ScaledBorderAndShadow: yes",
		`PlayResX: ${OUTPUT_WIDTH}`,
		`PlayResY: ${OUTPUT_HEIGHT}`,
		"WrapStyle: 2",
		"",
		"[V4+ Styles]",
		"Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
		buildSubtitleStyle(profile),
		"",
		"[Events]",
		"Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
		...events,
	].join("\n");
}

function buildSubtitleStyle(profile: AssemblyProfile): string {
	return [
		"Style: Default",
		"Arial",
		String(profile.subtitleFontSize),
		normalizeAssColour(profile.subtitlePrimaryColour),
		normalizeAssColour(profile.subtitleHighlightColour),
		"&H00000000",
		normalizeAssColour(profile.subtitleBackColour),
		profile.subtitleBold ? "-1" : "0",
		"0",
		"0",
		"0",
		"100",
		"100",
		String(profile.subtitleSpacing),
		"0",
		String(profile.subtitleBorderStyle),
		String(profile.subtitleOutline),
		String(profile.subtitleShadow),
		"2",
		String(profile.subtitleMarginH),
		String(profile.subtitleMarginH),
		String(profile.subtitleMarginV),
		"1",
	].join(",");
}

async function downloadToTmp(url: string, dest: string): Promise<void> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
	await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

function normalizeClip(input: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(input)
			.outputOptions([
				"-c:v libx264",
				"-preset ultrafast",
				"-crf 28",
				`-vf scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT},fps=${OUTPUT_FPS}`,
				"-an",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("normalizeClip", err, stdout, stderr)),
			)
			.run();
	});
}

function stripAudioTrack(input: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(input)
			.outputOptions(["-map 0:v:0", "-c:v copy", "-an", "-movflags +faststart"])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("stripAudioTrack", err, stdout, stderr)),
			)
			.run();
	});
}

function mergeAudioToClip(
	videoInput: string,
	audioInput: string,
	output: string,
	sceneDuration: number,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(audioInput)
			.outputOptions([
				"-map 0:v:0",
				"-map 1:a:0",
				"-c:v copy",
				"-c:a aac",
				"-af",
				`atrim=0:${sceneDuration},apad=pad_dur=${sceneDuration}`,
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("mergeAudioToClip", err, stdout, stderr)),
			)
			.run();
	});
}

function finishSceneClip(params: {
	input: string;
	output: string;
	duration: number;
	hasAudio: boolean;
}): Promise<void> {
	const { input, output, duration, hasAudio } = params;
	const videoFilters = [
		`scale=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}:force_original_aspect_ratio=increase`,
		`crop=${OUTPUT_WIDTH}:${OUTPUT_HEIGHT}`,
		`fps=${OUTPUT_FPS}`,
		`tpad=stop_mode=clone:stop_duration=${duration}`,
		"format=yuv420p",
	];

	return new Promise((resolve, reject) => {
		const command = ffmpeg().input(input);

		if (!hasAudio) {
			command
				.input("anullsrc=channel_layout=stereo:sample_rate=48000")
				.inputFormat("lavfi");
		}

		command
			.outputOptions([
				"-map 0:v:0",
				hasAudio ? "-map 0:a:0" : "-map 1:a:0",
				"-c:v libx264",
				"-preset medium",
				"-crf 22",
				"-c:a aac",
				"-b:a 160k",
				"-ar 48000",
				"-ac 2",
				"-vf",
				videoFilters.join(","),
				...(hasAudio ? ["-af", `apad=pad_dur=${duration}`] : []),
				"-t",
				String(duration),
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("finishSceneClip", err, stdout, stderr)),
			)
			.run();
	});
}

function concatClips(listFile: string, output: string): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(listFile)
			.inputOptions(["-f concat", "-safe 0"])
			.outputOptions([
				"-c:v libx264",
				"-preset medium",
				"-crf 22",
				"-c:a aac",
				"-b:a 160k",
				"-ar 48000",
				"-ac 2",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("concatClips", err, stdout, stderr)),
			)
			.run();
	});
}

async function hasAudioStream(inputPath: string): Promise<boolean> {
	if (!ffmpegStatic) {
		throw new Error("FFmpeg binaire introuvable pour inspecter les streams");
	}

	const result = await execa(ffmpegStatic, ["-i", inputPath], {
		reject: false,
	});
	const output = `${result.stdout}\n${result.stderr}`;

	return /Stream #\d+:\d+(?:\[[^\]]+\])?(?:\([^)]+\))?: Audio:/i.test(output);
}

function attachBackgroundAudio(
	videoInput: string,
	ambienceInput: string,
	output: string,
	profile: AssemblyProfile,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(ambienceInput)
			.inputOptions(["-stream_loop -1"])
			.complexFilter([
				{
					filter: "volume",
					options: profile.ambienceVolumeWithoutNarration,
					inputs: "1:a",
					outputs: "bg_volume",
				},
				{
					filter: "lowpass",
					options: "f=7000",
					inputs: "bg_volume",
					outputs: "bg_filtered",
				},
				{
					filter: "loudnorm",
					options: "I=-19:LRA=10:TP=-2",
					inputs: "bg_filtered",
					outputs: "bg",
				},
			])
			.outputOptions([
				"-map 0:v:0",
				"-map [bg]",
				"-c:v copy",
				"-c:a aac",
				"-shortest",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("attachBackgroundAudio", err, stdout, stderr)),
			)
			.run();
	});
}

function mixBackgroundAudio(
	videoInput: string,
	ambienceInput: string,
	output: string,
	profile: AssemblyProfile,
): Promise<void> {
	return new Promise((resolve, reject) => {
		ffmpeg()
			.input(videoInput)
			.input(ambienceInput)
			.inputOptions(["-stream_loop -1"])
			.complexFilter([
				{
					filter: "highpass",
					options: "f=120",
					inputs: "0:a",
					outputs: "voice_highpass",
				},
				{
					filter: "lowpass",
					options: "f=9000",
					inputs: "voice_highpass",
					outputs: "voice_lowpass",
				},
				{
					filter: "acompressor",
					options: "threshold=-18dB:ratio=2.5:attack=12:release=120",
					inputs: "voice_lowpass",
					outputs: "voice",
				},
				{
					filter: "asplit",
					options: "2",
					inputs: "voice",
					outputs: ["voice_duck", "voice_mix"],
				},
				{
					filter: "volume",
					options: profile.ambienceVolumeWithNarration,
					inputs: "1:a",
					outputs: "bg_volume",
				},
				{
					filter: "lowpass",
					options: "f=6500",
					inputs: "bg_volume",
					outputs: "bg",
				},
				{
					filter: "sidechaincompress",
					options: "threshold=0.03:ratio=12:attack=20:release=250",
					inputs: ["bg", "voice_duck"],
					outputs: "ducked",
				},
				{
					filter: "amix",
					options:
						"inputs=2:duration=first:dropout_transition=2:weights='1 1':normalize=0",
					inputs: ["voice_mix", "ducked"],
					outputs: "mix_pre_norm",
				},
				{
					filter: "loudnorm",
					options: "I=-16:LRA=9:TP=-1.5",
					inputs: "mix_pre_norm",
					outputs: "mix",
				},
			])
			.outputOptions([
				"-map 0:v:0",
				"-map [mix]",
				"-c:v copy",
				"-c:a aac",
				"-shortest",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("mixBackgroundAudio", err, stdout, stderr)),
			)
			.run();
	});
}

function burnSubtitles(
	videoInput: string,
	subtitleFile: string,
	output: string,
): Promise<void> {
	return new Promise((resolve, reject) => {
		const subtitleFilter = `subtitles='${escapeFilterPath(subtitleFile)}'`;

		ffmpeg()
			.input(videoInput)
			.outputOptions([
				"-vf",
				subtitleFilter,
				"-c:v libx264",
				"-preset medium",
				"-crf 22",
				"-c:a copy",
				"-movflags +faststart",
			])
			.output(output)
			.on("end", () => resolve())
			.on("error", (err, stdout, stderr) =>
				reject(buildFfmpegError("burnSubtitles", err, stdout, stderr)),
			)
			.run();
	});
}

export interface AssembleScene {
	videoUrl: string;
	audioUrl: string | null;
	order: number;
	narration: string;
	duration: SceneDurationOption;
	audioDurationSeconds?: number | null;
}

interface AssembleOptions {
	ambienceUrl?: string | null;
	preserveSourceAudio?: boolean;
	subtitleEnabled?: boolean;
	visualStyle?: VideoVisualStyle;
	outputKey?: string;
}

export async function assembleAndStore(
	fastify: FastifyInstance,
	videoId: string,
	userId: string,
	scenes: AssembleScene[],
	options: AssembleOptions = {},
): Promise<string> {
	const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `framly-${videoId}-`));
	const fakeMode = isFakeMode(fastify.config.FAKE_DATA);
	const profile = getAssemblyProfile(options.visualStyle);

	try {
		const hasNarration = scenes.some((scene) => !!scene.audioUrl);
		const shouldPreserveSourceAudio =
			Boolean(options.preserveSourceAudio) && !hasNarration;
		const rawClipPaths = await Promise.all(
			scenes.map(async (scene, i) => {
				const dest = path.join(tmpDir, `raw_${i}.mp4`);
				fastify.log.info(`⬇️  Downloading clip ${i}...`);
				const start = Date.now();
				await downloadToTmp(scene.videoUrl, dest);
				fastify.log.info(`✅ Clip ${i} downloaded in ${Date.now() - start}ms`);
				return dest;
			}),
		);

		const normalizedClipPaths = fakeMode
			? await Promise.all(
					rawClipPaths.map(async (clipPath, i) => {
						const normalized = path.join(tmpDir, `norm_${i}.mp4`);
						fastify.log.info(`🔧 Normalizing clip ${i}...`);
						const start = Date.now();
						await normalizeClip(clipPath, normalized);
						fastify.log.info(
							`✅ Clip ${i} normalized in ${Date.now() - start}ms`,
						);
						return normalized;
					}),
				)
			: rawClipPaths;

		const baseClipPaths = shouldPreserveSourceAudio
			? normalizedClipPaths
			: await Promise.all(
					normalizedClipPaths.map(async (clipPath, i) => {
						const mutedPath = path.join(tmpDir, `muted_${i}.mp4`);
						fastify.log.info(`🔇 Removing source audio from clip ${i}...`);
						const start = Date.now();
						await stripAudioTrack(clipPath, mutedPath);
						fastify.log.info(
							`✅ Source audio removed from clip ${i} in ${Date.now() - start}ms`,
						);
						return mutedPath;
					}),
				);

		const mergedClipPaths = await Promise.all(
			scenes.map(async (scene, i) => {
				const videoPath = baseClipPaths[i] as string;

				if (!scene.audioUrl) return videoPath;

				const audioPath = path.join(tmpDir, `audio_${i}.mp3`);
				const mergedPath = path.join(tmpDir, `merged_${i}.mp4`);

				fastify.log.info(`⬇️  Downloading audio ${i}...`);
				await downloadToTmp(scene.audioUrl, audioPath);

				fastify.log.info(`🔀 Merging audio onto clip ${i}...`);
				const start = Date.now();
				await mergeAudioToClip(
					videoPath,
					audioPath,
					mergedPath,
					scene.duration,
				);
				fastify.log.info(`✅ Clip ${i} merged in ${Date.now() - start}ms`);

				return mergedPath;
			}),
		);

		const clipHasAudio = await Promise.all(
			mergedClipPaths.map(async (clipPath, index) => {
				if (scenes[index]?.audioUrl) return true;
				if (!shouldPreserveSourceAudio) return false;
				return hasAudioStream(clipPath);
			}),
		);

		const finishedClipPaths = await Promise.all(
			mergedClipPaths.map(async (clipPath, i) => {
				const finishedPath = path.join(tmpDir, `scene_${i}.mp4`);
				fastify.log.info(`✨ Finishing clip ${i}...`);
				const start = Date.now();
				await finishSceneClip({
					input: clipPath,
					output: finishedPath,
					duration: scenes[i]?.duration ?? 5,
					hasAudio: clipHasAudio[i] ?? false,
				});
				fastify.log.info(`✅ Clip ${i} finished in ${Date.now() - start}ms`);
				return finishedPath;
			}),
		);

		const listPath = path.join(tmpDir, "list.txt");
		await fs.writeFile(
			listPath,
			finishedClipPaths.map((clipPath) => `file '${clipPath}'`).join("\n"),
		);

		const concatenatedPath = path.join(tmpDir, "final_concat.mp4");
		fastify.log.info("🎬 Starting FFmpeg concat...");
		const concatStart = Date.now();
		await concatClips(listPath, concatenatedPath);
		fastify.log.info(`✅ FFmpeg concat done in ${Date.now() - concatStart}ms`);

		let workingOutputPath = concatenatedPath;

		if (options.ambienceUrl) {
			const ambiencePath = path.join(tmpDir, "ambience.mp3");
			const ambienceOutputPath = path.join(tmpDir, "final_with_ambience.mp4");

			fastify.log.info("⬇️  Downloading ambience track...");
			await downloadToTmp(options.ambienceUrl, ambiencePath);

			fastify.log.info("🎵 Mixing ambience onto final video...");
			const mixStart = Date.now();
			const finalVideoHasAudio = await hasAudioStream(workingOutputPath);
			if (finalVideoHasAudio) {
				fastify.log.info(
					shouldPreserveSourceAudio
						? "🎧 Mixing ambience behind preserved source audio..."
						: "🎧 Mixing ambience behind final audio...",
				);
				await mixBackgroundAudio(
					workingOutputPath,
					ambiencePath,
					ambienceOutputPath,
					profile,
				);
			} else {
				if (hasNarration && !finalVideoHasAudio) {
					fastify.log.warn(
						"Final concatenated video has no audio stream despite narration metadata; attaching ambience without ducking.",
					);
				}
				await attachBackgroundAudio(
					workingOutputPath,
					ambiencePath,
					ambienceOutputPath,
					profile,
				);
			}
			fastify.log.info(`✅ Ambience mixed in ${Date.now() - mixStart}ms`);
			workingOutputPath = ambienceOutputPath;
		}

		if (options.subtitleEnabled) {
			const subtitlePath = path.join(tmpDir, "captions.ass");
			const subtitledOutputPath = path.join(tmpDir, "final_subtitled.mp4");
			const subtitleContent = buildAssContent(scenes, profile);

			if (subtitleContent.trim().length > 0) {
				fastify.log.info("📝 Burning subtitles into final video...");
				await fs.writeFile(subtitlePath, subtitleContent);
				const subtitleStart = Date.now();
				await burnSubtitles(
					workingOutputPath,
					subtitlePath,
					subtitledOutputPath,
				);
				fastify.log.info(
					`✅ Subtitles burned in ${Date.now() - subtitleStart}ms`,
				);
				workingOutputPath = subtitledOutputPath;
			}
		}

		const storagePath = `${userId}/${videoId}/${options.outputKey ?? "final"}.mp4`;

		const { error: uploadError } = await fastify.supabase.storage
			.from("videos")
			.upload(storagePath, createReadStream(workingOutputPath), {
				contentType: "video/mp4",
				upsert: true,
				duplex: "half",
			});

		if (uploadError) throw uploadError;

		const { data: urlData } = fastify.supabase.storage
			.from("videos")
			.getPublicUrl(storagePath);

		// Keep a stable storage path for the canonical final render, but version the
		// public URL so the browser does not replay a cached MP4 after an upsert.
		return `${urlData.publicUrl}?v=${Date.now()}`;
	} finally {
		await fs.rm(tmpDir, { recursive: true, force: true });
	}
}
