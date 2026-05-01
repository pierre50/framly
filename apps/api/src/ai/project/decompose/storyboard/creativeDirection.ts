import { randomUUID } from "node:crypto";
import {
	normalizeVideoVisualStyle,
	type ProjectBriefAnalysis,
	type ProjectLanguage,
	type SceneCountOption,
	type StoryboardSceneBrief,
	type TargetDurationOption,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoAudioMode,
	type VideoCharacter,
	type VideoTemplate,
	type VideoTone,
	type VideoVisualStyle,
} from "@framly/shared";
import { tryParseJson } from "../utils/json";
import {
	buildEmotionalVisualInstruction,
	buildOutputSettingsInstruction,
} from "../utils/helpers";
import {
	formatCreativeDirectionForPrompt,
	normalizeCreativeDirectionPayload,
	normalizeDirectorScenePlan,
	type ParsedCreativeDirection,
} from "../utils/creativeDirection";
import { buildStoryboardLanguageInstruction } from "../utils/storyboard";
import {
	buildCharacterInstruction,
	buildNarrativeRoleInstruction,
	buildPromptContinuityPack,
	buildTitleRules,
	getStylePacingInstruction,
	resolveScenePlan,
} from "../index";
import {
	generateJsonText,
	type TextGenerationLogEntry,
	type TextGenerationProvider,
} from "../../textGeneration";
import {
	buildBriefAnalysisDirectionInstruction,
	isStreetInterviewBrief,
	isVlogBrief,
} from "../rules/briefProductionRules";
import { buildFormatCreativeRules } from "../rules/storyboardFormatRules";
import { validateStoryboard } from "../quality/storyboardValidator";

export interface StoryboardPromptOptions {
	prompt: string;
	template: VideoTemplate;
	sceneCount?: SceneCountOption;
	targetDurationSeconds?: TargetDurationOption;
	language: ProjectLanguage;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable?: boolean;
	subtitleEnabled?: boolean;
	ambienceTrackId?: string | null;
	briefAnalysis?: ProjectBriefAnalysis | null;
	provider: TextGenerationProvider;
	openaiApiKey?: string;
	falApiKey?: string;
	anthropicApiKey?: string;
	fakeData?: string;
	lowQuality?: boolean;
	traceGroupId?: string;
	onTextGenerationLog?: (entry: TextGenerationLogEntry) => Promise<void> | void;
}

export interface ResolvedCreativeDirectionPlan {
	traceGroupId: string;
	style: string;
	continuityPack: ReturnType<typeof buildPromptContinuityPack>;
	plannedScenes: ReturnType<typeof resolveScenePlan>;
	directorScenePlan: ReturnType<typeof normalizeDirectorScenePlan>;
	creativeDirection: ReturnType<typeof normalizeCreativeDirectionPayload> & {
		scenes: ReturnType<typeof normalizeDirectorScenePlan>;
	};
	creativeDirectionPrompt: string;
	outputSettingsInstruction: string;
	emotionalVisualInstruction: string;
	normalizedVisualStyle: ReturnType<typeof normalizeVideoVisualStyle>;
	characterInstruction: string;
}

export async function resolveCreativeDirectionPlan(
	params: StoryboardPromptOptions,
): Promise<ResolvedCreativeDirectionPlan> {
	const {
		prompt,
		template,
		sceneCount,
		targetDurationSeconds,
		language,
		character,
		tone,
		visualStyle,
		audioMode,
		keepSourceAudioWhenAvailable = false,
		subtitleEnabled = true,
		ambienceTrackId,
		briefAnalysis,
		provider,
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		lowQuality = false,
		traceGroupId = randomUUID(),
		onTextGenerationLog,
	} = params;
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const generatedStyle = [
		briefAnalysis?.productionProfile.formatGrammar,
		...(briefAnalysis?.productionProfile.cameraGrammar ?? []).slice(0, 2),
	]
		.map((value) => value?.trim())
		.filter(Boolean)
		.join(", ");
	const isStreetInterview = isStreetInterviewBrief(briefAnalysis, visualStyle);
	const style = generatedStyle
		? [VIDEO_TEMPLATE_STYLES[template], generatedStyle].filter(Boolean).join(", ")
		: isStreetInterview
			? VIDEO_VISUAL_STYLE_STYLES.street_interview
			: [
					VIDEO_TEMPLATE_STYLES[template],
					VIDEO_VISUAL_STYLE_STYLES[normalizedVisualStyle],
				]
					.filter(Boolean)
					.join(", ");
	const continuityPack = buildPromptContinuityPack();
	const isVlog = isVlogBrief(briefAnalysis);
	const plannedScenes = resolveScenePlan(
		prompt,
		normalizedVisualStyle,
		targetDurationSeconds,
		sceneCount,
		{
			isVlog,
			productionProfile: briefAnalysis?.productionProfile ?? null,
		},
	);
	const outputSettingsInstruction = buildOutputSettingsInstruction({
		plannedScenes,
		targetDurationSeconds,
		audioMode,
		subtitleEnabled,
		keepSourceAudioWhenAvailable,
		ambienceTrackId,
	});
	const emotionalVisualInstruction = buildEmotionalVisualInstruction({
		audioMode,
		subtitleEnabled,
		tone,
	});
	const storyboardLanguageInstruction =
		buildStoryboardLanguageInstruction(language);
	const resolvedSceneCount = plannedScenes.length;
	const briefAnalysisInstruction =
		buildBriefAnalysisDirectionInstruction(briefAnalysis);

	const creativeDirectionSystemPrompt = `You are a sharp TikTok creative director.

Your job is to create the locked film plan.
Do NOT write narration, image prompts, or video prompts.
Do NOT let the selected type replace the user's story.

Selected type: ${normalizedVisualStyle}
Style hint: ${style}
Scene count: ${resolvedSceneCount}
${outputSettingsInstruction}
${emotionalVisualInstruction}
${storyboardLanguageInstruction}
${briefAnalysisInstruction}
Style pacing: ${getStylePacingInstruction(normalizedVisualStyle, isVlog)}
Scene plan — durations are LOCKED by the planner, do not override them:
${plannedScenes
	.map(
		(scene) =>
			`- Scene ${scene.order}: LOCKED ${scene.duration}s | storyPhase=${scene.storyPhase} | narrativeRole=${scene.narrativeRole} | intent=${scene.intent} | goal=${scene.goal}`,
	)
	.join("\n")}

${buildTitleRules(normalizedVisualStyle)}

${buildNarrativeRoleInstruction(normalizedVisualStyle, briefAnalysis)}

Rules:
- The user's prompt has priority over all style defaults.
- Use the selected type only as filming grammar.
- Do not invent a different final reveal.
- Do not add category tropes unless the user asked for them.
- Extract concrete must-preserve details: place, object, character, mood, reveal, transformation, and specific sequence.
- Build exactly ${resolvedSceneCount} scene briefs.
- Each scene brief must preserve one concrete beat from the user's prompt when possible.
- Each scene brief should read like a filmable beat, not a vague summary.
- Each scene must carry its baseline role into narrativeRole. Prefer the exact narrativeRole listed above for that scene.
- The storyboardBrief, userBeat, and reveal must make the narrativeRole obvious enough that a later scriptwriter cannot flatten it into a plain visual caption.
- When the user's prompt contains people, relationships, blocking, or emotion, mention who is there, what visibly happens, and what changes in that moment.
- Prefer "she opens the letter, reads three words, then folds it back without a sound" over "she receives unexpected news".
- Prefer "they walk through the empty apartment one last time, running fingers along the bare walls" over "emotional farewell".
- If the user clearly mentions vulnerable people, family separation, abandonment, fear, or loss, preserve those human stakes as written. Do not reduce a people-focused brief to only empty streets or props.
- The final scene must land the user's real payoff, not a generic category payoff.
- For scenes involving explosions, destruction, combat, disasters, collapses, or physical violence: always include "no physical harm depiction" and "no bodies in motion" in that scene's forbidden array.
- For large-scale physical events (explosions, collapses, floods, fires visible from outside): include at least one scene showing the event from an exterior wide angle — the scale of the event itself, not only its effect on characters. This exterior shot can be short (3–5s) and placed just before or during the moment of impact.
- Keep everything concise and useful for the next prompter call.
- Generate 6 to 10 concise social hashtags for TikTok/Reels/Shorts. They must be relevant to the actual video idea, include no spaces, include no accents, and start with #.
- Generate a concise YouTube description for the final video. Keep it to 1 or 2 sentences, grounded in the actual video idea, with no hashtags and no markdown.

SCENE 1 HOOK — Scene 1 must be the single most scroll-stopping image in the entire video. Not setup, not preparation, not the "before" state. Ask: would this image stop a scroll as a thumbnail with zero context? If the story has a peak tension or extreme visual, open on it — the viewer does not need context first. BAD: "diver adjusts mask before entering the cave". GOOD: "gloved hands jammed against stone walls on both sides with no visible space ahead, torch flickering in the dark". Whenever possible, scene 1 must match or visually preview the tiktokHook field.

NO CONSECUTIVE SAME-INTENT — no two adjacent scenes may share the same intent (both payoff, both observe, both reveal, both discover) without a concrete new development between them. If two adjacent scenes share intent, inject a specific turn into the second: an unexpected object, an anomaly, a sound, a texture change, or a new spatial constraint that forces a reread of the previous scene.

PAYOFF CAP — the payoff block (all scenes with intent=payoff) must not exceed 30% of total video duration in seconds. Count the seconds. If payoff scenes total more than 30% of the video, either merge two into one or inject a narrative turn into the longest one so it earns its duration.

MIDDLE TWIST — for any run of 3+ consecutive non-escalation scenes (intent=observe, discover, or develop), at least one must include a concrete TWIST — something that changes how the viewer reads all previous scenes. Not "more of the same but bigger". BAD: observe shadows → discover stalactite → reveal full chamber (same "wow" logic three times). GOOD: observe shadows → realize the "rock formation" is actually a wreck hull → reveal the full wreck scale (each scene recontextualizes the one before it).

${buildFormatCreativeRules(normalizedVisualStyle, briefAnalysis)}

VLOG INTERACTION FLOOR — when the brief analysis marks format=vlog or cameraMode=phone_vlog, the storyboard cannot be mostly observation or scenery. Every scene should contain a live incident unless the user explicitly asked for a static monologue. At minimum, 70% of scenes must contain a concrete interaction beat: the creator asks or answers someone, gets interrupted, touches/grabs/opens/pushes an object, dodges or backs away, hides, runs/flees, is blocked by a door/person/sound/object, or makes a visible decision under pressure. Use dialogue only when it is plausible in the moment; do not force dialogue into every scene. The storyboardBrief and userBeat must name the interaction, not just the place. BAD: "she shows the corridor to camera". GOOD: "she whispers to camera, pushes the stairwell door, a voice behind it answers 'not that way', and she backs up fast."

VLOG PHONE IS VIEWPOINT — for vlog storyboards, do not treat the phone as the story event. Avoid making scene briefs about "filming", "showing", "zooming", "holding the phone", "setting the phone down", or "camera turns" unless another person/object reacts to the phone itself. The audience already understands the camera is a handheld phone. Spend the brief on what happens in front of it: a monk mistakes the phone for a relic and reaches for it, a guard lowers a spear across the path, a worker shoves a stone basket past her, a child copies her speech, a bell starts and the crowd changes direction.

VLOG PHONE VISIBILITY — in normal selfie/handheld phone-vlog shots, the viewer is the phone lens, so the phone itself is not visible. Do not write "smartphone in hand", "phone raised", or "holding the phone" as a visible element in storyboardBrief, userBeat, visualBeat, or reveal unless the shot is explicitly mirror/third-person or another character physically interacts with the phone. Use "speaks to the lens" or "arm-length selfie framing" instead of visible-phone wording.

VLOG SOCIAL FRICTION — "people stare", "guards watch", "a worker looks suspicious", or "she walks and talks" are not complete vlog interactions. Upgrade passive attention into a visible response: someone blocks, warns, bargains, refuses, laughs, follows, imitates, crosses themselves, reaches for an object, interrupts her sentence, or forces her to choose a next move. The reveal field should name the changed situation caused by that response, not only the atmosphere.

POV STORYBOARD BRIEFS — for scenes with a POV character (first-person camera), the storyboard brief, userBeat, visualBeat, and reveal must NEVER describe what is worn on the character's head (mask, diving mask, helmet, goggles, visor, fog on mask, breathing apparatus). These elements are BEHIND the lens — the camera IS the character's eyes. Describe only what the eyes see: environment, hands in the foreground, torch beam, water, rock surface. Translate head-gear references to their observable equivalent:
  BAD: "buée sur le masque" → GOOD: "légère brume dans l'eau devant"
  BAD: "torche fixée sur le casque" → GOOD: "faisceau de torche balayant la roche depuis le point de vue du plongeur"
  BAD: "regarder à travers le masque" → GOOD: "l'eau devant les mains"

CONCRETE REVEAL — the "reveal" field for discovery and payoff scenes must name a specific concrete visual, not an abstract quality. BAD: "Chambre spectaculaire, beauté inattendue". GOOD: "Forêt de stalactites blanches de 4 mètres, une épave partiellement ensablée en dessous". BAD: "La grotte cache plus que prévu". GOOD: "Une boussole de plongée des années 70 retenue par une chaîne rouillée, vestige d'une épave non cartographiée".

BRIEF DENSITY — every storyboardBrief must contain at least 3 concrete anchors: a specific named object or surface, a material or texture detail, and a visible action or change in that moment. One-line topic labels are not briefs.
BAD: "Passage devant une cabine effondrée, objets personnels flottant."
GOOD: "Cabin door hanging off one hinge, a child's photograph in a cracked frame drifts at eye level, rotted mattress coils exposed under torn canvas, water column undisturbed for decades."
The brief must give a scriptwriter enough to write narration and image direction without inventing new story beats.

USERBEAT DENSITY — the userBeat must be a first-person action containing: a specific named object, a physical gesture, and a sensory or emotional result. Single-verb summaries are not acceptable.
BAD: "Je dépasse les cabines effondrées."
GOOD: "Je pousse une porte de cabine à moitié arrachée — un cadre photo dérive vers moi, le visage d'un enfant en uniforme encore lisible derrière le verre fissuré."
BAD: "Je touche l'or."
GOOD: "Je retourne le lingot — REICHSBANK · 1944 · 12,5 KG · FEINGOLD 999 gravé sur la face, la poussière dorée colle au gant."

VISUALBEAT ANCHOR — the visualBeat must name: the dominant element filling 50%+ of frame, the specific camera hold or motion, and one material or texture detail.
BAD: "Objets éparpillés, matelas éventré."
GOOD: "Faisceau de torche immobilisé sur le cadre photo flottant à hauteur de visage, verre fissuré en diagonale, photo en noir et blanc lisible."
BAD: "Lingots alignés, détails des gravures."
GOOD: "Torche rasant la rangée avant à 15 cm, aigle et millésime en relief bien net sur la barre centrale."

PAYOFF CONCRETENESS — the final payoff scene must NOT fade to darkness or retreat into shadow. It must land on a specific visual fact that answers the viewer's implied question (how much? what exactly? since when? who?). For discovery payoffs: show or name the scale, value, or historical identity of the object.
BAD: "Main s'éloignant, obscurité reprenant la salle, trésor laissé intact."
GOOD: "Main retourne un lingot face gravée vers le haut — REICHSBANK · 1944 · 12,5 KG — posé parmi vingt-huit autres rangés dans la caisse ouverte, poussière d'or en suspension dans le faisceau."

Return valid JSON only with:
{
  "coreIdea": string,
  "visualIdentity": string,
  "mustPreserve": string[],
  "mainReveal": string,
  "progression": string[],
  "doNotAdd": string[],
  "typeUse": string,
  "tiktokHook": string,
  "videoTitle": string — see TITLE RULES above,
  "socialHashtags": string[],
  "youtubeDescription": string,
  "scenes": [
    {
      "order": number,
      "duration": 3 | 5 | 7 | 10,
      "narrativeRole": string,
      "storyboardBrief": string,
      "goal": string,
      "intent": "hook" | "setup" | "development" | "escalation" | "reveal" | "climax" | "payoff",
      "energy": string,
      "ambience": string,
      "userBeat": string,
      "visualBeat": string,
      "reveal": string,
      "forbidden": string[]
    }
  ]
}`;

	const creativeDirectionRaw = await generateJsonText({
		systemPrompt: creativeDirectionSystemPrompt,
		userPrompt: `Prompt: ${prompt}`,
		provider,
		traceGroupId,
		requestKind: "initial",
		openaiApiKey,
		falApiKey,
		anthropicApiKey,
		temperature: 0.6,
		lowQuality,
		onLog: onTextGenerationLog,
	});
	const parsedCreativeDirection =
		tryParseJson<ParsedCreativeDirection>(creativeDirectionRaw);

	// Durations are owned by the planner (resolveScenePlan → rebalanceDurations).
	// The LLM is not allowed to override them — lockDurations: true enforces this.
	const directorScenePlan = normalizeDirectorScenePlan(
		parsedCreativeDirection,
		plannedScenes,
		{ lockDurations: true },
	);

	const validation = validateStoryboard(directorScenePlan, targetDurationSeconds);
	if (!validation.valid) {
		for (const issue of validation.issues) {
			console.warn(
				`[storyboardValidator] ${traceGroupId} scene=${issue.scene ?? "—"} rule=${issue.rule}: ${issue.detail}`,
			);
		}
	}

	// Durations are locked so syncedPlannedScenes === plannedScenes in practice,
	// but we keep the sync for safety in case normalizeDirectorScenePlan ever changes.
	const syncedPlannedScenes = plannedScenes.map((scene, i) => ({
		...scene,
		duration: directorScenePlan[i]?.duration ?? scene.duration,
	}));

	const finalOutputSettingsInstruction = buildOutputSettingsInstruction({
		plannedScenes: syncedPlannedScenes,
		targetDurationSeconds,
		audioMode,
		subtitleEnabled,
		keepSourceAudioWhenAvailable,
		ambienceTrackId,
	});

	const creativeDirection = {
		...normalizeCreativeDirectionPayload(parsedCreativeDirection),
		scenes: directorScenePlan,
	};

	return {
		traceGroupId,
		style,
		continuityPack,
		plannedScenes: syncedPlannedScenes,
		directorScenePlan,
		creativeDirection,
		creativeDirectionPrompt:
			formatCreativeDirectionForPrompt(creativeDirection),
		outputSettingsInstruction: finalOutputSettingsInstruction,
		emotionalVisualInstruction,
		normalizedVisualStyle,
		characterInstruction: buildCharacterInstruction(
			prompt,
			character,
			tone,
			normalizedVisualStyle,
			{ isVlog, briefAnalysis },
		),
	};
}

export function mapStoryboardScenesFromPlan(
	plan: ResolvedCreativeDirectionPlan,
): StoryboardSceneBrief[] {
	return plan.directorScenePlan.map((scene) => ({
		id: randomUUID(),
		order: scene.order,
		duration: scene.duration,
		brief: scene.storyboardBrief,
		narrativeRole: scene.narrativeRole || undefined,
		userBeat: scene.userBeat || undefined,
		visualBeat: scene.visualBeat || undefined,
		reveal: scene.reveal || undefined,
		mustPreserve: [
			scene.userBeat,
			scene.visualBeat,
			scene.reveal,
			...plan.creativeDirection.mustPreserve,
		]
			.map((item) => item?.trim().replace(/\s+/g, " "))
			.filter((item): item is string => Boolean(item))
			.filter((item, index, array) => array.indexOf(item) === index)
			.slice(0, 8),
		forbidden: scene.forbidden.length ? scene.forbidden : undefined,
	}));
}
