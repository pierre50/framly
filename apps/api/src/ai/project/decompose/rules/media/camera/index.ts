import type { ProjectBriefAnalysis, ProjectBriefCameraMode } from "@framly/shared";
import type { MediaPromptMode, MediaRuleSection } from "../shared";
import {
	buildFixedInterviewCameraSection,
	buildFixedInterviewSceneHints,
} from "./fixedInterview";
import {
	buildMacroDetailCameraSection,
	buildMacroDetailSceneHints,
} from "./macroDetail";
import { buildPovCameraSection, buildPovSceneHints } from "./pov";
import {
	buildSurveillanceCameraSection,
	buildSurveillanceSceneHints,
} from "./surveillance";

export function resolveMediaCameraMode(
	briefAnalysis?: ProjectBriefAnalysis | null,
): ProjectBriefCameraMode | null {
	if (!briefAnalysis) return null;
	if (briefAnalysis.cameraMode === "fixed_interview") return "fixed_interview";
	if (briefAnalysis.cameraMode === "macro_detail") return "macro_detail";
	if (briefAnalysis.cameraMode === "surveillance") return "surveillance";
	if (
		briefAnalysis.cameraMode === "first_person_pov" ||
		briefAnalysis.format === "pov_discovery" ||
		briefAnalysis.visualStyle === "pov"
	) {
		return "first_person_pov";
	}
	if (
		briefAnalysis.format === "street_interview" ||
		briefAnalysis.visualStyle === "street_interview"
	) {
		return "fixed_interview";
	}
	return briefAnalysis.cameraMode ?? null;
}

export function buildCameraRuleSection(
	mode: MediaPromptMode,
	briefAnalysis?: ProjectBriefAnalysis | null,
): MediaRuleSection | null {
	switch (resolveMediaCameraMode(briefAnalysis)) {
		case "first_person_pov":
			return buildPovCameraSection(mode);
		case "fixed_interview":
			return buildFixedInterviewCameraSection(mode);
		case "macro_detail":
			return buildMacroDetailCameraSection(mode);
		case "surveillance":
			return buildSurveillanceCameraSection(mode);
		default:
			return null;
	}
}

export function buildCameraSceneHints(
	mode: MediaPromptMode,
	briefAnalysis?: ProjectBriefAnalysis | null,
): string[] {
	switch (resolveMediaCameraMode(briefAnalysis)) {
		case "first_person_pov":
			return buildPovSceneHints(mode);
		case "fixed_interview":
			return buildFixedInterviewSceneHints(mode);
		case "macro_detail":
			return buildMacroDetailSceneHints(mode);
		case "surveillance":
			return buildSurveillanceSceneHints(mode);
		default:
			return [];
	}
}
