import type { ProjectBriefAnalysis } from "@framly/shared";

export function isVlogBrief(briefAnalysis?: ProjectBriefAnalysis | null): boolean {
	return (
		briefAnalysis?.format === "vlog" ||
		briefAnalysis?.cameraMode === "phone_vlog"
	);
}

export function formatBriefAnalysisForPrompt(
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	if (!briefAnalysis) return "";

	return `BRIEF ANALYSIS — derived from the user's initial prompt:
- category: ${briefAnalysis.category}
- visualStyle: ${briefAnalysis.visualStyle}
- intent: ${briefAnalysis.intent}
- format: ${briefAnalysis.format}
- cameraMode: ${briefAnalysis.cameraMode}
- narrativeDevice: ${briefAnalysis.narrativeDevice}
- subjectType: ${briefAnalysis.subjectType}
- energy: ${briefAnalysis.energy}
- confidence: ${briefAnalysis.confidence.toFixed(2)}
- productionHints: audio=${briefAnalysis.productionHints.recommendedAudioMode}, template=${briefAnalysis.productionHints.recommendedTemplate}, duration=${briefAnalysis.productionHints.recommendedDuration}s, consistentCharacter=${briefAnalysis.productionHints.likelyNeedsConsistentCharacter ? "yes" : "no"}, continuityBible=${briefAnalysis.productionHints.likelyNeedsContinuityBible ? "yes" : "no"}`;
}

export function buildVlogDirectionInstruction(
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	if (!isVlogBrief(briefAnalysis)) return "";

	return `VLOG FORMAT OVERRIDE:
- Treat this as creator-shot vertical phone footage, not a polished commercial, music video, cinematic montage, or documentary reenactment.
- The camera language is handheld phone-vlog: arm's-length selfie framing, mirror shot, walking handheld follow, quick reframing, natural micro-shake, imperfect autofocus, casual room/street/store/car/desk environments.
- The creator/person is allowed to look into the lens, talk while moving, react in real time, point at objects, flip the camera toward what they are showing, then return to face-camera.
- Preserve first-person immediacy: "I show / I walk / I notice / I react" energy. Avoid third-person detached narration unless the user's prompt explicitly asks for it.
- Keep cuts and scene transitions plausible as short creator clips: hard cuts, quick whip-turns, camera flip, hand covering lens, step into a new room, phone lowering/raising.
- Do not use cinematic dolly, orbit, crane, drone, slow perfume-ad push-in, impossible camera paths, staged actor blocking, film still language, or glossy studio lighting.
- Do not add generated captions, subtitles, UI overlays, likes/comments, app interface, watermarks, or text stickers unless the user explicitly asks for visible social UI.`;
}

export function buildBriefAnalysisDirectionInstruction(
	briefAnalysis?: ProjectBriefAnalysis | null,
): string {
	const analysis = formatBriefAnalysisForPrompt(briefAnalysis);
	const vlog = buildVlogDirectionInstruction(briefAnalysis);
	return [analysis, vlog].filter(Boolean).join("\n\n");
}
