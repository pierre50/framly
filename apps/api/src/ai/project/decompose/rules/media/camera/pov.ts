import type { MediaPromptMode, MediaRuleSection } from "../shared";

function buildPovCameraRules(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"The frame is exactly what the viewer's eyes see from inside the action. Show only the environment, hands, tools, beam, or surfaces that can really appear in front of the lens.",
			"Never describe the POV subject as a full visible body or from an exterior observer angle. No detached side view, no low hero shot, no over-the-shoulder cheat.",
			"Head-worn gear stays behind the lens. Translate helmet/mask/visor language into visible effects in the environment instead of showing the gear itself.",
		];
	}

	return [
		"Keep first-person camera logic physically coherent from clause to clause. The camera is the subject's eyes, not a floating external witness.",
		"Every movement must read as something the viewer experiences directly: reach, grip, duck, turn, descend, recoil, squeeze through, or scan with a tool from the viewer's position.",
		"Never drift into third-person coverage of the POV subject. No external camera rescue shots unless the beat explicitly changes out of POV.",
		"When hands or tools enter frame, they must do real physical work in the moment rather than posing decoratively at the frame edge.",
	];
}

export function buildPovCameraSection(
	mode: MediaPromptMode,
): MediaRuleSection {
	return {
		title: "CAMERA: POV / FIRST-PERSON",
		rules: buildPovCameraRules(mode),
	};
}

export function buildPovSceneHints(mode: MediaPromptMode): string[] {
	if (mode === "image") {
		return [
			"Image camera: strict first-person viewpoint from inside the action, with only hands, tools, beam, or surfaces that can plausibly appear in front of the lens",
		];
	}

	return [
		"Video camera: strict first-person movement from the viewer's body position, with each clause staying physically coherent to what the eyes could really experience",
	];
}
