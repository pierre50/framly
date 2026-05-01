import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import type { SceneBlueprint } from "../quality/sceneQuality";
import { tryParseJson } from "../utils/helpers";

export async function rewriteHighRiskScenePrompts(
	scenes: SceneBlueprint[],
	opts: {
		consistencyBible?: string | null;
		provider: TextGenerationProvider;
		traceGroupId: string;
		openaiApiKey?: string;
		falApiKey?: string;
		anthropicApiKey?: string;
		lowQuality?: boolean;
		onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
	},
): Promise<Map<number, { imagePrompt: string; videoPrompt: string }>> {
	const systemPrompt = `You are a visual safety editor. Rewrite imagePrompt and videoPrompt for scenes flagged with a contentWarning signal.

REMOVE — these are the only things to remove:
- People being thrown, hurled, or projected by physical force
- People in violent motion: falling mid-impact, stumbling from a blast, reaching frantically while being struck
- Direct physical injury on people: wounds, impact on flesh, bodies in distress
- Phrases: "Camera shakes", "chaos erupts", "shockwave tears through", "violent motion", "cries out amid debris"

PRESERVE — these are visually important and must NOT be touched:
- Objects and everyday items in motion: table overturning, bowls flying, papers and debris scattering
- Architecture in collapse or distress: walls cracking, ceiling falling, beams visible — seen from a wide or mid shot without human bodies in the impact zone
- Atmospheric effects: white light surging, dust rolling, shockwave as a wall of pressure, debris floating in silence
- Characters as distant silhouettes, frozen in shock, or overwhelmed by light and atmosphere — not by physical impact

REPLACE people in violent motion with:
- Characters frozen mid-gesture, paralyzed by sudden blinding light, or held still by the scale of the force
- Distant silhouettes against the atmospheric event
- Camera that observes the environmental destruction without centering on human bodies

PRESERVE: location, time of day, color grading, emotional weight, character positions, shot size, all character visual identity (species name, costume, gear, and silhouette descriptions — these must survive the rewrite verbatim).
${opts.consistencyBible ? `\nVISUAL CONSISTENCY BIBLE — Rewritten prompts must honour this shared palette and lighting:\n${opts.consistencyBible}\n` : ""}
Return valid JSON only: { "scenes": [{ "order": number, "imagePrompt": string, "videoPrompt": string }] }`;

	const userPrompt = scenes
		.map((s) => {
			const risk = s.sceneSignals?.contentWarning ?? s.sceneSignals?.powerShift;
			return `Scene ${s.order} | risk: "${risk}" | characterIds: ${JSON.stringify(s.characterIds)}
imagePrompt: ${s.imagePrompt}
videoPrompt: ${s.videoPrompt}`;
		})
		.join("\n\n");

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "safety_rewrite",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.3,
		lowQuality: false,
		onLog: opts.onLog,
	});

	const parsed = tryParseJson<{
		scenes?: Array<{
			order?: number;
			imagePrompt?: string;
			videoPrompt?: string;
		}>;
	}>(raw);

	const result = new Map<
		number,
		{ imagePrompt: string; videoPrompt: string }
	>();
	for (const s of parsed?.scenes ?? []) {
		if (typeof s?.order === "number" && s.imagePrompt && s.videoPrompt) {
			result.set(s.order, {
				imagePrompt: s.imagePrompt,
				videoPrompt: s.videoPrompt,
			});
		}
	}
	return result;
}
