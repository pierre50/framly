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
		.map((scene, index) => {
			const role = scene.narrativeRole ? ` | role=${scene.narrativeRole}` : "";
			const reveal = scene.reveal ? ` | reveal=${scene.reveal.trim().replace(/\s+/g, " ")}` : "";
			return `- Scene ${index + 1} [id=${scene.id ?? `scene-${index + 1}`}] (${scene.duration}s${role}${reveal}): ${scene.brief.trim().replace(/\s+/g, " ")}`;
		})
		.join("\n");
}

export function buildCombinedBiblePrompt(params: {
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
		"storyboard",
	);

	return {
		systemPrompt: `You build the global production bible AND per-scene directives for short-form video generation.
Return strict JSON only with this shape:
{
  "casting": [
    {
      "id": "stable slug derived from the character label",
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
  },
  "scenes": [
    {
      "id": "exact storyboard scene id",
      "order": 1,
      "dramaticRole": "hook | setup | development | climax | payoff",
      "characterIds": ["casting ids present or emotionally central — use the exact ids you defined above in casting[].id"],
      "foregroundCharacterIds": ["max 2 ids — characters the camera primarily focuses on"],
      "backgroundCharacterIds": ["ids present but not the primary visual focus"],
      "locationId": "one location id from continuity.locations, or null",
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

CASTING RULES:
- Detect the principal recurring characters from the prompt and storyboard.
- If the user did not describe appearance, invent grounded, concise physical continuity details that fit the story.
- 'renderIdentity' should contain the most reusable visible anchors for image generation, prioritized over lore or abstract notes.
- The first renderIdentity item must be a compact subject handle or archetype, not a loose accessory. GOOD: "nervous male coder", "towering LED geek", "tattooed MMA champion". BAD: "black glasses", "laptop always in hand", "muscular arms".
- For creator vlog / selfie / phone-vlog briefs, the phone is normally the camera viewpoint, not a visible carried prop. Do not put "smartphone in hand", "holding phone", "camera in hand", or "always holding smartphone" in renderIdentity, wardrobe, or mustKeep unless the shot is explicitly a mirror shot, a third-person shot, or another character is physically reacting to the phone. Prefer visible identity anchors such as age, hair, face, outfit, posture, and natural creator expression.
- For POV-only characters (first-person camera, only hand or gear is visible — no full body, no face): renderIdentity[0] MUST start with "POV" followed by a compact archetype (e.g. "POV diver in black wetsuit"). renderIdentity[1] MUST be the RIGHT/dominant hand — a plain noun phrase that starts with "right". renderIdentity[2] MUST be the LEFT/supporting hand — a plain noun phrase that starts with "left". The word "foreground" must never appear in renderIdentity.
- Set videoIdentityRisk="pov" for POV-only characters. Set "fragile_form" for non-standard bodies (anthropomorphic animals, creatures, robots, giants, tiny people, mascots, puppets, hybrids, statues, skeletons, or unusual costumes). Use "normal" for ordinary humans.
- Keep casting small and useful. Usually 1 to 6 characters max.
- Write all values in English.

CONTINUITY RULES:
- Infer global continuity (time of day, weather, era, shared location) whenever the prompt strongly implies them.
- Fill setting/materialCulture/forbiddenAnachronisms only when the brief or storyboard supports them; otherwise return null/empty arrays.
- Infer persistent reusable locations when useful.
- Apply the production contract from briefAnalysis when present.

SCENE DIRECTIVE RULES:
- In scenes[].characterIds, use the exact ids you defined in casting[].id above.
- Never leave characterIds empty if a recurring casting member is clearly present or emotionally central.
- foregroundCharacterIds: max 2, the characters the camera primarily frames.
- Excluded elements should be concrete and scene-specific (e.g. "panic not yet visible", "lifeboat not yet present").
- visibleConflict/mustReveal/startState/endState must describe what is visibly happening, not abstract themes.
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
