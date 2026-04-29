import { isVlogBrief } from "../../briefProductionRules";
import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildVlogRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			'Start every imagePrompt with "Vertical 9:16 vlog POV," then describe the visible subject and environment from that phone-vlog viewpoint.',
			"First frame must feel like a real vertical phone-vlog frame: arm-length selfie lens, handheld follow, quick reframe, or camera flipped toward the object being shown.",
			"If a creator/person is visible, make them the central readable subject facing or near-facing the phone lens, not a detached actor in a scenic tableau.",
			"Include the local thing they are reacting to when possible: nearby person interrupting, object being pointed at, ignored interaction, awkward social distance, or visible threat/anomaly.",
			"In selfie/handheld vlog, the phone is the camera viewpoint and should not appear in the frame. Do not show a smartphone in the creator's hand unless this specific scene is a mirror shot, a third-person shot, or another character physically touches/reacts to the device.",
			'If casting or source text says the creator "holds a smartphone", interpret that as filming grammar, not a visible prop requirement.',
		];
	}

	return [
		'First clause must establish handheld phone-vlog camera mode from the image state: "arm-length selfie hold", "handheld phone follow", "mirror selfie hold", "quick phone flip toward...", or "walking handheld hold".',
		"If the scene shows the creator, they look into the lens, speak to the audience, smile, react, point, or move through the space naturally.",
		"At least one clause after the camera clause must be a real-time interaction or reaction, not just walking or showing scenery.",
		"When Narration is present and the creator is visible, include one clause where the creator turns/looks toward the phone and says the exact quoted Narration while the action continues.",
		"The creator must not lose the phone camera unless the beat explicitly calls for a mirror shot, third-person witness shot, or a deliberate phone flip toward the thing being shown. Keep the creator-lens relationship legible throughout the clip.",
		"Do not let the camera drift into detached coverage of feet, empty scenery, anonymous hands, or outside-observer B-roll when the creator is supposed to be carrying the scene. If the phone flips away from the face, the new subject must still read as what the creator is actively showing in real time.",
		"If the creator starts in selfie mode, preserve selfie logic until a visible motivated reframe happens. If the clip starts on an outward-facing phone view, keep it attached to the creator's live handling and nearby reaction, not a cinematic roaming camera.",
		"In selfie/handheld vlog, the phone is the lens and is not visible. Do not write the creator holding, raising, lowering, pointing, gripping, or protecting a visible smartphone unless the scene is explicitly mirror/third-person or another character physically interacts with the device.",
		'If casting or source text says the creator "holds a smartphone", interpret that as filming grammar, not a visible prop requirement.',
		"If another person answers, add their reply as a short visible response only when it fits the scene; for historical, prehistoric, fantasy, or non-modern contexts, prefer period-plausible speech, confused sounds, gestures, refusal, pointing, or body language over modern French/English.",
		"Do not introduce objects, occupations, slang, social behavior, or dialogue from another context. Add only what is directly implied by the original brief, locked storyboard beat, location, era, social situation, or continuity bible.",
		'GOOD (French project language, local response): "arm-length selfie hold in the muddy street, CHARACTER[creator] turns to the phone and says in French: \\"Ok, je suis vraiment à Paris en 1163…\\", a nearby vendor recoils and answers in rough period speech while pushing the coin back, the creator steps away as the crowd closes in"',
	];
}

export function buildVlogFormatSection(
	mode: MediaPromptMode,
	briefAnalysis?: { format?: string | null; cameraMode?: string | null } | null,
): MediaRuleSection | null {
	if (!isVlogBrief(briefAnalysis)) return null;
	return {
		title: "FORMAT: VLOG",
		rules: buildVlogRules(mode),
	};
}

