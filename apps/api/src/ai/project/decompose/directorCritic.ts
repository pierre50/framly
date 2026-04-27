import type {
	DecomposedScene,
	ProjectLanguage,
	VideoVisualStyle,
} from "@framly/shared";
import { normalizeVideoVisualStyle } from "@framly/shared";
import {
	describeViralWarning,
	getViralSceneQualityWarnings,
} from "./viralGrammar";

export interface DirectorCritiqueFinding {
	sceneOrder: number;
	code: string;
	message: string;
}

export interface DirectorCritiqueResult {
	score: number;
	findings: DirectorCritiqueFinding[];
	summary: string;
}

export function critiqueDecomposedScenes(params: {
	scenes: DecomposedScene[];
	visualStyle: VideoVisualStyle;
	language: ProjectLanguage;
}): DirectorCritiqueResult {
	const normalizedVisualStyle = normalizeVideoVisualStyle(params.visualStyle);
	const findings: DirectorCritiqueFinding[] = [];

	params.scenes.forEach((scene, index) => {
		const warnings = getViralSceneQualityWarnings({
			scene,
			index,
			sceneCount: params.scenes.length,
			visualStyle: normalizedVisualStyle,
			language: params.language,
		});
		for (const warning of warnings) {
			findings.push({
				sceneOrder: scene.order,
				code: warning,
				message: describeViralWarning(warning),
			});
		}
	});

	const weights: Record<string, number> = {
		viral_hook_weak: 16,
		viral_payoff_weak: 16,
		visible_text_language_mismatch: 18,
		video_motion_too_thin_for_duration: 14,
		absurd_attempt_missing_deadpan_result: 12,
		character_identity_overloaded: 10,
		viral_middle_no_new_turn: 9,
	};
	const penalty = findings.reduce(
		(total, finding) => total + (weights[finding.code] ?? 8),
		0,
	);
	const score = Math.max(0, 100 - penalty);

	return {
		score,
		findings,
		summary:
			findings.length === 0
				? "Video arc passes the director critique."
				: `${findings.length} director critique issue(s) detected before media generation.`,
	};
}

export function applyDirectorCritiqueToScenes(params: {
	scenes: DecomposedScene[];
	critique: DirectorCritiqueResult;
}): DecomposedScene[] {
	if (!params.critique.findings.length) return params.scenes;
	const findingsByOrder = new Map<number, DirectorCritiqueFinding[]>();
	for (const finding of params.critique.findings) {
		const existing = findingsByOrder.get(finding.sceneOrder) ?? [];
		existing.push(finding);
		findingsByOrder.set(finding.sceneOrder, existing);
	}

	return params.scenes.map((scene) => {
		const findings = findingsByOrder.get(scene.order);
		if (!findings?.length) return scene;
		const warningCodes = findings.map((finding) => finding.code);
		return {
			...scene,
			sceneSignals: {
				...(scene.sceneSignals ?? {}),
				directorCritiqueScore: String(params.critique.score),
				directorCritique: findings
					.map((finding) => finding.message)
					.join("; "),
			},
			promptQualityWarnings: Array.from(
				new Set([...(scene.promptQualityWarnings ?? []), ...warningCodes]),
			),
		};
	});
}
