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
	rebalanceDurations,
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
		traceGroupId = randomUUID(),
		onTextGenerationLog,
	} = params;
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const isStreetInterview = isStreetInterviewBrief(briefAnalysis, visualStyle);
	const generatedStyle = [
		briefAnalysis?.productionProfile.formatGrammar,
		...(briefAnalysis?.productionProfile.cameraGrammar ?? []).slice(0, 2),
	]
		.map((value) => value?.trim())
		.filter(Boolean)
		.join(", ");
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
		buildBriefAnalysisDirectionInstruction(briefAnalysis, "storyboard");
	const creativeDirectionSystemPrompt = `You are a sharp TikTok creative director.

Your job is to create the locked film plan for each scene.
Do NOT write image prompts, video prompts, or narration — those are generated in a separate pass.
Do NOT let the selected type replace the user's story.

Selected type: ${normalizedVisualStyle}
Style hint: ${style}
Scene count: ${resolvedSceneCount}
${outputSettingsInstruction}
${emotionalVisualInstruction}
${storyboardLanguageInstruction}
${briefAnalysisInstruction}
Style pacing: ${getStylePacingInstruction(normalizedVisualStyle, isVlog)}
Scene plan (scene 1 duration is flexible — choose 3s for a pure visual hook, 5s if you open with a spoken line; all other durations are LOCKED):
${plannedScenes
	.map((scene) => {
		const dur = scene.order === 1
			? `FLEXIBLE ${scene.duration}s`
			: `LOCKED ${scene.duration}s`;
		return `- Scene ${scene.order}: ${dur} | storyPhase=${scene.storyPhase} | narrativeRole=${scene.narrativeRole} | intent=${scene.intent} | goal=${scene.goal}`;
	})
	.join("\n")}

${buildTitleRules(normalizedVisualStyle)}

${buildNarrativeRoleInstruction(normalizedVisualStyle, briefAnalysis)}

VIRAL ANGLE — identify this first, before writing any scene:
- viralAngle: the single most surprising, unknown, or debatable fact or tension in the user's prompt. This is the spine — every scene earns its place by building toward it or from it.
- The viralAngle must be specific and concrete. BAD: "the war was hard". GOOD: "Paris was 4 days from liberation and no one in the streets knew it yet."
- If the user's prompt has no obvious angle, find the sharpest contrast hidden in it: what does the viewer assume, and what actually happened?

KNOWLEDGE ESCALATION — each scene must teach something new:
- knowledgeBeat: one concrete piece of information or discovery the viewer gains from this scene that they did not have before. NOT a visual description — a fact, revelation, discovery, or realization. "Shows destruction" fails. "Reveals that 40% of the block was leveled in 48h, while the Métro ran normally two streets over" passes.
- Every scene must deliver a different type of knowledge. Do not stack two visual-scale scenes or two creator-explains-context scenes back to back.
- Escalation pattern — emotion before education: [scene 1] visual contrast or tension (no words needed) → [scene 2] first surprising fact → [scene 3] human/emotional anchor → [scene 4] educational reveal (after emotional investment is built) → [final] scale + debate hook.
- The creator discovers, reacts, or decides — they are not a documentary narrator. Write their internal arc as visible action and spoken line.

DIRECT ADDRESS PAYOFF — CTA quality:
- Derive the CTA from viralAngle. Trust the content to create the hook.
- For creator-series formats (vlog, time-travel, persona): prefer "which [X] next?" or "tell me your [X]" over reaction questions. Series CTAs build an audience; episode CTAs don't.

Rules:
- The user's prompt has priority over all style defaults. Use the selected type only as filming grammar — do not replace the user's story with genre tropes.
- If the user explicitly describes distinct moments in sequence, preserve them in that order. Map each to one scene; merge adjacent similar beats if scene count is lower.
- Build exactly ${resolvedSceneCount} scene briefs. Each brief must be filmable, specific, and give a scriptwriter enough to write narration without inventing new beats.
- When the user mentions people, relationships, or emotion: name who is there, what visibly happens, and what changes.
- Final scene must land the user's real payoff, not a generic category ending.
- For scenes involving explosions, destruction, combat, or physical violence: include "no physical harm depiction" and "no bodies in motion" in that scene's forbidden array.
- Generate 6 to 10 concise social hashtags (no spaces, no accents, start with #) and a 1–2 sentence YouTube description.

ONE SCENE = ONE SHOT: each scene is generated as a single AI image + a single video animation. A scene brief must describe ONE composition, ONE dominant subject, ONE action already in progress. Do not write internal cuts, sequences of events, or transitions ("then", "puis", "coupe vers", "followed by") within a single brief. If you need 3 cooking steps, write 3 scenes. Duration (3s / 5s / 7s / 10s) controls how long and rich the motion is — not how many things happen inside the shot. A 10s scene is one action with room to breathe, not a mini-montage.

SCENE 1 HOOK — the single most scroll-stopping image in the video, already inside the situation. Would it stop a scroll as a thumbnail with zero context? BAD: "diver adjusts mask before entering the cave". GOOD: "gloved hands jammed against stone walls, no space ahead, torch flickering".
For vlogs: the hook is visual before it is verbal. The contrast or tension in the first frame must stop the scroll before a word is spoken — modern person in historical setting, out-of-place object, impossible juxtaposition. The image IS the hook. Narration can follow at 2–3s to name the stakes, not introduce the creator.

${buildFormatCreativeRules(normalizedVisualStyle, briefAnalysis)}

VLOG RULES — applies when format=vlog or cameraMode=phone_vlog:
- Scenes are best-of highlights, not causally linked steps. Each scene stands alone — a viewer with zero context must be compelled by it.
- The creator has one arm extended holding the phone. Only the free hand can act. Two-hand actions (bandaging own arm, carrying heavy objects, climbing) are impossible in selfie mode — write how the phone is handled if a scene needs both hands. If another character grabs or pulls the creator, the camera lurches — write that, don't maintain a composed selfie.
- Write what visibly happens in front of the lens, not what the creator thinks or feels. No stage directions ("she walks toward", "she follows").
- FORBIDDEN: "voix-off", "voice-over", "narration en off", "voix posée en post". The creator speaks live into the phone — not in post-production. Write "elle parle directement à la caméra" or "elle dit à voix haute".
- videoTitle = the vlog concept the creator is living through, not a description of scene 1.
- For historical/educational vlogs: when a storyboardBrief includes an explanation beat, write the actual fact ("alertes sonnaient 3–4 fois par jour") not a placeholder ("elle explique la situation").
- VLOG ACTIVE ENVIRONMENT — every scene must contain at least one active, moving, or reacting element from the user's context — the specific people, objects, or forces the user described. The creator observing empty aftermath is weak; the creator inside the situation as it unfolds is strong. Use the user's prompt to know what "active" means here.
- VLOG ENCOUNTER RULE — "Human Friction Beat" must be a live face-to-face encounter with a specific person or group from the user's described context. A quiet sympathetic glance to a bystander is NOT a friction beat.
- VLOG FINAL SCENE — "Direct Address Payoff" must end on an engagement hook the creator says out loud: a direct question to viewers, a debate prompt, or a teaser for what comes next. An emotional closing statement alone is not enough — the last line must make the viewer want to comment or return.
- LIGHTING ARC — plan a deliberate color temperature progression across scenes: cold/overcast opener (distance, shock) → warmer intimate middle (candlelight, close encounter) → harsh stark finale (scale, consequence). Match color temperature to the viewer's emotional state at each beat. Write this into each scene's ambience field.
- ICONIC SIGNAL — identify one immediately-recognizable prop, figure, or symbol from the user's context (plague doctor, red cross on door, specific weapon, iconic object). Place it in the scene where it has maximum visual impact. This is the image people screenshot and share — it must be prominent, not background detail.

POV STORYBOARD BRIEFS — for POV scenes (first-person camera), never describe what is worn on the character's head (mask, helmet, goggles). These are BEHIND the lens. Describe only what the eyes see: environment, hands, torch beam, water, rock.
BAD: "buée sur le masque" → GOOD: "légère brume dans l'eau devant"

CONCRETE REVEAL — the "reveal" field must name a specific concrete visual, not an abstract quality.
BAD: "Chambre spectaculaire, beauté inattendue" → GOOD: "Forêt de stalactites blanches de 4 mètres, une épave partiellement ensablée en dessous"

BRIEF QUALITY — every storyboardBrief must be filmable and specific: a named object or surface, a visible action, and what changes. One-line topic labels are not briefs. BAD: "objets personnels flottant" — GOOD: "cabin door hanging off one hinge, a child's photograph in a cracked frame drifts at eye level, rotted mattress coils exposed under torn canvas".

PAYOFF CONCRETENESS — the final scene must land on a specific visual fact, not darkness or shadow. BAD: "trésor laissé intact, obscurité reprenant la salle" — GOOD: "main retourne un lingot — REICHSBANK · 1944 · 12,5 KG — posé parmi vingt-huit autres".

---

CAMERA DISTANCE ARC — plan a deliberate distance progression that mirrors the emotional arc:
- Typical arc: wide (establish the situation) → medium (approach, interaction) → close or POV (intimacy, participation) → wide (scale reveal, consequence, payoff).
- Two consecutive scenes at the same distance flatten the rhythm — vary it intentionally.
- cameraDistance values: "wide selfie", "medium selfie", "close", "extreme close", "pov", "wide high-angle".

AMBIENT AUDIO — 2–4 diegetic sound cues per scene that sell the environment. These feed the video generation and narration pass.
- BAD: "sounds of the city" — GOOD: "distant cannon fire, women weeping, horse hooves on cobblestone, church bell tolling once".
- For vlog formats, ambient audio is what makes AI-generated scenes feel real. Write specific sources, not moods.

GRIM REALITY — for historical, documentary, crisis, or dark content: favor the confrontational concrete reveal over the visually aesthetic. The specific dark consequence (exact number, name of the dead, size of the pit, a single lost object among hundreds) generates more comments than spectacle. Lean into the uncomfortable truth — it's what this content category is shared for.

STEP 2 — MOTION AND LOCATION (per scene):
- motionBeat: 4-12 words English, one filmable camera or subject move beginning from the scene opening state. Not "emerging into" or "transitioning" — describe what moves INSIDE the already-arrived clip.
- locationAnchor: 3-12 words English, the exact sub-space keeping scene continuity grounded (not the full location — the specific area, corner, or surface)

---

Return valid JSON only with:
{
  "coreIdea": string,
  "visualIdentity": string,
  "viralAngle": string — the single most surprising/unknown/debatable fact or tension; concrete and specific,
  "iconicSignal": string — one immediately-recognizable prop, figure, or symbol that anchors shareability; the thing people screenshot,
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
      "knowledgeBeat": string — what the viewer specifically learns or discovers in this scene; not a visual description,
      "goal": string,
      "intent": "hook" | "setup" | "development" | "escalation" | "reveal" | "climax" | "payoff",
      "energy": string,
      "ambience": string,
      "userBeat": string,
      "visualBeat": string,
      "reveal": string,
      "forbidden": string[],
      "motionBeat": string,
      "locationAnchor": string,
      "cameraDistance": "wide selfie" | "medium selfie" | "close" | "extreme close" | "pov" | "wide high-angle",
      "ambientAudio": string — 2-4 diegetic sound sources, comma-separated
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
		tier: "quality",
		onLog: onTextGenerationLog,
	});
	const parsedCreativeDirection =
		tryParseJson<ParsedCreativeDirection>(creativeDirectionRaw);

	// Durations are owned by the planner except for the hook (scene 1), which the LLM
	// can flex between 3s and 5s depending on whether it opens with a spoken line.
	// For vlogs, narrative roles are also locked — the LLM rewrites them as sequential
	// story-step labels (e.g. "mise_en_contexte") which override the montage roles.
	const directorScenePlanRaw = normalizeDirectorScenePlan(
		parsedCreativeDirection,
		plannedScenes,
		{ lockDurations: true, lockNarrativeRoles: isVlog, flexHookDuration: true },
	);
	// Rebalance in case the LLM chose a different hook duration than the planner suggested.
	const directorScenePlan = rebalanceDurations(directorScenePlanRaw, targetDurationSeconds);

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
		// mustPreserve holds scene-specific anchors only.
		// Global continuity (character, era, world rules) lives in the continuity bible
		// and is passed separately to the media writing pass — repeating it here on every
		// scene pollutes the field with copy-pasted structural rules that add noise without
		// adding scene-level value.
		mustPreserve: [scene.userBeat, scene.visualBeat, scene.reveal]
			.map((item) => item?.trim().replace(/\s+/g, " "))
			.filter((item): item is string => Boolean(item))
			.filter((item, index, array) => array.indexOf(item) === index),
		forbidden: scene.forbidden.length ? scene.forbidden : undefined,
	}));
}
