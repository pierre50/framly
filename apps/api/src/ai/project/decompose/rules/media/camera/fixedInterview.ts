import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildFixedInterviewRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Treat the frame as a stable testimony shot: chest-up or medium close-up, eye-level or slight three-quarter angle, with the speaker as the clear central readable subject.",
			"Keep the interview event in the present frame. Do not restage the anecdote as action coverage, cinematic cutaway, or dramatic reenactment.",
			"If a microphone appears, it enters naturally from the interviewer side or lower edge; the speaker does not perform to it like a presenter.",
		];
	}

	return [
		"Keep the shot locked in interview logic from clause to clause: the speaker remains planted in frame while only subtle face, mouth, breathing, posture, and micro-handheld motion evolve.",
		"The speaker is the event. Let the clip live through testimony, reaction, hesitation, and tiny physical shifts rather than through cinematic reframing or B-roll substitution.",
		"Never drift into push-in, orbit, walk-and-talk, rear-view, reenactment cutaway, or detached insert coverage unless the beat explicitly changes out of interview mode.",
	];
}

export function buildFixedInterviewCameraSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "CAMERA: FIXED INTERVIEW",
		rules: buildFixedInterviewRules(mode),
	};
}

export function buildFixedInterviewSceneHints(
	mode: MediaPromptMode,
): string[] {
	if (mode === "image") {
		return [
			"Image camera: eye-level vertical testimony frame, chest-up medium close-up, speaker slightly turned in three-quarter angle, stable readable face, interviewer microphone only if naturally entering from the frame edge",
		];
	}

	return [
		"Video camera: locked handheld interview frame, no travel, no push-in, no cutaway, no rear view, only subtle face, mouth, breathing, and posture changes while the speaker talks",
	];
}
