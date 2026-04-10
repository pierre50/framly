import type { VideoSubcategory, VideoVisualStyle } from "@framly/shared";

type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export interface ExpectedSceneSignalField {
	key: string;
	instruction: string;
}

const BASE_SCENE_SIGNAL_FIELDS: ExpectedSceneSignalField[] = [];

const VISUAL_STYLE_SIGNAL_FIELDS: Partial<
	Record<CanonicalVisualStyle, ExpectedSceneSignalField[]>
> = {
	historical: [
		{ key: "periodCue", instruction: "2 to 8 words, one era-specific clue: institution, clothing, architecture, or military detail" },
		{ key: "powerShift", instruction: "2 to 10 words, the concrete shift in control, authority, or consequence visible in this scene" },
	],
	science: [
		{ key: "mechanismFocus", instruction: "2 to 10 words, the mechanism, reaction, or causal process at the center of the scene" },
		{ key: "reactionCue", instruction: "2 to 8 words, the visible symptom, output, or reaction proving the mechanism" },
	],
	documentary: [
		{ key: "proofDetail", instruction: "2 to 8 words, the strongest documentary proof, clue, or evidence detail" },
		{ key: "processStep", instruction: "2 to 8 words, the concrete step, task, or labor stage visible in the scene" },
	],
	construction: [
		{ key: "heroObject", instruction: "2 to 8 words, the tool, machine, fixture, or build element carrying the shot" },
		{ key: "materialSet", instruction: "3 to 10 words, compact list of the main materials or surfaces visible in the scene" },
		{ key: "stageContrast", instruction: "3 to 10 words, what has changed compared with before or with the next stage" },
	],
	before_after: [
		{ key: "visualContrast", instruction: "3 to 10 words, the strongest before-versus-after contrast that should land visually" },
	],
	restoration: [
		{ key: "heroObject", instruction: "2 to 8 words, the object or damaged area being restored" },
		{ key: "materialSet", instruction: "3 to 10 words, compact list of the damaged and repaired materials or textures" },
	],
	makeover: [
		{ key: "visualContrast", instruction: "3 to 10 words, the strongest old-versus-upgraded contrast" },
		{ key: "heroObject", instruction: "2 to 8 words, the upgraded focal area, subject, or object" },
	],
	what_if: [
		{ key: "worldRule", instruction: "4 to 12 words, the altered rule of reality governing this scene" },
		{ key: "visualContrast", instruction: "3 to 10 words, the strongest normal-versus-altered-world contrast" },
		{ key: "revealTiming", instruction: "one of: instant, early, mid, late" },
	],
	mashup: [
		{ key: "worldRule", instruction: "4 to 12 words, the collision rule linking the two worlds in this scene" },
		{ key: "visualContrast", instruction: "3 to 10 words, the strongest readable mismatch or crossover contrast" },
		{ key: "revealTiming", instruction: "one of: instant, early, mid, late" },
	],
	absurd: [
		{ key: "visualContrast", instruction: "3 to 10 words, the contradiction that makes the absurd beat readable immediately" },
		{ key: "revealTiming", instruction: "one of: instant, early, mid, late" },
	],
	body: [
		{ key: "bodySignal", instruction: "2 to 8 words, the strongest physical symptom or stress signal visible in the body" },
	],
	mental: [
		{ key: "bodySignal", instruction: "2 to 8 words, the strongest visible behavior, pose, or emotional drift cue" },
		{ key: "sensoryCue", instruction: "2 to 8 words, the perception or atmosphere clue making the inner state visible" },
	],
	pov: [
		{ key: "sensoryCue", instruction: "2 to 8 words, the strongest tactile, visual, or sound-adjacent cue felt in the moment" },
		{ key: "spatialProgression", instruction: "3 to 10 words, how the viewer moves deeper, closer, or further through the space" },
	],
	dreamcore: [
		{ key: "worldRule", instruction: "4 to 12 words, the dream logic or emotional rule shaping this scene" },
		{ key: "sensoryCue", instruction: "2 to 8 words, the strongest soft memory or mood cue" },
	],
	liminal: [
		{ key: "spatialProgression", instruction: "3 to 10 words, how the viewer advances or is held inside the transitional space" },
		{ key: "sensoryCue", instruction: "2 to 8 words, the strongest eerie normality cue: light, hum, stillness, signage, water, etc." },
	],
	weirdcore: [
		{ key: "worldRule", instruction: "4 to 12 words, the broken rule or wrong logic governing the scene" },
		{ key: "visualContrast", instruction: "3 to 10 words, the strangest but most readable contradiction" },
	],
	analog_horror: [
		{ key: "proofDetail", instruction: "2 to 8 words, the strongest evidence clue or anomaly in the recorded frame" },
		{ key: "revealTiming", instruction: "one of: instant, early, mid, late" },
	],
	archive_vhs: [
		{ key: "proofDetail", instruction: "2 to 8 words, the strongest documentary or archival clue in the frame" },
	],
	ps2: [
		{ key: "worldRule", instruction: "4 to 12 words, the level logic or game-space rule governing the scene" },
		{ key: "cameraDistance", instruction: "one of: close, medium, wide" },
	],
	disposable_film: [
		{ key: "cameraDistance", instruction: "one of: close, medium, wide" },
		{ key: "bodySignal", instruction: "2 to 8 words, the human gesture or spontaneous reaction that makes the memory feel real" },
	],
	editorial: [
		{ key: "cameraDistance", instruction: "one of: macro, close, medium, wide" },
		{ key: "surfacePriority", instruction: "2 to 8 words, the texture, silhouette, packaging, or material that should dominate the frame" },
	],
};

const SUBCATEGORY_SIGNAL_FIELDS: Partial<
	Record<VideoSubcategory, ExpectedSceneSignalField[]>
> = {
	science_hidden_process: [
		{ key: "hiddenLayer", instruction: "2 to 8 words, the hidden inner layer, cross-section, or concealed process being revealed" },
	],
	science_scale_comparison: [
		{ key: "scaleAnchor", instruction: "2 to 8 words, the concrete object or entity used as the size comparison anchor" },
	],
	documentary_hidden_labor: [
		{ key: "humanEffortCue", instruction: "2 to 8 words, the fatigue, repetition, logistics, or backstage labor clue visible in the scene" },
	],
	build_pool_project: [
		{ key: "stageContrast", instruction: "3 to 10 words, the exact pool-build stage difference this scene should highlight" },
	],
	restoration_object_detail: [
		{ key: "cameraDistance", instruction: "one of: macro, close, medium" },
	],
	what_if_historical_divergence: [
		{ key: "institutionAnchor", instruction: "2 to 8 words, the institution, city, ruler, or system visibly altered by the divergence" },
	],
	mashup_character_swap: [
		{ key: "roleMismatch", instruction: "3 to 10 words, the wrong role/world mismatch making the scene instantly legible" },
	],
	pov_urbex_exploration: [
		{ key: "tensionCue", instruction: "2 to 8 words, the clue, sound-adjacent signal, or sign of danger tightening the scene" },
	],
	analog_horror_emergency_broadcast: [
		{ key: "broadcastCue", instruction: "2 to 8 words, the official warning, map, label, or signal detail anchoring the broadcast frame" },
	],
	editorial_product_glamour: [
		{ key: "luxuryCue", instruction: "2 to 8 words, the premium packaging, gloss, metal, liquid, or typography cue carrying desirability" },
	],
};

function dedupeFields(fields: ExpectedSceneSignalField[]): ExpectedSceneSignalField[] {
	const seen = new Set<string>();
	return fields.filter((field) => {
		if (seen.has(field.key)) return false;
		seen.add(field.key);
		return true;
	});
}

export function getExpectedSceneSignalFields(
	visualStyle: CanonicalVisualStyle,
	subCategory?: VideoSubcategory | null,
): ExpectedSceneSignalField[] {
	return dedupeFields([
		...BASE_SCENE_SIGNAL_FIELDS,
		...(VISUAL_STYLE_SIGNAL_FIELDS[visualStyle] ?? []),
		...(subCategory ? SUBCATEGORY_SIGNAL_FIELDS[subCategory] ?? [] : []),
	]);
}

export function buildExpectedSceneSignalFieldsInstruction(
	visualStyle: CanonicalVisualStyle,
	subCategory?: VideoSubcategory | null,
): string {
	const fields = getExpectedSceneSignalFields(visualStyle, subCategory);
	if (!fields.length) {
		return "- sceneSignals: optional object; omit it if there is no meaningful family-specific signal to add";
	}

	return [
		"- sceneSignals: object containing only the following optional keys when they are truly useful for this style/family",
		...fields.map((field) => `- ${field.key}: ${field.instruction}`),
		"- Omit keys that are not helpful for this exact scene. Do not invent filler values.",
	].join("\n");
}
