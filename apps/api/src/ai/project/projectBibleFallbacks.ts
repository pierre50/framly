import type {
	ProjectCharacterProfile,
	ProjectContinuityBible,
	ProjectLanguage,
	StoryboardSceneBrief,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	buildCharacterAliases,
	normalizeKey,
	normalizeText,
	type ParsedBibleResponse,
} from "./projectBibleUtils";

export interface ProjectBibleResult {
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
	storyboardScenes: StoryboardSceneBrief[];
}

function detectTimeOfDay(text: string): string | null {
	const normalized = text.toLowerCase();
	if (
		/(soir|soirée|nuit|night|evening|dinner|crépuscule|coucher du soleil)/i.test(
			normalized,
		)
	) {
		return "night";
	}
	if (/(matin|morning|sunrise|aube)/i.test(normalized)) {
		return "morning";
	}
	if (/(après-midi|afternoon|midi)/i.test(normalized)) {
		return "afternoon";
	}
	return null;
}

function detectWeather(text: string): string | null {
	const normalized = text.toLowerCase();
	if (/(orage|storm|tempête|thunder)/i.test(normalized)) return "stormy";
	if (/(pluie|rain)/i.test(normalized)) return "rainy";
	if (/(neige|snow)/i.test(normalized)) return "snowy";
	if (/(cendre|ash|volcan|eruption)/i.test(normalized)) {
		return "ash-filled volcanic sky";
	}
	return null;
}

function detectEra(text: string): string | null {
	if (/(79|pompei|pompeii|vesuve|vesuvius|romain|romaine|rome)/i.test(text)) {
		return "first-century Pompeii during the Vesuvius eruption";
	}
	return null;
}

function inferFallbackLocationId(scene: StoryboardSceneBrief): string | null {
	const text = normalizeKey(scene.brief);
	if (!text) return null;
	if (/(table|diner|dine|maison|home|salle a manger|dining room)/i.test(text)) {
		return "pompeii-dining-room";
	}
	if (/(port|harbor|bateau|boat|sea|mer)/i.test(text)) {
		return "pompeii-harbor";
	}
	if (/(rue|street|dehors|outside|volcan)/i.test(text)) {
		return "pompeii-street";
	}
	return null;
}

function inferFallbackEmotionalState(
	scene: StoryboardSceneBrief,
): string | null {
	const text = normalizeKey(scene.brief);
	if (/(rit|rire|laugh|smile)/i.test(text)) return "joyful family warmth";
	if (/(inquiet|panic|panique|tremblement|explosion)/i.test(text)) {
		return "sudden fear and alarm";
	}
	if (/(adieu|separer|separation|grand mere|unable to follow)/i.test(text)) {
		return "grief under pressure";
	}
	if (/(flammes|burning|city in flames|rougeoyant)/i.test(text)) {
		return "shocked grief and survival";
	}
	return null;
}

function inferFallbackRelationshipDynamic(
	scene: StoryboardSceneBrief,
): string | null {
	const text = normalizeKey(scene.brief);
	if (/(pere|father).*(fils|son)|(fils|son).*(pere|father)/i.test(text)) {
		return "father leads and son follows into danger";
	}
	if (/(famille|family).*(table|diner|dine)/i.test(text)) {
		return "family unity before disaster";
	}
	if (/(grand mere|grandmother|adieu|separer|leave behind)/i.test(text)) {
		return "family forced to abandon a loved elder";
	}
	return null;
}

function inferFallbackEnvironmentalCarryover(
	scene: StoryboardSceneBrief,
): string[] {
	const text = normalizeKey(scene.brief);
	if (/(rit|rire|laugh|smile)/i.test(text)) return ["warm lamplight"];
	if (/(explosion|tremblement|tremor)/i.test(text)) {
		return ["tremor in the house", "rising distant threat"];
	}
	if (/(volcan|eruption|flee|fuit|neighbors)/i.test(text)) {
		return ["falling ash", "volcanic glow", "crowd panic"];
	}
	if (/(grand mere|grandmother|rue|street)/i.test(text)) {
		return ["smoke in the street", "fire starting in the city", "crowd panic"];
	}
	if (/(bateau|boat|port|harbor|flammes|burning)/i.test(text)) {
		return ["red sky", "burning skyline", "smoke over the harbor"];
	}
	return [];
}

function inferFallbackExcludedElements(scene: StoryboardSceneBrief): string[] {
	const text = normalizeKey(scene.brief);
	if (/(table|diner|dine)/i.test(text)) return ["boat", "open harbor escape"];
	if (/(explosion|tremblement|tremor)/i.test(text)) return ["boat escape"];
	if (/(volcan|eruption)/i.test(text)) return ["harbor departure"];
	if (/(grand mere|grandmother)/i.test(text)) return ["safe calm home interior"];
	return [];
}

function buildHeuristicCharacter(
	label: string,
	role: string,
	usedIds: Set<string>,
	extra: Partial<ProjectCharacterProfile> = {},
): ProjectCharacterProfile {
	const base =
		normalizeKey(label).replace(/\s+/g, "-") ||
		normalizeKey(role).replace(/\s+/g, "-") ||
		`character-${usedIds.size + 1}`;
	let candidate = base;
	let suffix = 2;
	while (usedIds.has(candidate)) {
		candidate = `${base}-${suffix}`;
		suffix += 1;
	}
	usedIds.add(candidate);

	return {
		id: candidate,
		label,
		role,
		ageApprox: extra.ageApprox ?? null,
		presentation: extra.presentation ?? null,
		physicalTraits: extra.physicalTraits ?? [],
		wardrobe: extra.wardrobe ?? [],
		relationshipNotes: extra.relationshipNotes ?? [],
		mustKeep: extra.mustKeep ?? [],
	};
}

export function buildFallbackBible(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
}): ProjectBibleResult {
	const { prompt, storyboardScenes } = params;
	const source = `${prompt}\n${storyboardScenes.map((scene) => scene.brief).join("\n")}`;
	const cast: ProjectCharacterProfile[] = [];
	const usedIds = new Set<string>();

	if (/(grand-m[eè]re|grandmother|grand mother)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Grand-mere", "elder family member", usedIds, {
				ageApprox: "elderly",
				presentation: "woman",
				physicalTraits: ["aged face", "frail posture"],
				wardrobe: ["simple Roman family clothing"],
				mustKeep: ["elderly grandmother", "limited mobility"],
			}),
		);
	}
	if (/(p[eè]re|father|papa)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Pere", "father", usedIds, {
				ageApprox: "adult",
				presentation: "man",
				physicalTraits: ["Roman father", "protective posture"],
				wardrobe: ["Roman tunic", "simple household clothing"],
				mustKeep: ["same father across scenes"],
			}),
		);
	}
	if (/(m[eè]re|mother|maman)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Mere", "mother", usedIds, {
				ageApprox: "adult",
				presentation: "woman",
				physicalTraits: ["Roman mother", "warm but worried expression"],
				wardrobe: ["Roman stola", "simple household clothing"],
				mustKeep: ["same mother across scenes"],
			}),
		);
	}
	if (/(petite fille|young daughter|daughter|fille)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Petite fille", "young daughter", usedIds, {
				ageApprox: "child",
				presentation: "girl",
				physicalTraits: ["small child", "recognizable youthful face"],
				wardrobe: ["simple Roman child tunic"],
				mustKeep: ["same little girl across scenes"],
			}),
		);
	}
	if (/(grand fr[eè]re|older brother|brother|fils)/i.test(source)) {
		cast.push(
			buildHeuristicCharacter("Grand frere", "older brother / son", usedIds, {
				ageApprox: "teenager",
				presentation: "boy",
				physicalTraits: ["teenage boy", "same face and build across scenes"],
				wardrobe: ["simple Roman tunic"],
				mustKeep: ["same older brother across scenes"],
			}),
		);
	}

	const continuity: ProjectContinuityBible = {
		timeOfDay: detectTimeOfDay(source),
		weather: detectWeather(source),
		era: detectEra(source),
		locationContext:
			/(pompei|pompeii)/i.test(source)
				? "same Pompeii family escape during the eruption"
				: null,
		visualContinuityRules: [
			"keep the same principal characters recognizable across scenes",
			"preserve the same historical period cues across all scenes",
		],
		visualMotifs: ["family glances", "volcanic glow", "rising smoke"],
		destructionProgression: [
			"quiet dinner",
			"distant blast and tremor",
			"visible eruption and crowd panic",
			"fire and separation in the street",
			"city in flames seen from escape",
		],
		lightingProgression: [
			"warm indoor lamplight",
			"indoor lamplight disturbed by tremor",
			"night exterior with volcanic glow",
			"firelit ash-filled street",
			"red sky over the harbor and sea",
		],
		locations: [
			{
				id: "pompeii-dining-room",
				label: "Pompeii family dining room",
				kind: "interior",
				anchorDetails: ["oil lamps", "clay cups", "Roman household table"],
				mustKeep: ["same family home interior"],
			},
			{
				id: "pompeii-street",
				label: "Pompeii street outside the home",
				kind: "street",
				anchorDetails: ["stone street", "fleeing neighbors", "falling ash"],
				mustKeep: ["same district continuity"],
			},
			{
				id: "pompeii-harbor",
				label: "Pompeii harbor",
				kind: "harbor",
				anchorDetails: ["Roman boats", "burning skyline", "red sky"],
				mustKeep: ["same escape route to the sea"],
			},
		],
		sceneDirectives: [],
	};

	const lowerSource = source.toLowerCase();
	const matchCharacterIds = (scene: StoryboardSceneBrief) => {
		const sceneText = scene.brief.toLowerCase();
		return cast
			.filter((character) => {
				const role = character.role.toLowerCase();
				const label = character.label.toLowerCase();
				if (sceneText.includes(label)) return true;
				if (role.includes("father") && /(p[eè]re|father|papa)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("mother") && /(m[eè]re|mother|maman)/i.test(sceneText)) {
					return true;
				}
				if (
					role.includes("grandmother") &&
					/(grand-m[eè]re|grandmother)/i.test(sceneText)
				) {
					return true;
				}
				if (role.includes("daughter") && /(petite fille|daughter|fille)/i.test(sceneText)) {
					return true;
				}
				if (role.includes("brother") && /(grand fr[eè]re|brother|fils)/i.test(sceneText)) {
					return true;
				}
				return /(famille|family)/i.test(sceneText) && lowerSource.includes(label);
			})
			.map((character) => character.id);
	};

	return {
		cast,
		continuity: {
			...continuity,
			sceneDirectives: storyboardScenes.map((scene, index) => ({
				storyboardSceneId: scene.id ?? null,
				sceneOrder: index + 1,
				locationId: inferFallbackLocationId(scene),
				focusCharacterIds: matchCharacterIds(scene),
				composition:
					index === 0
						? "whole family grouped together in one warm frame"
						: index === storyboardScenes.length - 1
							? "surviving family grouped together facing the burning city"
							: null,
				emotionalState: inferFallbackEmotionalState(scene),
				relationshipDynamic: inferFallbackRelationshipDynamic(scene),
				requiredContinuity: index === 0 ? ["same family before the disaster"] : [],
				environmentalCarryover: inferFallbackEnvironmentalCarryover(scene),
				excludedElements: inferFallbackExcludedElements(scene),
			})),
		},
		storyboardScenes: storyboardScenes.map((scene) => ({
			...scene,
			characterIds: matchCharacterIds(scene),
		})),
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
}): { systemPrompt: string; userPrompt: string } {
	const sceneLines = formatStoryboardSceneLines(params.storyboardScenes);

	return {
		systemPrompt: `You build the global production bible for short-form video generation.
Return strict JSON only with this shape:
{
  "cast": [
    {
      "id": "stable uuid-like slug or short id",
      "label": "short visible label",
      "role": "story role",
      "ageApprox": "short phrase or null",
      "presentation": "short phrase or null",
      "physicalTraits": ["max 4 short visual traits"],
      "wardrobe": ["max 4 short wardrobe cues"],
      "relationshipNotes": ["max 4 short relationship facts"],
      "mustKeep": ["max 5 short non-negotiable continuity cues"]
    }
  ],
  "continuity": {
    "timeOfDay": "single concise phrase or null",
    "weather": "single concise phrase or null",
    "era": "single concise phrase or null",
    "locationContext": "single concise phrase or null",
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
- Prioritize recurring human characters over one-off extras.
- Keep cast small and useful. Usually 1 to 6 characters max.
- Infer global continuity such as time of day, weather, era, and shared location context whenever the prompt strongly implies them.
- Infer persistent reusable locations when useful.
- If the story strongly implies dinner at night, keep it night unless the storyboard explicitly changes time.
- Write concise values in ${params.language === "fr" ? "French" : "English"}.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

SETTINGS:
- language=${params.language}
- template=${params.template}
- tone=${params.tone}
- visualStyle=${params.visualStyle}
- centralCharacterPreset=${params.character}

STORYBOARD:
${sceneLines}`,
	};
}

export function buildSceneDirectivePrompt(params: {
	prompt: string;
	storyboardScenes: StoryboardSceneBrief[];
	language: ProjectLanguage;
	cast: ProjectCharacterProfile[];
	continuity: ProjectContinuityBible | null;
}): { systemPrompt: string; userPrompt: string } {
	const castLines =
		params.cast.length > 0
			? params.cast
					.map(
						(character) =>
							`- ${character.id}: ${character.label} (${character.role}) | traits=${character.physicalTraits.join("; ") || "none"} | mustKeep=${character.mustKeep.join("; ") || "none"}`,
					)
					.join("\n")
			: "- none";

	const locationLines =
		params.continuity?.locations.length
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
      "characterIds": ["cast ids that are present or emotionally central in the scene"],
      "locationId": "one location id from the provided locations, or null if none fits",
      "composition": "short staging note or null",
      "emotionalState": "short scene emotion phrase or null",
      "relationshipDynamic": "short relationship dynamic or null",
      "requiredContinuity": ["max 4 short must-carry continuity elements"],
      "environmentalCarryover": ["max 4 short environmental elements visible in scene"],
      "excludedElements": ["max 4 short things that should not appear yet or anymore"]
    }
  ]
}

Rules:
- Use only the provided cast ids when filling characterIds.
- Use only the provided location ids when filling locationId.
- Never leave characterIds empty if a recurring cast character is clearly present or emotionally central in the storyboard beat.
- If a scene centers on background passengers only and no recurring cast member matters, characterIds may be empty.
- Excluded elements should be concrete and scene-specific, not vague opposites like "darkness" when the story is at night.
- Prefer specific narrative exclusions such as "panic not yet visible", "lifeboat not yet present", or an absent character id/label.
- Write concise values in ${params.language === "fr" ? "French" : "English"}.
- Avoid prose outside JSON.`,
		userPrompt: `PROJECT PROMPT:
${params.prompt}

GLOBAL CAST:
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
