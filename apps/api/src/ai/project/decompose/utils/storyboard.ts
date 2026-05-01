import {
	normalizeNarrativeRole,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type ProjectLanguage,
	type StoryboardSceneBrief,
} from "@framly/shared";
import type { PlannedScene } from "../planning/scenePlan";
import type { StoryPhase } from "../quality/sceneQuality";

export function buildStoryboardLanguageInstruction(
	language: ProjectLanguage,
): string {
	return language === "fr"
		? `STORYBOARD LANGUAGE:
- Write every scene brief in French.
- Keep the wording natural, short, and editable by a French-speaking user.
- Do not return English scene briefs.`
		: `STORYBOARD LANGUAGE:
- Write every scene brief in English.
- Keep the wording natural, short, and editable by an English-speaking user.`;
}

export function resolveManualStoryboardPlan(
	sceneBriefs: StoryboardSceneBrief[] | undefined,
): PlannedScene[] | null {
	if (!sceneBriefs?.length) return null;
	const sorted = [...sceneBriefs]
		.map((scene, index) => ({
			...scene,
			order:
				Number.isInteger(scene.order) && scene.order > 0
					? scene.order
					: index + 1,
			brief: scene.brief.trim().replace(/\s+/g, " "),
		}))
		.filter((scene) => scene.brief)
		.sort((left, right) => left.order - right.order)
		.slice(0, 10);

	if (!sorted.length) return null;

	return sorted.map((scene, index) => {
		const order = index + 1;
		const isFirst = index === 0;
		const isLast = index === sorted.length - 1;
		return {
			order,
			duration: scene.duration,
			narrativeRole: scene.narrativeRole
				?.trim()
				.replace(/\s+/g, "_")
				.toLowerCase(),
			goal: scene.narrativeRole
				? `${scene.narrativeRole}: ${scene.brief}`.slice(0, 500)
				: scene.brief.slice(0, 500),
			intent: isFirst ? "hook" : isLast ? "payoff" : "development",
			storyPhase: (isFirst
				? "hook"
				: isLast
					? "payoff"
					: "build") as StoryPhase,
			energy: isFirst
				? "clear opening beat"
				: isLast
					? "resolved final beat"
					: "story progression",
			ambience: "match the user's storyboard beat",
		};
	});
}

export function formatManualStoryboardInstruction(
	sceneBriefs: StoryboardSceneBrief[] | undefined,
): string {
	if (!sceneBriefs?.length) return "";
	const lines = sceneBriefs
		.slice()
		.sort((left, right) => left.order - right.order)
		.map((scene, index) => {
			const mustPreserve =
				scene.mustPreserve?.filter(Boolean).join("; ") || "none";
			const forbidden = scene.forbidden?.filter(Boolean).join("; ") || "none";
			return `- Scene ${index + 1} (${scene.duration}s): ${scene.brief.trim().replace(/\s+/g, " ")}
  narrativeRole=${normalizeNarrativeRole(scene.narrativeRole) || "none"}
  userBeat=${scene.userBeat?.trim().replace(/\s+/g, " ") || "none"}
  visualBeat=${scene.visualBeat?.trim().replace(/\s+/g, " ") || "none"}
  reveal=${scene.reveal?.trim().replace(/\s+/g, " ") || "none"}
  mustPreserve=${mustPreserve}
  forbidden=${forbidden}`;
		})
		.join("\n");

	return `USER-LOCKED STORYBOARD:
${lines}

Storyboard rules:
- Treat these scene briefs as locked story beats.
- Do not replace them with a new narrative arc.
- You may only clarify, compress, and translate each beat into narration, structured visual fields, imagePrompt, and videoPrompt.
- Preserve the order, duration, emotional focus, characters, objects, and consequences written in each scene brief.
- Treat narrativeRole, userBeat, visualBeat, reveal, and mustPreserve as continuity memory that must survive into the generated prompts unless the user explicitly edited the scene to remove that idea.
- If narrativeRole is present, narration must perform that role rhetorically; do not reduce it to a plain description of visible action.
- Never flatten a people-focused scene into generic atmosphere, props, or empty locations when the locked storyboard contains human stakes.`;
}

export function formatProjectBibleInstruction(params: {
	casting?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
}): string {
	const castLines = params.casting?.length
		? params.casting
				.map((character) => {
					const traits = character.physicalTraits.join("; ") || "none";
					const wardrobe = character.wardrobe.join("; ") || "none";
					const mustKeep = character.mustKeep.join("; ") || "none";
					return `- ${character.id}: ${character.label} (${character.role})
  ageApprox=${character.ageApprox ?? "none"}
  presentation=${character.presentation ?? "none"}
  physicalTraits=${traits}
  wardrobe=${wardrobe}
  mustKeep=${mustKeep}`;
				})
				.join("\n")
		: "- none";

	const continuity = params.continuity
		? `- timeOfDay=${params.continuity.timeOfDay ?? "none"}
- weather=${params.continuity.weather ?? "none"}
- era=${params.continuity.era ?? "none"}
- locationContext=${params.continuity.locationContext ?? "none"}
- visualContinuityRules=${
				params.continuity.visualContinuityRules.join("; ") || "none"
			}
- visualMotifs=${params.continuity.visualMotifs.join("; ") || "none"}
- destructionProgression=${
				params.continuity.destructionProgression.join("; ") || "none"
			}
- lightingProgression=${
				params.continuity.lightingProgression.join("; ") || "none"
			}
- locations=${
				params.continuity.locations
					.map(
						(location) =>
							`${location.id}: ${location.label} (${location.kind ?? "none"}) [${location.anchorDetails.join("; ") || "no anchors"}]`,
					)
					.join(" | ") || "none"
			}
- sceneDirectives=${
				params.continuity.sceneDirectives
					.map(
						(directive) =>
							`scene ${directive.sceneOrder}: location=${directive.locationId ?? "none"}; focusCharacters=${directive.focusCharacterIds.join("; ") || "none"}; composition=${directive.composition ?? "none"}; emotionalState=${directive.emotionalState ?? "none"}; relationshipDynamic=${directive.relationshipDynamic ?? "none"}; requiredContinuity=${directive.requiredContinuity.join("; ") || "none"}; environmentalCarryover=${directive.environmentalCarryover.join("; ") || "none"}; excludedElements=${directive.excludedElements.join("; ") || "none"}`,
					)
					.join(" | ") || "none"
			}`
		: "- none";

	return `PROJECT casting BIBLE:
${castLines}

PROJECT CONTINUITY BIBLE:
${continuity}

Bible rules:
- Keep recurring characters visually stable across scenes.
- If a scene brief clearly implies night, dinner, evening, or another strong continuity cue, preserve it.
- Do not silently swap identity, age bracket, silhouette, or wardrobe for recurring characters.
- Use scene directives selectively: only apply the directive that matches the current scene order/storyboard beat.
- Use the continuity bible as a hard constraint unless the storyboard explicitly changes it.`;
}
