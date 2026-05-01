import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
} from "@framly/shared";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import type { SceneBlueprint } from "../quality/sceneQuality";
import { tryParseJson } from "../utils/helpers";

export async function generateVisualConsistencyBible(
	blueprints: SceneBlueprint[],
	opts: {
		casting: ProjectCharacterProfile[];
		continuity: ProjectContinuityBible | null;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<string | null> {
	const castLines = opts.casting.length
		? opts.casting
				.map((c) => {
					const traits = [...c.physicalTraits, ...c.wardrobe]
						.filter(Boolean)
						.join(", ");
					return `${c.label}: ${traits}`;
				})
				.join("; ")
		: null;
	const sceneContext = blueprints
		.map(
			(s) =>
				`S${s.order}: ${s.locationAnchor ?? s.sceneKeyword} | ${s.ambience}`,
		)
		.join("\n");

	const raw = await generateJsonText({
		systemPrompt: `You are a cinematographer writing a shared visual bible for a short-form video.

Write 80-120 words in continuous prose (no bullet points, no headers) establishing the visual language ALL scenes must share:
- Color palette and grading (specific: "warm amber grain", not "warm tones")
- Lighting quality and consistency (golden hour? overcast? harsh industrial?)
- Material culture and period texture (surfaces, fabrics, objects present in this world)
- Environmental through-line (one visual element connecting all scenes)
${castLines ? `- Character appearance anchors: ${castLines}` : ""}

Do NOT describe plot or story beats — only what the camera sees. Be specific and concrete.

Return valid JSON only: { "bible": "..." }`,
		userPrompt: `Scenes:\n${sceneContext}${opts.continuity?.era ? `\nEra: ${opts.continuity.era}` : ""}${opts.continuity?.locationContext ? `\nLocation: ${opts.continuity.locationContext}` : ""}`,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "visual_bible",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.4,
		lowQuality: opts.lowQuality ?? false,
		onLog: opts.onLog,
	});

	const parsed = tryParseJson<{ bible?: string }>(raw);
	return parsed?.bible?.trim() || null;
}
