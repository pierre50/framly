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
- Treat this as a real creator vlog, not "a person holding a phone" inside cinematic coverage.
- The visible creator/person is the central subject whenever the brief contains a central person. They look into the lens, speak directly to the audience, and drive the scene through their decisions and reactions.
- The JSON field named "narration" means the creator's spoken line / subtitle transcript for that clip. Write exactly what the creator says on camera, in first person or direct address. Do not write detached third-person captions like "la jeune femme marche", "she discovers", "the vlogger films".
- The subtitles and generated voice are expected to match this narration text exactly, so write natural spoken phrasing that can be performed aloud by the on-camera creator.
- Every scene needs a vlog micro-event: the creator notices something, asks someone something, gets ignored/interrupted, reacts to a social friction, points at an object, flips the camera, backs away, laughs, panics, or makes a decision.
- Vlog anecdotes should feel specific and local to the premise: named places, concrete people, awkward interruptions, failed attempts to interact, sensory details, and real-time consequences.
- Prefer 5-7s beats for spoken vlog scenes. 3s is only for a quick hook/reaction with very short speech; 10s is only for one uninterrupted high-stakes event. Avoid over-splitting a talking clip into many tiny scenes.
- The camera language is handheld phone-vlog: arm's-length selfie framing, mirror shot, walking handheld follow, quick reframing, natural micro-shake, imperfect autofocus, casual room/street/store/car/desk environments.
- Preserve first-person immediacy: "I am here / wait, what is that / I am going to try / okay, that went badly" energy.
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
