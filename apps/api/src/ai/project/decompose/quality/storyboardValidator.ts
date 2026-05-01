import type { SceneDurationOption, TargetDurationOption } from "@framly/shared";

export interface StoryboardValidationIssue {
	scene?: number;
	rule: string;
	detail: string;
}

export interface StoryboardValidationResult {
	valid: boolean;
	issues: StoryboardValidationIssue[];
}

interface ValidatableScene {
	order: number;
	duration: SceneDurationOption;
	intent: string;
	storyPhase?: string;
	storyboardBrief?: string;
}

export function validateStoryboard(
	scenes: ValidatableScene[],
	targetDurationSeconds?: TargetDurationOption,
): StoryboardValidationResult {
	const issues: StoryboardValidationIssue[] = [];

	if (!scenes.length) {
		return { valid: false, issues: [{ rule: "empty", detail: "No scenes returned by storyboard LLM" }] };
	}

	// Scene 1 must be a hook
	const first = scenes[0];
	if (first && first.intent !== "hook") {
		issues.push({
			scene: 1,
			rule: "scene1_not_hook",
			detail: `Scene 1 has intent="${first.intent}" — must be "hook"`,
		});
	}

	// No two adjacent scenes with the same non-development intent
	for (let i = 0; i < scenes.length - 1; i++) {
		const a = scenes[i];
		const b = scenes[i + 1];
		if (
			a &&
			b &&
			a.intent === b.intent &&
			a.intent !== "development" &&
			a.intent !== "setup"
		) {
			issues.push({
				scene: b.order,
				rule: "consecutive_same_intent",
				detail: `Scene ${a.order} and ${b.order} both have intent="${a.intent}" — inject a turn between them`,
			});
		}
	}

	// Payoff block ≤ 30% of total duration
	if (targetDurationSeconds) {
		const payoffDuration = scenes
			.filter(
				(s) =>
					s.intent === "payoff" ||
					s.storyPhase === "payoff" ||
					s.storyPhase === "cta",
			)
			.reduce((sum, s) => sum + s.duration, 0);
		const ratio = payoffDuration / targetDurationSeconds;
		if (ratio > 0.3) {
			issues.push({
				rule: "payoff_cap_exceeded",
				detail: `Payoff block is ${payoffDuration}s / ${targetDurationSeconds}s (${Math.round(ratio * 100)}%) — exceeds the 30% cap`,
			});
		}
	}

	// Duration sum matches target
	if (targetDurationSeconds) {
		const total = scenes.reduce((sum, s) => sum + s.duration, 0);
		if (total !== targetDurationSeconds) {
			issues.push({
				rule: "duration_sum_mismatch",
				detail: `Scenes sum to ${total}s — expected ${targetDurationSeconds}s`,
			});
		}
	}

	// storyboardBrief must not be empty or trivially short
	for (const scene of scenes) {
		if (!scene.storyboardBrief || scene.storyboardBrief.trim().length < 20) {
			issues.push({
				scene: scene.order,
				rule: "sparse_storyboard_brief",
				detail: `Scene ${scene.order} storyboardBrief is missing or too short to drive a script`,
			});
		}
	}

	return { valid: issues.length === 0, issues };
}
