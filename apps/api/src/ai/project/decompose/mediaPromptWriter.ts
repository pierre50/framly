import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../textGeneration";
import { normalizeMediaPrompt, tryParseJson } from "./helpers";
import type { SceneBlueprint } from "./quality";
import { VISUAL_STYLE_IMAGE_GRAMMAR } from "./styleGrammar";

// ─── Context builders ─────────────────────────────────────────────────────────

function buildCastDescription(cast: ProjectCharacterProfile[]): string {
	if (!cast.length) return "No named characters.";
	return cast
		.map((c) => {
			const age = c.ageApprox ? ` (${c.ageApprox})` : "";
			const traits = [...c.physicalTraits, ...c.wardrobe]
				.filter(Boolean)
				.join(", ");
			return `- ${c.label}${age}: ${traits}`;
		})
		.join("\n");
}

function buildContinuityDescription(
	continuity: ProjectContinuityBible | null,
): string {
	if (!continuity) return "";
	const lines: string[] = [];
	if (continuity.era) lines.push(`Era: ${continuity.era}`);
	if (continuity.locationContext)
		lines.push(`Location: ${continuity.locationContext}`);
	if (continuity.timeOfDay) lines.push(`Time of day: ${continuity.timeOfDay}`);
	if (continuity.weather) lines.push(`Weather: ${continuity.weather}`);
	if (continuity.visualMotifs?.length)
		lines.push(`Visual motifs: ${continuity.visualMotifs.join(", ")}`);
	if (continuity.materialCulture?.length)
		lines.push(`Material culture: ${continuity.materialCulture.join(", ")}`);
	return lines.join("\n");
}

function buildSceneInput(
	scene: SceneBlueprint,
	prev: SceneBlueprint | undefined,
	next: SceneBlueprint | undefined,
): string {
	const lines: string[] = [
		`Scene ${scene.order} (${scene.duration}s, transition: ${scene.transitionType ?? "observe"}):`,
	];
	if (scene.narration) lines.push(`Narration: "${scene.narration}"`);
	if (scene.visualSubject) lines.push(`Subject: ${scene.visualSubject}`);
	if (scene.discoveryPoint) lines.push(`Discovery: ${scene.discoveryPoint}`);
	if (scene.motionBeat) lines.push(`Motion beat: ${scene.motionBeat}`);
	if (scene.locationAnchor) lines.push(`Location: ${scene.locationAnchor}`);
	if (scene.startingFrame) lines.push(`Starting frame: ${scene.startingFrame}`);
	if (scene.turningPoint) lines.push(`Turning point: ${scene.turningPoint}`);
	if (scene.endingFrame) lines.push(`Ending frame: ${scene.endingFrame}`);
	const signals = scene.sceneSignals
		? Object.entries(scene.sceneSignals)
				.filter(([, v]) => v)
				.map(([k, v]) => `${k}=${v}`)
				.join(", ")
		: "";
	if (signals) lines.push(`Signals: ${signals}`);
	if (scene.shotIntent) lines.push(`Shot intent: ${scene.shotIntent}`);
	if (scene.cameraFeel) lines.push(`Camera feel: ${scene.cameraFeel}`);
	if (scene.dramaticFocus) lines.push(`Dramatic focus: ${scene.dramaticFocus}`);
	if (prev) {
		const handoff: string[] = [];
		if (prev.endingFrame) handoff.push(`ending frame: ${prev.endingFrame}`);
		if (prev.locationAnchor) handoff.push(`location: ${prev.locationAnchor}`);
		if (handoff.length) lines.push(`Visual handoff from scene ${prev.order} — ${handoff.join(", ")}`);
	}
	if (next?.locationAnchor) {
		lines.push(`Leads into scene ${next.order} — location: ${next.locationAnchor}`);
	}
	lines.push(
		scene.characterIds.length
			? `Characters visible: ${scene.characterIds.join(", ")}`
			: "Characters visible: none (atmospheric shot)",
	);
	return lines.join("\n");
}

// ─── Public export ────────────────────────────────────────────────────────────

export interface MediaPromptResult {
	order: number;
	imagePrompt: string;
	videoPrompt: string;
	characterIds?: string[];
	imagePromptReady: true;
}

export interface SceneMediaPromptsOptions {
	sceneBlueprints: SceneBlueprint[];
	visualStyle: VideoVisualStyle;
	template: VideoTemplate;
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	lowQuality?: boolean;
	traceGroupId: string;
	onLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

export async function generateSceneMediaPrompts(
	opts: SceneMediaPromptsOptions,
): Promise<Map<number, MediaPromptResult> | null> {
	const normalizedStyle = normalizeVideoVisualStyle(opts.visualStyle);
	const styleGrammar =
		VISUAL_STYLE_IMAGE_GRAMMAR[
			normalizedStyle as keyof typeof VISUAL_STYLE_IMAGE_GRAMMAR
		] ??
		VISUAL_STYLE_IMAGE_GRAMMAR.none ??
		"Photorealistic cinematic film still. Dramatic natural lighting.";

	const castDescription = buildCastDescription(opts.cast);
	const continuityDescription = buildContinuityDescription(opts.continuity);

	const systemPrompt = `You are a cinematic image and video prompt writer for an AI short-form video generator.

VISUAL REGISTER — Every imagePrompt must open with this grammar and maintain it throughout:
${styleGrammar}

CAST — Character appearances are fixed. Reference characters by name only; do not redescribe their look.
${castDescription}
${continuityDescription ? `\nCONTINUITY\n${continuityDescription}\n` : ""}
imagePrompt rules:
- Max 100 words per scene
- Structure: [visual register], [main subject + action], [environment + light], [atmosphere]
- Use "Starting frame" as the opening composition anchor — the image should show this moment
- Use "Ending frame" as the emotional register and visual state the imagePrompt locks onto
- Capture one frozen cinematic frame — no motion, no time passing described
- Character appearance is defined in CAST above — name them, do not redescribe
- CATASTROPHE / DESTRUCTION scenes: show atmospheric environment, scale of devastation, or distant silhouettes — never bodies mid-impact or close physical injury
- Do not add clothing or props not already defined in CAST or the scene context

videoPrompt rules:
- 5s scenes: max 6 comma-separated clauses. 7s: max 8 clauses. 10s: max 10 clauses.
- Animate only what is visible in imagePrompt — no new objects, characters, or locations
- Use "Turning point" to define the motion or atmospheric shift that happens inside the clip
- Move from the imagePrompt state toward the "Ending frame" across the clip's duration
- One camera move + one visible action or atmospheric beat only
- No meta-directing phrases ("carry the viewer", "land the hook", "readable development beat", "next readable beat")
- CATASTROPHE / DESTRUCTION scenes: camera moves and atmosphere only — never describe bodies in motion or physical harm

SCENE CONTINUITY:
- "Visual handoff from scene N" gives the visual state the imagePrompt must connect to
- The locationAnchor must stay consistent across adjacent scenes unless a new location is explicitly signaled
- The ending frame of one scene should rhyme with or lead into the starting frame of the next

CHARACTER PRESENCE:
- Set characterIds: [] for atmospheric shots, wide exteriors, or environmental close-ups
- Only include a character ID if that character is visibly present in the imagePrompt frame

Return valid JSON only:
{ "scenes": [{ "order": number, "imagePrompt": string, "videoPrompt": string, "characterIds": string[] }] }`;

	const userPrompt = opts.sceneBlueprints
		.map((scene, i) =>
			buildSceneInput(
				scene,
				opts.sceneBlueprints[i - 1],
				opts.sceneBlueprints[i + 1],
			),
		)
		.join("\n\n");

	const raw = await generateJsonText({
		systemPrompt,
		userPrompt,
		provider: opts.provider,
		traceGroupId: opts.traceGroupId,
		requestKind: "media_prompts",
		openaiApiKey: opts.openaiApiKey,
		falApiKey: opts.falApiKey,
		anthropicApiKey: opts.anthropicApiKey,
		temperature: 0.5,
		lowQuality: opts.lowQuality ?? false,
		onLog: opts.onLog,
	});

	const parsed = tryParseJson<{
		scenes?: Array<{
			order?: number;
			imagePrompt?: string;
			videoPrompt?: string;
			characterIds?: string[];
		}>;
	}>(raw);
	if (!parsed?.scenes?.length) return null;

	const result = new Map<number, MediaPromptResult>();
	for (const s of parsed.scenes) {
		if (typeof s?.order !== "number" || !s.imagePrompt || !s.videoPrompt)
			continue;
		result.set(s.order, {
			order: s.order,
			imagePrompt: normalizeMediaPrompt(s.imagePrompt) ?? s.imagePrompt,
			videoPrompt: normalizeMediaPrompt(s.videoPrompt) ?? s.videoPrompt,
			characterIds: Array.isArray(s.characterIds) ? s.characterIds : undefined,
			imagePromptReady: true,
		});
	}
	return result.size > 0 ? result : null;
}
