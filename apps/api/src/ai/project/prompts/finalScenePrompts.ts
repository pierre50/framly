import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type VideoScene,
	type VideoVisualStyle,
} from "@framly/shared";
import { sanitizePromptForModeration } from "../generateVideo";
import { isVlogBrief } from "../decompose/briefAnalysisGuidance";
import { resolveVideoPrompt } from "./scenePrompts";

function resolveStreetInterviewVoiceProfile(
	language: ProjectLanguage | null | undefined,
): string {
	if (language === "en") {
		return [
			"VOICE CONTINUITY: use the same interviewee voice across every clip.",
			"Native English speaker matching the source person/cast identity, natural and charismatic, clear conversational pace, emotionally composed.",
			"Keep short breath groups and soft pauses; do not make the delivery theatrical, robotic, rushed, or a different voice between scenes.",
		].join(" ");
	}

	return [
		"VOICE CONTINUITY: use the same interviewee voice across every clip.",
		"Native French speaker matching the source person/cast identity, natural and charismatic, clear conversational French rhythm, emotionally composed.",
		"Keep short breath groups and soft pauses; do not make the delivery theatrical, robotic, rushed, anglicized, or a different voice between scenes.",
	].join(" ");
}

export function resolveFinalVideoPrompt(params: {
	scene: VideoScene;
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	visualStyle?: VideoVisualStyle | null;
	sourcePrompt?: string | null;
	language?: ProjectLanguage | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
}): string {
	const basePrompt = resolveVideoPrompt(params.scene, {
		cast: params.cast,
		continuity: params.continuity,
		sceneCharacterIds: params.scene.characterIds,
		visualStyle: params.visualStyle ?? undefined,
		sourcePrompt: params.sourcePrompt ?? null,
	});

	const withStreetInterviewOverride =
		normalizeVideoVisualStyle(params.visualStyle) === "street_interview"
			? [
					basePrompt,
					"STREET INTERVIEW OVERRIDE: if any earlier clause conflicts with the following rules, ignore the earlier clause and follow this override.",
					"Locked handheld vertical smartphone interview from the same image, recorded as a calm daytime micro-trottoir, chest-up medium close-up, slight three-quarter angle.",
					"The interviewer holds the microphone from the lower edge or side of frame near the mouth; the interviewee never holds or grips the microphone.",
					"No nighttime reenactment, no thriller lighting, no walking, no stepping forward or away, no push-in, no dolly, no camera orbit, no view from behind, no cutaways.",
					"The person remains planted in place, shoulders and head mostly stable, looking at the interviewer just beside the camera like a real street interview.",
					"Animate only subtle phone-camera micro-shake, blinking, breathing, small facial emotion, tiny head movement, tiny microphone movement, and realistic mouth/lip movement.",
					params.language === "en"
						? "The interviewee speaks in native English with a natural English accent and matching mouth movement."
						: "The interviewee speaks in native French with a natural French accent and matching mouth movement.",
					resolveStreetInterviewVoiceProfile(params.language),
					params.scene.narration?.trim()
						? `The interviewee visibly speaks this exact spoken line on camera: "${params.scene.narration.trim()}".`
						: null,
					"Do not add captions, subtitles, burned-in text, typography, labels, or any on-screen text overlays.",
					"Keep the face readable and preserve the same portrait identity without cinematic lighting or beauty-filter polish.",
				]
					.filter(Boolean)
					.join(" ")
			: basePrompt;

	const withVlogOverride = isVlogBrief(params.briefAnalysis)
		? [
				withStreetInterviewOverride,
				"VLOG OVERRIDE: if any earlier clause conflicts with the following rules, ignore the earlier clause and follow this override.",
				"Keep the clip as vertical handheld phone-vlog footage from the same image, with casual creator-shot realism.",
				"The creator is the central on-camera subject when visible: they face the lens, speak to the audience, and react to nearby people, objects, or interruptions in real time.",
				"Allowed motion: arm-length selfie hold, mirror selfie hold, walking handheld follow, quick phone flip toward the object, hand entering frame to point, small reframing, natural autofocus breathing, subtle phone micro-shake.",
				"In selfie/handheld vlog footage, the phone is the camera lens and should not appear as a visible object in the creator's hand. Only show a physical phone in mirror shots, third-person shots, or scenes where another character physically interacts with the device.",
				"If the creator/person is visible, they look into the lens, talk naturally, react, point, smile, or move through the space like a real vlog.",
				params.language === "en"
					? "The creator speaks in native English with natural conversational mouth movement."
					: "The creator speaks in native French with natural conversational mouth movement.",
				"VOICE CONTINUITY: preserve the same creator voice across every vlog clip, matching the source person/cast identity and not defaulting to a specific gender.",
				params.scene.narration?.trim()
					? `The creator visibly speaks this exact spoken line on camera: "${params.scene.narration.trim()}".`
					: null,
				"Other characters may respond only in language, sound, gesture, or behavior plausible for their world and era; do not make non-modern characters speak modern French or English unless the brief explicitly supports it.",
				"Do not introduce objects, occupations, slang, social behavior, dialogue, or background events from another context; preserve only what follows from the brief, storyboard, location, era, and continuity bible.",
				"No cinematic dolly, orbit, crane, drone, perfume-ad push-in, staged actor blocking, glossy studio light, cutaway montage, app UI, likes/comments, captions, subtitles, watermarks, or text stickers.",
			]
				.filter(Boolean)
				.join(" ")
		: withStreetInterviewOverride;

	const hasModerationRisk =
		params.scene.promptQualityWarnings?.includes("moderation_risk");

	return hasModerationRisk
		? sanitizePromptForModeration(withVlogOverride)
		: withVlogOverride;
}
