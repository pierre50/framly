import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type VideoVisualStyle,
} from "@framly/shared";

/**
 * Controls which rule categories are injected into the LLM context.
 *
 * "storyboard" — scene planning pass (creative direction): only structural rules
 *   that affect scene count, composition, and narrative arc. Media-level rules
 *   (narration grammar, imagePromptRules, videoPromptRules) are noise here and
 *   over-constrain the creative planner without adding value.
 *
 * "media" — prompt generation pass: all rules, including narration, image, and
 *   video prompt rules. This is the default and matches the previous behaviour.
 */
export type BriefPhase = "storyboard" | "media";

type VlogBriefLike = Partial<Pick<ProjectBriefAnalysis, "format" | "cameraMode" | "visualStyle">>;
type VlogBriefInput =
	| VlogBriefLike
	| {
			format?: string | null;
			cameraMode?: string | null;
			visualStyle?: string | null;
	  };

function formatRuleList(title: string, rules: string[]): string {
	if (!rules.length) return "";
	return `${title}:\n${rules.map((rule) => `- ${rule}`).join("\n")}`;
}

function deduplicateRules(rules: string[]): string[] {
	const seen = new Set<string>();
	return rules.filter((rule) => {
		const key = rule.trim().toLowerCase().replace(/\s+/g, " ");
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

export function isVlogBrief(
	briefAnalysis?: VlogBriefInput | null,
): boolean {
	if (briefAnalysis?.visualStyle === "tutorial") return false;
	return briefAnalysis?.format === "vlog" || briefAnalysis?.cameraMode === "phone_vlog";
}

export function isStreetInterviewBrief(
	briefAnalysis?: VlogBriefInput | null,
	visualStyle?: VideoVisualStyle | null,
): boolean {
	return (
		briefAnalysis?.format === "street_interview" ||
		briefAnalysis?.cameraMode === "fixed_interview" ||
		(visualStyle != null && normalizeVideoVisualStyle(visualStyle) === "street_interview")
	);
}

export function getProductionProfile(
	briefAnalysis?: ProjectBriefAnalysis | null,
): ProjectBriefAnalysis["productionProfile"] | null {
	return briefAnalysis?.productionProfile ?? null;
}

export function getPromptRules(
	briefAnalysis: ProjectBriefAnalysis | null | undefined,
	kind: "bible" | "storyboard" | "narration" | "image" | "video",
): string[] {
	if (!briefAnalysis) return [];
	const contract = briefAnalysis.productionContract;
	const profile = briefAnalysis.productionProfile;
	switch (kind) {
		case "bible":
			return deduplicateRules(contract.bibleRules);
		case "storyboard":
			return deduplicateRules(contract.storyboardRules);
		case "narration":
			return deduplicateRules([...profile.narrationGrammar, ...contract.narrationRules]);
		case "image":
			return deduplicateRules([...profile.imageGrammar, ...contract.imagePromptRules]);
		case "video":
			return deduplicateRules([...profile.videoGrammar, ...contract.videoPromptRules]);
	}
}

export function formatBriefAnalysisForPrompt(
	briefAnalysis?: ProjectBriefAnalysis | null,
	phase: BriefPhase = "media",
): string {
	if (!briefAnalysis) return "";
	const contract = briefAnalysis.productionContract;
	const profile = briefAnalysis.productionProfile;

	const cadenceLines =
		profile.sceneCadence.targetSceneCount ||
		Object.keys(profile.sceneCadence.targetSceneCountsByDuration).length ||
		profile.sceneCadence.preferredDurations.length
			? `Scene cadence:\n- targetSceneCount=${profile.sceneCadence.targetSceneCount ?? "model-decides"}\n- targetSceneCountsByDuration=${JSON.stringify(profile.sceneCadence.targetSceneCountsByDuration)}\n- preferredDurations=${profile.sceneCadence.preferredDurations.join(", ") || "model-decides"}`
			: "";

	// Storyboard phase: only structural rules (composition, continuity, arc).
	// Media phase: all rules including narration, image, and video prompt rules.
	const isStoryboard = phase === "storyboard";

	const specText = [
		profile.formatGrammar ? `Format grammar:\n- ${profile.formatGrammar}` : "",
		cadenceLines,
		formatRuleList("Camera rules", deduplicateRules(profile.cameraGrammar)),
		formatRuleList("Bible rules", deduplicateRules(contract.bibleRules)),
		formatRuleList("Storyboard rules", deduplicateRules(contract.storyboardRules)),
		...(!isStoryboard
			? [
					formatRuleList(
						"Narration rules",
						deduplicateRules([...profile.narrationGrammar, ...contract.narrationRules]),
					),
					formatRuleList(
						"Image rules",
						deduplicateRules([...profile.imageGrammar, ...contract.imagePromptRules]),
					),
					formatRuleList(
						"Video rules",
						deduplicateRules([...profile.videoGrammar, ...contract.videoPromptRules]),
					),
				]
			: []),
		formatRuleList(
			"Forbidden",
			deduplicateRules([...profile.forbiddenRules, ...contract.negativeRules]),
		),
	]
		.filter(Boolean)
		.join("\n");

	return `BRIEF ANALYSIS — derived from the user's initial prompt:
- visualStyle: ${briefAnalysis.visualStyle}
- intent: ${briefAnalysis.intent}
- format: ${briefAnalysis.format}
- cameraMode: ${briefAnalysis.cameraMode}
- narrativeDevice: ${briefAnalysis.narrativeDevice}
- subjectType: ${briefAnalysis.subjectType}
- energy: ${briefAnalysis.energy}
- consistentCharacter: ${briefAnalysis.productionHints.likelyNeedsConsistentCharacter ? "yes" : "no"}
- continuityBible: ${briefAnalysis.productionHints.likelyNeedsContinuityBible ? "yes" : "no"}${specText ? `\n\nPRODUCTION SPEC — rules generated by briefAnalysis (profile + contract merged, deduplicated):\n${specText}` : ""}`;
}

export function buildVlogDirectionInstruction(
	briefAnalysis?: ProjectBriefAnalysis | null,
	phase: BriefPhase = "media",
): string {
	if (!isVlogBrief(briefAnalysis)) return "";
	const profile = briefAnalysis?.productionProfile;
	// Storyboard phase: only camera grammar matters for scene planning.
	// Narration/image/video grammar belong in the media writing pass.
	const generatedRules =
		phase === "storyboard"
			? [...(profile?.cameraGrammar ?? []), ...(profile?.forbiddenRules ?? [])]
			: [
					...(profile?.cameraGrammar ?? []),
					...(profile?.narrationGrammar ?? []),
					...(profile?.imageGrammar ?? []),
					...(profile?.videoGrammar ?? []),
					...(profile?.forbiddenRules ?? []),
				];
	if (generatedRules.length) {
		return `VLOG FORMAT RULES — generated by briefAnalysis:
${generatedRules.map((rule) => `- ${rule}`).join("\n")}`;
	}

	return `VLOG FORMAT FALLBACK:
- Treat the phone as the viewpoint, not a visible prop.
- Narration is the creator's spoken line to the lens in the project language.
- Every scene needs a live interaction, obstacle, reaction, or decision.
- Use handheld phone-vlog camera language and avoid cinematic dolly/orbit/drone moves.`;
}

export function buildBriefAnalysisDirectionInstruction(
	briefAnalysis?: ProjectBriefAnalysis | null,
	phase: BriefPhase = "media",
): string {
	const analysis = formatBriefAnalysisForPrompt(briefAnalysis, phase);
	const vlog = buildVlogDirectionInstruction(briefAnalysis, phase);
	return [analysis, vlog].filter(Boolean).join("\n\n");
}
