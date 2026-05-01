import type {
	ProjectBriefAnalysis,
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLanguage,
	StoryboardSceneBrief,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import { formatBriefAnalysisForPrompt } from "../decompose/rules/briefProductionRules";

export interface ProjectBibleResult {
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	storyboardScenes: StoryboardSceneBrief[];
}

export function buildFallbackBible(params: {
	storyboardScenes: StoryboardSceneBrief[];
}): ProjectBibleResult {
	return {
		casting: [],
		continuity: null,
		storyboardScenes: params.storyboardScenes,
	};
}

function formatStoryboardSceneLines(
	storyboardScenes: StoryboardSceneBrief[],
): string {
	return storyboardScenes
		.map(
			(scene, index) =>
				`- Scene ${index + 1} [id=${scene.id ?? `scene-${index + 1}`}] (${scene.duration}s): ${scene.brief.trim().replace(/\s+/g, " ")}`,
		)
		.join("\n");
}

export function buildGlobalBiblePrompt(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	template: VideoTemplate;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	character: VideoCharacter;
	briefAnalysis?: ProjectBriefAnalysis | null;
}): { systemPrompt: string; userPrompt: string } {
	const sceneLines = formatStoryboardSceneLines(params.storyboardScenes);
	const briefAnalysisInstruction = formatBriefAnalysisForPrompt(
		params.briefAnalysis,
	);

	return {
		systemPrompt: `You build the global production bible for short-form video generation.
Return strict JSON only with this shape:
{
  "casting": [
    {
      "id": "stable uuid-like slug or short id",
      "label": "short visible label",
      "role": "story role",
      "ageApprox": "short phrase or null",
      "presentation": "short phrase or null",
      "physicalTraits": ["max 4 short visual traits"],
      "wardrobe": ["max 4 short wardrobe cues"],
      "renderIdentity": ["max 4 short concrete cues that should reliably appear when this character is visible"],
      "videoIdentityRisk": "normal | fragile_form | pov",
      "relationshipNotes": ["max 4 short relationship facts"],
      "mustKeep": ["max 5 short non-negotiable continuity cues"]
    }
  ],
  "continuity": {
    "timeOfDay": "single concise phrase or null",
    "weather": "single concise phrase or null",
    "era": "single concise phrase or null",
    "locationContext": "single concise phrase or null",
    "setting": {
      "place": "short place label or null",
      "year": "short year or era marker or null",
      "region": "short region/country label or null",
      "culture": "short cultural context or null",
      "environmentType": "interior, street, harbor, rural home, etc or null"
    },
    "materialCulture": ["max 6 short cues about architecture, clothing, objects, transport, food, or surfaces"],
    "forbiddenAnachronisms": ["max 6 short things that would break the setting"],
    "visualContinuityRules": ["max 5 short continuity rules"],
    "visualMotifs": ["max 4 short visual motifs"],
    "destructionProgression": ["max 6 short progression beats when relevant"],
    "lightingProgression": ["max 6 short lighting progression beats when relevant"],
    "locations": [
      {
        "id": "stable short id",
        "label": "short place label",
        "kind": "interior, street, harbor, boat, etc or null",
        "anchorDetails": ["max 4 short anchor details"],
        "mustKeep": ["max 4 short continuity anchors"]
      }
    ]
  }
}

Rules:
- Detect the principal recurring characters from the prompt and storyboard.
- If the user did not describe appearance, invent grounded, concise physical continuity details that fit the story.
- 'renderIdentity' should contain the most reusable visible anchors for image generation, prioritized over lore or abstract notes.
- The first renderIdentity item must be a compact subject handle or archetype, not a loose accessory. GOOD: "nervous male coder", "towering LED geek", "tattooed MMA champion". BAD: "black glasses", "laptop always in hand", "muscular arms".
- For creator vlog / selfie / phone-vlog briefs, the phone is normally the camera viewpoint, not a visible carried prop. Do not put "smartphone in hand", "holding phone", "camera in hand", or "always holding smartphone" in renderIdentity, wardrobe, or mustKeep unless the shot is explicitly a mirror shot, a third-person shot, or another character is physically reacting to the phone. Prefer visible identity anchors such as age, hair, face, outfit, posture, and natural creator expression.
- For creator vlog / selfie / phone-vlog briefs, do not write continuity rules that force the phone to be visible in every scene. Use "speaks to the phone lens" or "phone-vlog viewpoint" as filming grammar, not as a visible object requirement.
- For POV-only characters (first-person camera, only hand or gear is visible — no full body, no face): renderIdentity[0] MUST start with "POV" followed by a compact archetype (e.g. "POV diver in black wetsuit", "POV cyclist in yellow jersey", "POV surgeon in green scrubs"). renderIdentity[1] MUST be the RIGHT/dominant hand — a plain noun phrase that starts with "right". renderIdentity[2] MUST be the LEFT/supporting hand — a plain noun phrase that starts with "left". GOOD: renderIdentity[1]="right neoprene-gloved hand", renderIdentity[2]="left neoprene-gloved hand". BAD: "neoprene-gloved hand" (missing direction), "gloved right hand foreground" (framing word). The word "foreground" must never appear in renderIdentity.
- Set videoIdentityRisk="pov" for POV-only characters. Set "fragile_form" when video generation must repeatedly preserve a non-standard body or silhouette: anthropomorphic animals, creatures, robots, giants, tiny people, mascots, puppets, hybrids, statues, skeletons, or unusual costumes/gear that could drift. Use "normal" for ordinary humans whose identity is already carried by the source image.
- Prefer concrete render cues such as clothing pieces, accessories, silhouette, fur/skin/hair cues, signature props, or stable body-shape cues.
- Prioritize recurring human characters over one-off extras.
- Keep casting small and useful. Usually 1 to 6 characters max.
- Infer global continuity such as time of day, weather, era, and shared location context whenever the prompt strongly implies them.
- Fill setting/materialCulture/forbiddenAnachronisms only when the brief or storyboard supports them; otherwise return null/empty arrays.
- Infer persistent reusable locations when useful.
- If the story strongly implies dinner at night, keep it night unless the storyboard explicitly changes time.
- Apply the production contract from briefAnalysis when present. It is more specific than generic style defaults and should decide format-specific continuity rules.
- Write all values in English — they feed directly into AI image and video generation prompts.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

SETTINGS:
- language=${params.language}
- template=${params.template}
- tone=${params.tone}
- visualStyle=${params.visualStyle}
${briefAnalysisInstruction ? `\n${briefAnalysisInstruction}` : ""}

STORYBOARD:
${sceneLines}`,
	};
}

export function buildSceneDirectivePrompt(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	casting: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
}): { systemPrompt: string; userPrompt: string } {
	const castLines =
		params.casting.length > 0
			? params.casting
					.map(
						(character) =>
							`- ${character.id}: ${character.label} (${character.role}) | videoIdentityRisk=${character.videoIdentityRisk ?? "normal"} | renderIdentity=${character.renderIdentity.join("; ") || "none"} | traits=${character.physicalTraits.join("; ") || "none"} | mustKeep=${character.mustKeep.join("; ") || "none"}`,
					)
					.join("\n")
			: "- none";

	const locationLines = params.continuity?.locations.length
		? params.continuity.locations
				.map(
					(location) =>
						`- ${location.id}: ${location.label} (${location.kind ?? "none"}) | anchors=${location.anchorDetails.join("; ") || "none"} | mustKeep=${location.mustKeep.join("; ") || "none"}`,
				)
				.join("\n")
		: "- none";

	return {
		systemPrompt: `You build only scene directives for a short-form video production bible.
Return strict JSON only with this shape:
{
  "scenes": [
    {
      "id": "exact storyboard scene id",
      "order": 1,
      "dramaticRole": "hook | setup | development | climax | payoff",
      "characterIds": ["all casting ids present or emotionally central in the scene"],
      "foregroundCharacterIds": ["max 2 ids — characters the camera primarily focuses on"],
      "backgroundCharacterIds": ["ids present in scene but not the primary visual focus"],
      "locationId": "one location id from the provided locations, or null if none fits",
      "composition": "short staging note or null",
      "emotionalState": "short scene emotion phrase or null",
      "relationshipDynamic": "short relationship dynamic or null",
      "requiredContinuity": ["max 4 short must-carry continuity elements"],
      "environmentalCarryover": ["max 4 short environmental elements visible in scene"],
      "excludedElements": ["max 4 short things that should not appear yet or anymore"],
      "visibleConflict": "short concrete tension/action inside the scene or null",
      "mustReveal": "short concrete reveal/payoff for the scene or null",
      "startState": "short visible starting state or null",
      "endState": "short visible ending state or null"
    }
  ]
}

Rules:
- Use only the provided casting ids when filling characterIds, foregroundCharacterIds, and backgroundCharacterIds.
- Use only the provided location ids when filling locationId.
- Never leave characterIds empty if a recurring casting member is clearly present or emotionally central in the storyboard beat.
- If a scene centers on background passengers only and no recurring casting member matters, characterIds may be empty.
- dramaticRole: assign based on narrative function — "hook" (opening grab), "setup" (establishing stakes), "development" (conflict builds), "climax" (peak tension/action), "payoff" (resolution or reveal).
- foregroundCharacterIds: max 2, the characters the camera primarily frames. Support figures (hosts, officials, drivers, waiters, referees, interviewers) should only appear in foreground if they are the scene's dramatic subject.
- backgroundCharacterIds: characters present in the scene but not the primary visual focus.
- Excluded elements should be concrete and scene-specific, not vague abstract concepts.
- Prefer specific narrative exclusions such as "panic not yet visible", "lifeboat not yet present", or an absent character id/label.
- visibleConflict/mustReveal/startState/endState should describe what is visibly happening in this scene, not abstract theme words.
- Write all values in English — they feed directly into AI image and video generation prompts.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

GLOBAL casting:
${castLines}

GLOBAL LOCATIONS:
${locationLines}

GLOBAL CONTINUITY:
- timeOfDay=${params.continuity?.timeOfDay ?? "none"}
- weather=${params.continuity?.weather ?? "none"}
- era=${params.continuity?.era ?? "none"}
- locationContext=${params.continuity?.locationContext ?? "none"}
- visualContinuityRules=${params.continuity?.visualContinuityRules.join("; ") || "none"}
- visualMotifs=${params.continuity?.visualMotifs.join("; ") || "none"}
- destructionProgression=${params.continuity?.destructionProgression.join("; ") || "none"}
- lightingProgression=${params.continuity?.lightingProgression.join("; ") || "none"}

STORYBOARD:
${formatStoryboardSceneLines(params.storyboardScenes)}`,
	};
}
