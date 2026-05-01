import type { ProjectLanguage } from "@framly/shared";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import type { SceneBlueprint } from "../quality/sceneQuality";
import { tryParseJson } from "../utils/helpers";

export async function rewriteVlogNarrationsAsSpeech(
	scenes: SceneBlueprint[],
	opts: {
		sourcePrompt: string;
		language: ProjectLanguage;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<Map<number, string>> {
	const languageLabel = opts.language === "en" ? "English" : "French";
	const systemPrompt = `You are a dialogue rewrite editor for creator vlog scenes.

Rewrite ONLY the narration field so it becomes the exact spoken line the visible creator says into the phone lens during that clip.

Rules:
- The creator speaks in ${languageLabel}, matching the project language.
- Keep the same scene event, location, chronology, and emotional beat.
- Do not write documentary captions, location cards, or third-person descriptions.
- Do not describe the creator from outside. The line must sound like the creator speaking live.
- Do not make the phone a visible prop. In a selfie vlog, the viewer is the phone lens.
- If the creator asks or reacts to another person, include only the creator's line here. Other characters' replies belong in videoPrompt, not narration.
- Other characters belong to their own world/era; do not make them speak modern ${languageLabel} unless the brief makes that plausible.
- Do not import props, slang, social behavior, or ideas from another context.
- Preserve named places, dates, and concrete reveals when useful, but make them conversational.
- Keep each line short enough to speak naturally in the scene duration.

Return strict JSON only:
{ "scenes": [{ "order": number, "narration": string }] }`;

	const userPrompt = `SOURCE BRIEF:
${opts.sourcePrompt}

SCENES:
${scenes
	.map(
		(scene) => `- Scene ${scene.order} (${scene.duration}s):
  currentNarration="${scene.narration}"
  storyboard="${scene.storyboardBrief ?? scene.goal}"
  subject="${scene.visualSubject ?? ""}"
  discovery="${scene.discoveryPoint ?? ""}"
  motion="${scene.motionBeat ?? ""}"
  location="${scene.locationAnchor ?? ""}"
  ending="${scene.endingFrame ?? ""}"`,
	)
	.join("\n")}`;

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "speech_rewrite",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.35,
		lowQuality: opts.lowQuality ?? false,
		onLog: opts.onLog,
	});
	const parsed = tryParseJson<{
		scenes?: Array<{ order?: number; narration?: string }>;
	}>(raw);
	const result = new Map<number, string>();
	for (const scene of parsed?.scenes ?? []) {
		if (typeof scene.order === "number" && scene.narration?.trim()) {
			result.set(scene.order, scene.narration.trim().replace(/\s+/g, " "));
		}
	}
	return result;
}
