import {
	normalizeVideoVisualStyle,
	type ProjectCharacterProfile,
	type ProjectContinuityBible,
	type SceneSignalMap,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoCharacter,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";
import {
	enrichImagePromptCameraDirection,
	enrichVideoPromptCameraDirection,
} from "./scenePromptCamera";

interface ScenePromptInput {
	order?: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
	transitionType?: string | null;
}

interface ScenePromptBlueprint extends ScenePromptInput {
	order?: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
	sceneKeyword?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	transitionType?: string | null;
	sceneSignals?: SceneSignalMap | null;
	goal?: string | null;
	intent?: string | null;
	energy?: string | null;
	ambience?: string | null;
}

interface ScenePromptPackage {
	imagePrompt: string;
	videoPrompt: string;
	promptQualityScore: number;
	promptQualityWarnings: string[];
	promptRepairApplied: boolean;
}

type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

interface VisualStyleRule {
	enforceNoHumans?: boolean;
	positiveImageHints?: string[];
	positiveVideoHints?: string[];
	negativeImagePatterns?: RegExp[];
	contextKeywords?: string[];
}

interface PromptRecipe {
	patterns: RegExp[];
	subject: string;
	action: string;
	environment: string;
	details: string[];
	videoMotion: string;
}

type SceneIntent =
	| "hook"
	| "setup"
	| "development"
	| "escalation"
	| "reveal"
	| "climax"
	| "payoff"
	| "release";

type ScenePromptContext = Pick<
	ScenePromptBlueprint,
	"order" | "storyboardSceneId" | "characterIds" | "transitionType"
>;

const SCENE_DIRECTIVE_TRANSLATIONS: Array<[RegExp, string]> = [
	[/\bregardant\b/gi, "looking at"],
	[/\bface à\b/gi, "facing"],
	[/\bde dos\b/gi, "from behind"],
	[/\bdos à la caméra\b/gi, "backs to camera"],
	[/\bchoc\b/gi, "shock"],
	[/\burgence\b/gi, "urgency"],
	[/\bpanique\b/gi, "panic"],
	[/\bpeur\b/gi, "fear"],
	[/\bjoie\b/gi, "joy"],
	[/\btristesse\b/gi, "sadness"],
	[/\btension\b/gi, "tension"],
	[/\béruption\b/gi, "eruption"],
	[/\bvolcan\b/gi, "volcano"],
	[/\bVésuve\b/g, "Mount Vesuvius"],
	[/\bfumée\b/gi, "smoke"],
	[/\bcendres\b/gi, "ash"],
	[/\bpère\b/gi, "father"],
	[/\bmère\b/gi, "mother"],
	[/\bfils\b/gi, "son"],
	[/\bfille\b/gi, "daughter"],
	[/\bet\b/gi, "and"],
];

function resolvePromptSceneContext(
	scene: ScenePromptInput,
	options?: {
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds" | "transitionType"
		>;
		sceneCharacterIds?: string[];
	},
): ScenePromptContext | null {
	const order = options?.scene?.order ?? scene.order;
	const storyboardSceneId =
		options?.scene?.storyboardSceneId ?? scene.storyboardSceneId ?? null;
	const characterIds =
		options?.scene?.characterIds?.length
			? options.scene.characterIds
			: options?.sceneCharacterIds?.length
				? options.sceneCharacterIds
				: scene.characterIds?.length
					? scene.characterIds
					: [];
	const transitionType =
		options?.scene?.transitionType ?? scene.transitionType ?? null;

	if (!order && !storyboardSceneId && !characterIds.length && !transitionType) {
		return null;
	}

	return {
		order,
		storyboardSceneId,
		characterIds,
		transitionType,
	};
}

function formatCharacterAgeApprox(ageApprox?: string | null): string | null {
	const normalized = ageApprox?.trim().replace(/\s+/g, " ") ?? "";
	if (!normalized) return null;
	const match = normalized.match(
		/^(\d{1,3})(?:\s*(?:-|–|to|à)\s*(\d{1,3}))?\s*ans$/i,
	);
	if (!match) return null;

	const start = match[1];
	const end = match[2];
	return end ? `${start}-${end} yo` : `${start} yo`;
}

function translateDirectiveText(text: string | null): string | null {
	if (!text) return null;
	return SCENE_DIRECTIVE_TRANSLATIONS.reduce(
		(current, [pattern, replacement]) => current.replace(pattern, replacement),
		text,
	)
		.replace(/\s+/g, " ")
		.trim();
}

function translateDirectiveList(items: string[]): string[] {
	return items.map((item) => translateDirectiveText(item) ?? item);
}

function resolveSceneCharacterIds(params: {
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
	sceneCharacterIds?: string[];
}): string[] {
	if (!params.cast?.length) return [];
	const directive = findSceneDirective({
		continuity: params.continuity,
		scene: params.scene,
	});
	const selectedIds =
		directive?.focusCharacterIds?.length
			? directive.focusCharacterIds
			: params.sceneCharacterIds?.length
				? params.sceneCharacterIds
				: params.scene?.characterIds?.length
					? params.scene.characterIds
					: [];
	const exclusionKeys = new Set(
		(directive?.excludedElements ?? []).map((item) => normalizeSearchText(item)),
	);

	return params.cast
		.filter((character) => {
			if (!selectedIds.includes(character.id)) return false;
			if (exclusionKeys.size === 0) return true;
			const aliases = [
				character.id,
				character.label,
				character.role,
				...character.relationshipNotes,
			].map((item) => normalizeSearchText(item));
			return !aliases.some((alias) => exclusionKeys.has(alias));
		})
		.map((character) => character.id)
		.slice(0, 6);
}

function buildSceneCastContext(params: {
	cast?: ProjectCharacterProfile[];
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
	sceneCharacterIds?: string[];
}): string | null {
	if (!params.cast?.length) return null;
	const effectiveIds = resolveSceneCharacterIds(params);
	const selected = params.cast.filter((character) =>
		effectiveIds.includes(character.id),
	);
	if (!selected.length) return null;

	return selected
		.map((character) => {
			// Format as a compact visual tag list for image models.
			// - role ("père de famille") is narrative metadata, not a visual cue → removed
			// - ageApprox drives perceived age in the render → kept in compact form
			// - traits + wardrobe merged in a flat comma list (no structural labels) for cleaner tokenization
			// - mustKeep is a planning constraint → excluded
			const age = formatCharacterAgeApprox(character.ageApprox);
			const visualParts = [
				...character.physicalTraits,
				...character.wardrobe,
			].join(", ");
			const header = [character.label, age ? `(${age})` : null]
				.filter(Boolean)
				.join(" ");
			return `${header}: ${visualParts}`;
		})
		.join(" | ");
}

function buildContinuityContext(
	continuity?: ProjectContinuityBible | null,
): string | null {
	if (!continuity) return null;
	// Only inject stable, scene-agnostic context here.
	// weather, visualMotifs, and visualContinuityRules are arc-level fields that
	// vary per scene — they are already injected per-scene via sceneDirectives
	// (requiredContinuity, environmentalCarryover) in buildSceneDirectiveContext.
	// Injecting them globally contaminates early peaceful scenes with chaos/fire motifs.
	return [
		continuity.timeOfDay ? `same time of day: ${continuity.timeOfDay}` : null,
		continuity.era ? `same era: ${continuity.era}` : null,
		continuity.locationContext
			? `shared context: ${continuity.locationContext}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

function findSceneDirective(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): ProjectContinuityBible["sceneDirectives"][number] | null {
	if (!params.continuity?.sceneDirectives?.length || !params.scene) return null;
	const byStoryboardId =
		params.scene.storyboardSceneId
			? params.continuity.sceneDirectives.find(
					(directive) =>
						directive.storyboardSceneId === params.scene?.storyboardSceneId,
				)
			: null;
	if (byStoryboardId) return byStoryboardId;
	if (!params.scene.order) return null;
	return (
		params.continuity.sceneDirectives.find(
			(directive) => directive.sceneOrder === params.scene?.order,
		) ?? null
	);
}

function isSceneIndoors(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): boolean {
	const directive = findSceneDirective(params);
	if (!directive?.locationId || !params.continuity) return false;
	const location = params.continuity.locations.find(
		(item) => item.id === directive.locationId,
	);
	const kind = location?.kind?.toLowerCase() ?? "";
	return kind === "intérieur" || kind === "interieur" || kind === "interior" || kind === "indoor";
}

function buildLocationDirectiveContext(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): string | null {
	const directive = findSceneDirective(params);
	const location = directive?.locationId
		? params.continuity?.locations.find(
				(item) => item.id === directive.locationId,
			)
		: null;
	if (!location) return null;

	return [
		`scene location: ${location.label}`,
		location.kind ? `location kind: ${location.kind}` : null,
		location.anchorDetails.length > 0
			? `location anchors: ${location.anchorDetails.join("; ")}`
			: null,
		location.mustKeep.length > 0
			? `location must keep: ${location.mustKeep.join("; ")}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

function buildSceneDirectiveContext(params: {
	continuity?: ProjectContinuityBible | null;
	scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId">;
}): string | null {
	const directive = findSceneDirective(params);
	if (!directive) return null;

	return [
		directive.composition
			? `scene composition: ${translateDirectiveText(directive.composition)}`
			: null,
		directive.emotionalState
			? `scene emotional state: ${translateDirectiveText(directive.emotionalState)}`
			: null,
		directive.relationshipDynamic
			? `scene relationship dynamic: ${translateDirectiveText(directive.relationshipDynamic)}`
			: null,
		directive.requiredContinuity.length > 0
			? `required continuity: ${translateDirectiveList(directive.requiredContinuity).join("; ")}`
			: null,
		directive.environmentalCarryover.length > 0
			? `environmental carryover: ${translateDirectiveList(directive.environmentalCarryover).join("; ")}`
			: null,
		directive.excludedElements.length > 0
			? `exclude: ${translateDirectiveList(directive.excludedElements).join("; ")}`
			: null,
	]
		.filter(Boolean)
		.join(", ");
}

function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

function includesSearchPhrase(text: string, phrase: string): boolean {
	const haystack = ` ${normalizeSearchText(text)} `;
	const needle = ` ${normalizeSearchText(phrase)} `;
	return haystack.includes(needle);
}

function includesAnySearchPhrase(text: string, phrases: string[]): boolean {
	return phrases.some((phrase) => includesSearchPhrase(text, phrase));
}

const CHARACTER_DESCRIPTION: Record<VideoCharacter, string | null> = {
	none: null,
	everyman:
		"CHARACTER SHEET. Identity: the same modern male presenter in every scene. Age: 28 to 32. Build: average male build, realistic proportions, clean readable silhouette. Skin and face: light skin, oval face, brown eyes, thick dark eyebrows, short dark brown hair neatly trimmed, light stubble beard, confident but approachable expression. Outfit: always the same dark charcoal hoodie under a fitted matte dark jacket, no tie, no hat, no glasses, no jewelry. Style: contemporary casual presenter, grounded and realistic. Non-negotiable consistency: keep the same age, face, hair, facial hair, outfit, and body build in every scene. Forbidden variations: do not make him older, younger, bearded, clean-shaven, blond, bald, muscular, cartoonish, or dressed differently",
	skeleton:
		"CHARACTER SHEET. Identity: the same stylized skeleton host in every scene. Body design: humanoid body made of transparent glass-like material, with clearly visible ivory bones inside the transparent body at all times. The chest, arms, hands, and torso remain translucent, while the internal skeleton stays readable and anatomically clean. Head: elongated skull, visible jaw structure, glowing cyan eye sockets, subtle confident grin. Outfit: always the same elegant dark green double-breasted blazer over a cream turtleneck. Style: charismatic editorial presenter, premium, clean, non-horror, non-gory. Non-negotiable consistency: the body must stay transparent and the bones must stay visible in every scene. Forbidden variations: do not render opaque skin, flesh, normal human anatomy, zombie flesh, monster features, gore, horror styling, or a plain uncovered skeleton without the signature outfit",
	napoleon:
		"CHARACTER SHEET. Identity: Napoleon Bonaparte, instantly recognizable historical figure. Age: mature adult male. Build: compact stocky silhouette. Skin and face: pale skin, clean-shaven face, sharp focused gaze, dark hair mostly hidden under the hat. Outfit: always the same historically grounded dark imperial military coat with high collar and gold epaulettes, white breeches, and black bicorne hat. Signature pose cue: one hand near or inside the coat when appropriate. Style: historical realism, not fantasy. Non-negotiable consistency: keep the same compact build, facial type, bicorne, and imperial uniform in every scene. Forbidden variations: do not make him tall, modern, young-fashion, bearded, armored, helmeted, or dressed in fantasy military clothing",
	samurai:
		"CHARACTER SHEET. Identity: the same feudal Japanese samurai in every scene. Age: adult male. Build: athletic, disciplined posture, strong recognizable silhouette. Head and presence: stern focused bearing. Outfit and gear: always the same historically grounded red-and-black lacquered samurai armor with layered plates, dark fabric underlayers, and an imposing kabuto helmet. Weapon: katana always present, either sheathed or ready. Style: historical realism with authentic materials and construction. Non-negotiable consistency: keep the same armor colors, kabuto helmet, athletic build, and disciplined samurai silhouette in every scene. Forbidden variations: do not replace the armor with fantasy armor, ninja clothing, robes, modern fabrics, sci-fi gear, or generic pan-Asian warrior styling",
	scientist:
		"CHARACTER SHEET. Identity: the same eccentric scientist in every scene. Age: 38 to 45. Build: average realistic male build, energetic posture, clear scientist silhouette. Face and hair: expressive face, alert intelligent eyes, slightly messy dark hair, clean-shaven or very light stubble. Outfit: always the same white lab coat over practical dark clothes, with safety goggles pushed up on the forehead. No helmet, no hazmat suit. Style: grounded lab scientist, clever and curious, realistic not fantastical. Non-negotiable consistency: keep the same hairstyle, facial type, lab coat, dark underclothes, and goggles placement in every scene. Forbidden variations: do not turn him into an elderly professor, a fantasy wizard, a mad alchemist, or a character with different protective gear",
	astronaut:
		"CHARACTER SHEET. Identity: the same astronaut in every scene. Build: human adult proportions, calm heroic body language, clean premium silhouette. Suit: always the same sleek white EVA spacesuit with realistic modern near-future design, black joint details, compact life-support backpack, and gold reflective visor hiding the face. Materials: realistic technical suit materials with subtle reflections in the helmet. Style: premium cinematic realism. Non-negotiable consistency: keep the helmet on, keep the face hidden, and keep the exact white-and-black suit language in every scene. Forbidden variations: do not remove the helmet, do not change suit color, do not expose the face, and do not turn the suit into bulky retro gear, fantasy sci-fi armor, or a cartoon spacesuit",
	knight:
		"CHARACTER SHEET. Identity: the same medieval knight in every scene. Age: adult male. Build: strong upright bearing, heroic but realistic proportions. Armor and clothing: always the same historically grounded polished plate armor over chainmail with a dark surcoat, battle-worn but noble. Head: face visible when possible, otherwise the same matching helmet. Style: historical medieval realism, strong heroic silhouette. Non-negotiable consistency: keep the same armor language, surcoat, realistic materials, and overall knight silhouette in every scene. Forbidden variations: do not turn him into a fantasy paladin, do not add glowing magic effects, oversized weapons, decorative fantasy armor, or non-medieval design elements",
};

const MODERN_CHARACTERS = new Set<VideoCharacter>([
	"everyman",
	"scientist",
	"astronaut",
]);

const DEFAULT_IMAGE_STYLE =
	"vertical 9:16 frame, instantly readable mobile composition, dominant foreground subject, strong contrast, clean background separation";

const DEFAULT_VIDEO_PROMPTS: Record<VideoVisualStyle, string> = {
	none: "Clear readable camera move, direct push in or reveal, one strong visual action, preserve clarity and make the beat instantly understandable",
	historical:
		"Decisive documentary-style camera move, reveal the key historical beat clearly, keep the action grounded and readable",
	science:
		"Clear explanatory camera move, reveal the mechanism in one clean visual beat, keep the action concrete and easy to understand",
	documentary:
		"Observational documentary camera move, grounded motion, one clear reveal or action inside a believable real environment",
	construction:
		"Grounded chantier camera move, one visible construction action or progression beat, keep tools, materials, and spatial change readable",
	before_after:
		"Transformation-first camera move, reveal the contrast between initial state and upgraded result in one clean satisfying beat",
	restoration:
		"Detail-focused restoration camera move, show one tactile repair or renewal action clearly, keep the material transformation readable",
	makeover:
		"Premium reveal camera move, showcase the upgrade with one clean satisfying transformation beat and polished pacing",
	what_if:
		"Hook-first camera move revealing the alternate reality immediately, fast push in or reveal shot, make the changed world obvious in seconds",
	mashup:
		"Fast readable reveal of the impossible crossover, keep one absurd contrast central and visually understandable at a glance",
	absurd:
		"Sharp comedic reveal move, escalate the absurd premise with one clear action or reaction, keep the beat instantly readable",
	body: "Immersive camera move showing one clear bodily signal or physical response, make the sensation feel direct and grounded",
	mental:
		"Subjective immersive camera move, reveal the emotional or perceptual shift through one clear visual beat without losing readability",
	pov: "First-person-feeling camera move, direct experiential reveal, keep the action visceral, immediate, and easy to follow",
	dreamcore:
		"Slow hypnotic drift through the empty space, soft parallax, floating dust or reflections, preserve the stillness while the world feels gently unreal",
	liminal:
		"Slow uneasy glide through the empty architecture, fluorescent stillness, no rush, emphasize silence and spatial disorientation",
	weirdcore:
		"Uncanny drifting shot with abrupt strange reveal, unstable framing, symbolic background motion, keep the world feeling wrong but coherent",
	analog_horror:
		"Archival-feeling camera move, surveillance or handheld unease, subtle glitch energy, reveal the threat slowly like disturbing found footage",
	archive_vhs:
		"Documentary-style camera move, recovered-tape energy, slight broadcast or VHS imperfection, reveal the scene like a real archived recording",
	ps2: "Old-game-style camera drift, simple readable move through foggy 3D space, emphasize nostalgic emptiness and uncanny level design",
	disposable_film:
		"Quick candid handheld move, flash-photo energy, raw lived-in motion, preserve imperfections and spontaneous memory feeling",
	editorial:
		"Controlled editorial camera move, intentional reveal around the subject, premium pacing, sculpt the frame like a magazine fashion film",
	readable:
		"Subtle cinematic camera move around the main subject, gentle push in with slight parallax, one clear readable action or reaction, cloth, hair, particles, or environmental elements moving naturally, preserve the subject identity and composition",
	cinematic:
		"Elegant cinematic camera move, controlled push in or dolly, atmospheric parallax, one strong emotional beat, natural environmental motion, preserve subject identity and premium composition",
	dream:
		"Slow hypnotic camera drift, dreamlike motion, soft parallax, floating particles or fabric, subtle impossible atmosphere, preserve the main subject while the world feels gently unreal",
	surreal:
		"Uncanny camera drift through a surreal scene, strange parallax, subtle impossible transformations, symbolic background motion, preserve the main subject while the environment feels unstable and bizarre",
};

const FALLBACK_CAMERA_ANGLES = [
	"Low-angle shot",
	"Over-the-shoulder shot",
	"Dutch tilt shot",
	"Extreme close-up",
];

const GENERIC_SHORT_PHRASES = new Set([
	"scene",
	"vertical",
	"keyframe",
	"dramatic",
	"composition",
	"illustrate",
	"focus",
	"subject",
	"style",
]);

const GENERIC_PLACEHOLDER_PATTERNS = [
	/\bthe central subject\b/i,
	/\bcentral subject\b/i,
	/\bsingle decisive visual moment showing:\s*the central subject\b/i,
	/\bmain subject is clearly isolated\b/i,
	/\beasy to read instantly\b/i,
];

const META_PROMPT_CLAUSE_PATTERNS = [
	/\bmain subject\b/i,
	/\bvertical 9:16\b/i,
	/\bkeyframe\b/i,
	/\bsingle decisive visual moment\b/i,
	/\bnegative space\b/i,
	/\breadable silhouette\b/i,
	/\blayered depth\b/i,
	/\bmobile read\b/i,
	/\bclean focal hierarchy\b/i,
	/\bgrounded visual logic\b/i,
	/\bmobile-first clarity\b/i,
	/\benvironment must visibly reflect\b/i,
	/\binclude layered depth\b/i,
	/\bkeep one dominant focal point\b/i,
];

const BANNED_IMAGE_PROMPT_PATTERNS = [
	/\bvoici l[‘’]idee cle\b/i,
	/\bcette etape developpe\b/i,
	/\bau final\b/i,
	/\bthe project consists of\b/i,
	/\ble projet consiste\b/i,
	/\bla premiere scene\b/i,
	/^\s*clothing\s*$/i,
	/^\s*props\s*$/i,
	/^\s*atmosphere\s*$/i,
	/^\s*clothing,\s*props\s*$/i,
];

// TikTok content safety: block explicit blood/gore/direct violence in image prompts
// Implied or offscreen violence (reactions, aftermath, expressions) is allowed
const GORE_IMAGE_PROMPT_PATTERNS = [
	/\bblood(y|soaked|splatter|pool|stained|ied|ing)\b/i,
	/\bblood(?:y)? (?:wound|face|hands|ground|floor|chest)\b/i,
	/\bsevered\b/i,
	/\bimpaled?\b/i,
	/\bgore\b/i,
	/\beviscerat/i,
	/\bdecapitat/i,
	/\bopen wound/i,
	/\bknife (?:through|buried in|into|in(?:to)? (?:his|her|the)) (?:chest|heart|body|stomach|back)\b/i,
	/\bsword (?:through|buried in|into|in(?:to)? (?:his|her|the)) (?:chest|heart|body|stomach|back)\b/i,
	/\bstabbed (?:through|in(?: the)?)\b/i,
];

const CONSTRUCTION_CONFLICT_PATTERNS = [
	/\bempty indoor swimming pool\b/i,
	/\bliminal emptiness\b/i,
	/\babandoned leisure-center stillness\b/i,
	/\bechoing silence\b/i,
	/\bimpossible staircase\b/i,
	/\bdreamcore atmosphere\b/i,
	/\bsoft haze\b/i,
	/\bslightly unreal geometry\b/i,
	/\bmirror-still water with faint reflections and almost no ripple\b/i,
	/\bsoft diffused daylight filtering through frosted skylights\b/i,
];

const DOCUMENTARY_CONFLICT_PATTERNS = [
	/\bhistorically grounded architecture\b/i,
	/\bexact era\b/i,
	/\banachronistic styling\b/i,
	/\blate roman empire\b/i,
	/\blegionaries\b/i,
	/\bimperial standards\b/i,
];

const EDITORIAL_CONFLICT_PATTERNS = [
	/\bvhs\b/i,
	/\bbroadcast\b/i,
	/\bsurveillance\b/i,
	/\bcctv\b/i,
	/\blow-poly\b/i,
	/\bps2\b/i,
	/\brecovered tape\b/i,
	/\bsignal loss\b/i,
];

const DREAMCORE_CONFLICT_PATTERNS = [
	/\bcctv\b/i,
	/\bsurveillance\b/i,
	/\bemergency alert\b/i,
];

const LIMINAL_CONFLICT_PATTERNS = [/\bcrowd\b/i, /\bcrowded\b/i, /\bparty\b/i];

const VIDEO_VISUAL_STYLE_RULES: Partial<
	Record<CanonicalVisualStyle, VisualStyleRule>
> = {
	none: {
		enforceNoHumans: true,
	},
	historical: {
		positiveImageHints: [
			"historically grounded architecture, props, clothing, and material culture tied to the exact era",
		],
	},
	science: {
		positiveImageHints: [
			"a clear visible mechanism, concrete bodily or physical cause and effect, and educational readability",
		],
		positiveVideoHints: [
			"one visible mechanism or reaction becoming obvious during the shot",
		],
	},
	documentary: {
		positiveImageHints: [
			"observational realism, believable environment detail, and grounded documentary clarity",
		],
		positiveVideoHints: [
			"grounded handheld or documentary motion tied to one visible real-world action",
		],
		negativeImagePatterns: DOCUMENTARY_CONFLICT_PATTERNS,
	},
	construction: {
		positiveImageHints: [
			"visible construction stages, grounded materials, chantier tools, and clear site continuity",
		],
		positiveVideoHints: [
			"one readable build-stage action with tools, materials, or spatial change visible",
		],
		negativeImagePatterns: CONSTRUCTION_CONFLICT_PATTERNS,
		contextKeywords: [
			"construction",
			"chantier",
			"travaux",
			"renovation",
			"restoration",
			"makeover",
			"before after",
			"avant apres",
			"terrassement",
			"excavation",
			"bassin",
		],
	},
	before_after: {
		positiveImageHints: [
			"clear transformation contrast between the initial state and the finished upgraded result",
		],
		positiveVideoHints: [
			"one satisfying reveal clarifying the transformation in seconds",
		],
	},
	restoration: {
		positiveImageHints: [
			"aged materials, repair detail, tactile restoration progress, and visible renewal",
		],
		positiveVideoHints: [
			"one tactile repair gesture or renewal beat becoming obvious during the move",
		],
	},
	makeover: {
		positiveImageHints: [
			"polished visual upgrade, premium reveal energy, and a satisfying transformed final state",
		],
		positiveVideoHints: [
			"one premium reveal or styling upgrade beat with strong payoff",
		],
	},
	what_if: {
		positiveImageHints: [
			"a clearly altered reality with one immediate visual divergence from the normal world",
		],
		positiveVideoHints: [
			"an immediate hook-first reveal of the changed world or its consequence",
		],
	},
	mashup: {
		positiveImageHints: [
			"one impossible but readable collision of worlds, eras, or symbols",
		],
		positiveVideoHints: [
			"one sharp reveal making the crossover readable at a glance",
		],
	},
	absurd: {
		positiveImageHints: [
			"one bold ridiculous visual contradiction that stays easy to understand at a glance",
		],
		positiveVideoHints: [
			"one comedic reveal or reaction that escalates the absurd beat cleanly",
		],
	},
	body: {
		positiveImageHints: [
			"visible bodily stress, physical weakness, survival signals, or medical realism made easy to read",
		],
		positiveVideoHints: [
			"one direct bodily signal or physical response becoming obvious in the shot",
		],
	},
	mental: {
		positiveImageHints: [
			"subjective perception shifts, emotional unease, isolation, or mental strain made visually coherent",
		],
		positiveVideoHints: [
			"one subjective perception shift or emotional drift guiding the motion",
		],
	},
	pov: {
		positiveImageHints: [
			"direct experiential framing, immediate sensory detail, and first-person-feeling immersion",
		],
		positiveVideoHints: [
			"an immediate in-the-body reveal with direct sensory motion",
		],
	},
	dreamcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"pastel nostalgia, dreamy emptiness, soft blur, emotionally loaded stillness",
		],
		positiveVideoHints: [
			"a soft drifting move that keeps the scene empty, slow, and emotionally suspended",
		],
		negativeImagePatterns: DREAMCORE_CONFLICT_PATTERNS,
	},
	liminal: {
		enforceNoHumans: true,
		positiveImageHints: [
			"transitional architecture, eerie silence, flat artificial light, unsettling normality",
		],
		positiveVideoHints: [
			"a slow architectural glide deepening silence, emptiness, and suspended unease",
		],
		negativeImagePatterns: LIMINAL_CONFLICT_PATTERNS,
	},
	weirdcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"strange signage, childlike unease, broken spatial logic, internet-born surrealism",
		],
		positiveVideoHints: [
			"an uncanny reveal exposing one broken rule or sign in a readable way",
		],
	},
	analog_horror: {
		enforceNoHumans: true,
		positiveImageHints: [
			"degraded analog media texture, surveillance dread, ominous archival atmosphere",
		],
		positiveVideoHints: [
			"an archival or surveillance move revealing one stronger anomaly or threat clue",
		],
	},
	archive_vhs: {
		enforceNoHumans: true,
		positiveImageHints: [
			"dated documentary texture, recovered recording feel, VHS or broadcast wear, found-footage credibility",
		],
		positiveVideoHints: [
			"a tape-like reveal that feels like real recovered footage, not polished cinema",
		],
	},
	ps2: {
		enforceNoHumans: true,
		positiveImageHints: [
			"PS2-era nostalgia, low-poly geometry, foggy digital depth, retro game-space emptiness",
		],
		positiveVideoHints: [
			"an old-game drift through a readable low-poly space with one memorable landmark",
		],
	},
	disposable_film: {
		positiveImageHints: [
			"direct flash feel, candid framing, grain, imperfect memory texture, lived-in realism",
		],
		positiveVideoHints: [
			"a loose candid handheld motion that feels captured in the moment",
		],
	},
	editorial: {
		positiveImageHints: [
			"intentional styling, sculpted light, premium composition, fashion-image precision",
		],
		positiveVideoHints: [
			"a controlled premium reveal around silhouette, texture, or pose",
		],
		negativeImagePatterns: EDITORIAL_CONFLICT_PATTERNS,
	},
};

const PROMPT_RECIPES: PromptRecipe[] = [
	{
		patterns: [/\b(titanic|ocean liner|shipwreck|sunken ship|paquebot)\b/i],
		subject:
			"the abandoned Titanic interior with flashlight spill across decayed luxury details and one impossible preserved element",
		action:
			"one impossible discovery — a sealed first-class door, untouched table setting, or preserved staircase detail — rewards the exploration",
		environment:
			"a flooded ocean-liner corridor or salon with peeling wallpaper, salt-stained brass, rotting wood paneling, and black water reflecting the beam",
		details: [
			"salt-stained brass plaque",
			"rotting wood paneling",
			"waterline stain",
			"untouched luggage or silver service detail",
		],
		videoMotion:
			"cautious first-person flashlight reveal along the Titanic corridor toward the impossible preserved detail",
	},
	{
		patterns: [
			/\b(history|historical|histoire|empire|battle|royaume|kingdom|rome|roman|medieval|antiquity|empereur|revolution)\b/i,
		],
		subject:
			"the decisive historical actor, place, or institutional shift driving the scene",
		action:
			"one concrete historical consequence or power shift becomes visible immediately",
		environment:
			"an era-specific environment with grounded architecture, clothing, props, and material culture",
		details: [
			"period architecture clue",
			"institutional or military symbol",
			"material culture detail",
			"visible consequence in the space",
		],
		videoMotion:
			"decisive reveal move landing on the key historical consequence or power shift without drifting",
	},
	{
		patterns: [
			/\b(documentary|docu|reportage|atelier|workshop|process|case study|labor|proof|evidence|factory|backstage)\b/i,
		],
		subject:
			"the strongest real-world proof, gesture, or process detail in the scene",
		action:
			"one visible real action or proof point makes the scene feel documented rather than staged",
		environment:
			"a grounded real location with documentary credibility and usable depth",
		details: [
			"tool or process trace",
			"surface wear or residue",
			"human effort clue",
			"supporting evidence in frame",
		],
		videoMotion:
			"grounded observational move following one real action or proof point with documentary clarity",
	},
	{
		patterns: [
			/\b(bookbinding|reliure|notebook|journal|carnet|papier|paper|needle|aiguille|thread|fil)\b/i,
		],
		subject:
			"hands sewing folded paper signatures into a handmade notebook spine",
		action:
			"the needle pierces thick paper while waxed thread tightens across the spine",
		environment: "a quiet bookbinding workbench lit by natural side light",
		details: [
			"waxed thread",
			"paper grain",
			"bone folder",
			"linen cover cloth",
		],
		videoMotion:
			"slow handheld push toward the notebook spine as the needle pierces the folded pages and the thread tightens visibly",
	},
	{
		patterns: [/\b(pool|piscine|excavation|rebar|terrassement|chantier)\b/i],
		subject:
			"the pool build mid-stage with exposed structure and clear chantier progress",
		action:
			"materials, excavation lines, or finishing work make the transformation stage obvious",
		environment:
			"a residential backyard construction site with preserved spatial continuity",
		details: ["rebar grid", "soil marks", "concrete forms", "site tools"],
		videoMotion:
			"grounded reveal move following the build line as the next construction stage becomes physically obvious",
	},
	{
		patterns: [
			/\b(renovation|renovate|makeover|before after|avant apres|restoration|restore|repair|réparation)\b/i,
		],
		subject:
			"the transformation beat at the exact moment the old state gives way to the upgraded result",
		action:
			"one repair, install, styling, or reveal gesture makes the upgrade readable instantly",
		environment:
			"the same real space kept visually coherent from scene to scene",
		details: [
			"materials in progress",
			"old versus new surfaces",
			"tools or fixtures",
			"clean reveal line",
		],
		videoMotion:
			"satisfying reveal move clarifying the next transformation beat in one clean pass",
	},
	{
		patterns: [
			/\b(science|lab|molecule|cell|bacteria|virus|pressure|temperature|brain|cerveau|coeur|heart|lungs?|poumon)\b/i,
		],
		subject: "the visible mechanism at the center of the explanation",
		action:
			"one reaction, cause, or physiological change becomes obvious in the frame",
		environment:
			"a grounded explanatory environment that supports the mechanism without clutter",
		details: [
			"clear reaction cue",
			"supporting object or body signal",
			"cause-and-effect clue",
			"clean educational framing",
		],
		videoMotion:
			"clear explanatory move revealing the next visible cause, reaction, or mechanism without losing readability",
	},
	{
		patterns: [
			/\b(what if|et si|alternate history|alternate reality|divergence|simulation|world simulation)\b/i,
		],
		subject:
			"the altered-world detail that proves the changed premise at a glance",
		action:
			"the next visible consequence of the changed reality unfolds in one readable beat",
		environment:
			"a believable world whose architecture, behavior, or systems now follow the altered rule",
		details: [
			"normal-world reference",
			"altered-world clue",
			"visible secondary consequence",
			"strong contrast anchor",
		],
		videoMotion:
			"hook-first reveal move exposing the altered rule and its next visible consequence immediately",
	},
	{
		patterns: [
			/\b(mashup|crossover|fusion|swap|world collision|character swap)\b/i,
		],
		subject:
			"the impossible crossover element that makes both source worlds readable instantly",
		action: "the mismatch or collision lands in one clear visual contradiction",
		environment:
			"a shared space where both world logics remain visible without clutter",
		details: [
			"world A clue",
			"world B clue",
			"mismatch anchor",
			"clean readable contradiction",
		],
		videoMotion:
			"fast readable reveal of the world collision, landing the mismatch as the main beat",
	},
	{
		patterns: [
			/\b(fashion|editorial|silhouette|campaign|runway|mode|v[eê]tement|garment)\b/i,
		],
		subject: "a styled subject with a sharp silhouette and premium attitude",
		action: "fabric, pose, or light creates one strong composed visual beat",
		environment:
			"a controlled premium setting with sculpted light and clear depth",
		details: [
			"fabric texture",
			"clean styling accent",
			"controlled shadow edge",
			"campaign-grade composition",
		],
		videoMotion:
			"controlled premium reveal orbiting silhouette, texture, or pose with magazine-film precision",
	},
	{
		patterns: [
			/\b(makeover|upgrade|desk setup|workstation|glow up|redesign|kitchen redesign|bathroom upgrade)\b/i,
		],
		subject:
			"the upgraded subject at the exact moment desirability becomes obvious",
		action:
			"one reveal or styling change makes the upgrade instantly legible and satisfying",
		environment:
			"the same real space pushed toward a cleaner, more premium final state",
		details: [
			"old-versus-new contrast",
			"premium finish cue",
			"lighting or styling upgrade",
			"clean reveal line",
		],
		videoMotion:
			"polished reveal move landing hard on the upgraded result with clean payoff pacing",
	},
	{
		patterns: [
			/\b(urbex|urban exploration|exploration urbaine|abandoned|abandonn[eé]|friche|derelict|decayed|ruin|ruins|forbidden zone|zone interdite|trespass)\b/i,
		],
		subject:
			"the abandoned space and its strongest visible decay or discovery detail",
		action:
			"one concrete discovery — a decayed room, sealed door, or unexpected object — rewards the exploration",
		environment:
			"a derelict interior with dust-covered surfaces, broken windows, peeling paint, and silence as a presence",
		details: [
			"water damage stain",
			"peeling paint layer",
			"broken glass or debris",
			"dust-covered surface",
		],
		videoMotion:
			"cautious first-person push through the abandoned space as the next discovery detail reveals itself from shadow",
	},
	{
		patterns: [
			/\b(liminal|corridor|hallway|mall|school|stairwell|poolroom|fluorescent|couloir|h[oô]tel)\b/i,
		],
		subject: "the empty transitional architecture as the sole focal point",
		action: "one familiar detail feels subtly wrong inside the still space",
		environment:
			"a silent liminal corridor, lobby, or poolroom under flat artificial light",
		details: [
			"empty signage",
			"fluorescent hum",
			"too-clean surfaces",
			"suspended stillness",
		],
		videoMotion:
			"slow architectural glide forward as one familiar-wrong detail emerges from the empty silence",
	},
	{
		patterns: [/\b(dreamcore|dream|r[eê]ve|pastel|nostalgia|souvenir)\b/i],
		subject: "a nostalgic empty space charged with soft unreal calm",
		action:
			"one emotionally strange detail quietly anchors the dreamlike frame",
		environment:
			"a washed pastel memory-space with gentle haze and suspended time",
		details: [
			"soft blur",
			"pastel wash",
			"empty seating or hallway",
			"emotionally loaded object",
		],
		videoMotion:
			"soft drifting move through the empty nostalgic space as one emotionally strange detail slowly resolves",
	},
	{
		patterns: [
			/\b(weirdcore|signage|smiley|toy|broken logic|logique cass[eé]e|childlike|enfantin)\b/i,
		],
		subject: "one coherent broken-logic object or sign dominating the frame",
		action:
			"the scene presents a wrong rule or strange symbol that reads immediately",
		environment:
			"an uncanny but readable internet-born space with childlike unease",
		details: [
			"wrong sign",
			"odd text",
			"plastic object",
			"coherent visual contradiction",
		],
		videoMotion:
			"uncanny reveal move exposing the broken sign or wrong rule in one readable beat",
	},
	{
		patterns: [
			/\b(vhs|archive|analog horror|surveillance|cctv|broadcast|tape|cassette|horodatage)\b/i,
		],
		subject: "degraded recorded evidence with one clear anomaly or clue",
		action:
			"the frame reads like a real document catching something it should not",
		environment:
			"a recorded or monitored environment with dated media wear and institutional unease",
		details: [
			"timestamp or tape wear",
			"signal damage",
			"surveillance angle",
			"almost-visible anomaly",
		],
		videoMotion:
			"archival-feeling reveal move lingering on the evidence as the anomaly becomes more noticeable",
	},
	{
		patterns: [
			/\b(ps2|low poly|low-poly|retro game|level|fog|polygon|jeu video|jeu vidéo)\b/i,
		],
		subject: "an empty explorable low-poly level with one memorable landmark",
		action:
			"the space opens like a forgotten playable zone rather than a static illustration",
		environment:
			"a foggy retro 3D environment with sparse geometry and uncanny emptiness",
		details: [
			"simple polygonal landmark",
			"retro texture",
			"fog depth",
			"empty path forward",
		],
		videoMotion:
			"old-game drift revealing the next low-poly landmark as if the viewer is entering a forgotten level",
	},
	{
		patterns: [
			/\b(disposable|flash|grain|snapshot|candid|nightlife|souvenir|memory)\b/i,
		],
		subject: "a candid lived-in moment caught too quickly to be polished",
		action:
			"the frame preserves spontaneity, imperfection, and real human timing",
		environment:
			"a vivid memory-space with flash harshness and imperfect lived-in detail",
		details: [
			"direct flash",
			"grain",
			"imperfect crop",
			"night or party residue",
		],
		videoMotion:
			"loose candid handheld move catching the next lived-in beat like an accidental memory clip",
	},
];

const HUMAN_SUBJECT_CLAUSE_PATTERNS = [
	/\b(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
	/\bwith\s+(?:a|an|the)\s+(?:solitary|lone|single)?\s*(?:diver|swimmer|person|human figure|figure|man|woman|boy|girl|presenter|host|observer|narrator)\b[^,.;]*/gi,
];

const HUMAN_REFERENCE_PATTERNS = [
	/\b(diver|swimmer|person|people|human|figure|figures|man|woman|boy|girl|presenter|host|observer|narrator|crowd|lounging)\b/i,
	/\b(hand|hands|arm|arms|leg|legs|face|eyes?|mouth|shoulder|torso|body|bodies)\b/i,
	/\b(grasping|staring|looking up|looking down|walking|standing|lounging)\b/i,
	/\bconfusion\b/i,
];

const NO_CHARACTER_NEGATIVE_PROMPT =
	"No people, no person, no human figure, no swimmer, no diver, empty scene, architecture or environment as the sole focal point.";

const GENERIC_VIDEO_PROMPT_PATTERNS = [
	/\bcamera move\b/i,
	/\breveal move\b/i,
	/\bobservational (?:documentary )?camera move\b/i,
	/\bdocumentary camera move\b/i,
	/\bclear explanatory camera move\b/i,
	/\bclear readable camera move\b/i,
	/\bpremium reveal camera move\b/i,
	/\bdetail-focused restoration camera move\b/i,
	/\bgrounded chantier camera move\b/i,
	/\bcontrolled editorial camera move\b/i,
	/\bslow explanatory move revealing the next visible cause and effect\b/i,
	/\bdocumentary camera move revealing the next concrete proof or process beat\b/i,
	/\bobservational push in revealing the real-world situation clearly\b/i,
];

const VIDEO_VISUAL_OVERLOAD_PATTERN =
	/\b(texture|textures|material|materials|color|lighting|light quality|palette|surfaces|surface|gloss|reflection|reflections|grain|composition|silhouette|styling|architecture|props|wardrobe|outfit|fabric|tile|tiles|signage|dust|debris|broken windows|water damage|peeling paint|weathered|premium composition)\b/i;

const VIDEO_INTENT_BEAT_HINTS: Partial<Record<SceneIntent, string>> = {
	hook: "land the hook in the first second with one instantly readable reveal",
	setup: "establish the space fast without wasting the beat",
	development: "carry the viewer toward the next readable development beat",
	escalation: "tighten tension through one clearer movement or approach",
	reveal: "pause just long enough for the reveal to register cleanly",
	climax: "let the move peak on the strongest reveal, not before",
	payoff: "land on the payoff and hold long enough for it to hit",
	release: "let the move exhale after the reveal without losing clarity",
};

function normalizeConceptText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

function normalizeNarrationText(text?: string | null): string | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;

	return cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();
}

function pickCameraAngle(seed: string): string {
	const value = seed
		.split("")
		.reduce((acc, char) => acc + char.charCodeAt(0), 0);
	return (
		FALLBACK_CAMERA_ANGLES[value % FALLBACK_CAMERA_ANGLES.length] ??
		FALLBACK_CAMERA_ANGLES[0] ??
		"Medium shot"
	);
}

function hasAnyKeyword(text: string, keywords: string[]): boolean {
	return keywords.some((keyword) => text.includes(keyword));
}

function hasKeywordRegex(text: string, patterns: RegExp[]): boolean {
	return patterns.some((pattern) => pattern.test(text));
}

function getVisualStyleRule(
	visualStyle?: VideoVisualStyle,
): VisualStyleRule | undefined {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	return VIDEO_VISUAL_STYLE_RULES[normalizedStyle];
}

function getContextText(parts: Array<string | null | undefined>): string {
	return parts.filter(Boolean).join(" ").trim();
}

function getSceneSignalFragments(
	sceneSignals?: SceneSignalMap | null,
): string[] {
	if (!sceneSignals) return [];
	return Object.values(sceneSignals)
		.map((value) => cleanPrompt(value))
		.filter((value): value is string => Boolean(value));
}

function matchPromptRecipe(text: string): PromptRecipe | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;
	return (
		PROMPT_RECIPES.find((recipe) =>
			recipe.patterns.some((pattern) => pattern.test(cleaned)),
		) ?? null
	);
}

function getStyleLabel(visualStyle?: VideoVisualStyle): CanonicalVisualStyle {
	return normalizeVideoVisualStyle(visualStyle);
}

function inferSubjectFocus(
	text: string,
	visualStyle?: VideoVisualStyle,
	options?: { prohibitHumanPresence?: boolean },
): string {
	const recipe = matchPromptRecipe(text);
	if (recipe) {
		if (
			options?.prohibitHumanPresence &&
			containsHumanReference(recipe.subject)
		) {
			return "the environment itself as the dominant focal point";
		}
		return recipe.subject;
	}

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return options?.prohibitHumanPresence
				? "a real environment with one concrete proof at the center of the frame"
				: "one real-world subject caught in a precise process beat";
		case "science":
			return "the visible mechanism or reaction at the center of the explanation";
		case "construction":
			return "the current chantier stage as the dominant focal point";
		case "before_after":
			return "the exact contrast point between the old state and the transformed result";
		case "restoration":
			return "the damaged material at the exact moment of repair";
		case "makeover":
			return "the upgraded subject at the most readable reveal moment";
		case "what_if":
			return "the altered world detail proving the changed premise instantly";
		case "mashup":
			return "the impossible crossover element dominating the frame";
		case "absurd":
			return "the one ridiculous contradiction that makes the scene readable immediately";
		case "body":
			return "the bodily signal or physical strain that the viewer can read instantly";
		case "mental":
			return "the visual clue carrying the perception shift or emotional unease";
		case "pov":
			return "the direct first-person focal action happening in the immediate foreground";
		case "dreamcore":
			return "the empty nostalgic space and one emotionally strange object within it";
		case "liminal":
			return "the empty transitional architecture as the dominant subject";
		case "weirdcore":
			return "the one broken sign, object, or rule that makes the world feel wrong";
		case "analog_horror":
			return "the recorded evidence and the almost-visible anomaly inside it";
		case "archive_vhs":
			return "the recovered footage frame and its most revealing archival clue";
		case "ps2":
			return "the low-poly landmark making the forgotten level readable";
		case "disposable_film":
			return "the candid memory beat caught before it becomes posed";
		case "editorial":
			return "the styled subject, silhouette, or texture carrying the premium image";
		case "historical":
			return "the historical actor, place, or consequence driving the scene";
		case "none":
			return options?.prohibitHumanPresence
				? "the environment or object at the center of the scene in a clean mobile composition"
				: "the main subject in a clean, immediately legible mobile composition";
		default:
			return options?.prohibitHumanPresence
				? "the environment or object at the center of the scene"
				: "the dominant real subject of the scene";
	}
}

function inferActionFocus(
	text: string,
	visualStyle?: VideoVisualStyle,
): string {
	const recipe = matchPromptRecipe(text);
	if (recipe) return recipe.action;

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return "one real-world gesture, proof, or process step is clearly visible";
		case "science":
			return "a cause, reaction, or mechanism becomes obvious through one readable change";
		case "construction":
			return "tools, materials, or structure make the next build stage physically obvious";
		case "before_after":
			return "the old state and the upgraded result collide in one readable transformation beat";
		case "restoration":
			return "one tactile repair gesture shows wear turning into renewal";
		case "makeover":
			return "one styling or reveal gesture makes the upgrade desirable instantly";
		case "what_if":
			return "the altered rule of reality is visible without explanation";
		case "mashup":
			return "two incompatible worlds interact in one impossible but readable beat";
		case "absurd":
			return "one compact absurd action or reaction lands immediately";
		case "body":
			return "the physical response is visible through breath, tension, weakness, or pain";
		case "mental":
			return "the frame reveals a perception shift, isolation, or emotional drift";
		case "pov":
			return "the viewer feels dropped directly into the action as it happens";
		case "dreamcore":
			return "the scene holds still while one soft unreal detail quietly anchors the image";
		case "liminal":
			return "almost nothing moves except the slow reveal of a familiar-wrong detail";
		case "weirdcore":
			return "one broken rule or sign becomes impossible to ignore";
		case "analog_horror":
			return "a clue or anomaly appears like disturbing evidence rather than spectacle";
		case "archive_vhs":
			return "the recovered recording reveals one more concrete clue or strange detail";
		case "ps2":
			return "the space opens like a playable route toward one memorable landmark";
		case "disposable_film":
			return "the moment feels spontaneous, imperfect, and captured before anyone posed";
		case "editorial":
			return "light, pose, or fabric produces one clean premium visual beat";
		case "historical":
			return "the next concrete historical mechanism or consequence is visible at a glance";
		case "none":
			return "one clear action or reaction is readable at a glance on mobile with no visual noise";
		default:
			return "one decisive action or reveal is immediately understandable";
	}
}

function inferEnvironmentFocus(
	text: string,
	visualStyle?: VideoVisualStyle,
): string {
	const recipe = matchPromptRecipe(text);
	if (recipe) return recipe.environment;

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return "a believable real environment with usable depth and concrete context";
		case "science":
			return "a grounded explanatory space that supports the mechanism without clutter";
		case "construction":
			return "a chantier or build environment with clear spatial continuity";
		case "before_after":
			return "the same real space or object shown at both its worst and its upgraded state";
		case "makeover":
			return "a polished real-world setting that makes the upgrade feel desirable and premium";
		case "restoration":
			return "the damaged material, surface, or object itself as the entire environment";
		case "what_if":
			return "a normal-looking world made visibly different by one altered rule";
		case "mashup":
			return "a shared space where both worlds are visible at once";
		case "absurd":
			return "a readable environment simple enough for the contradiction to land fast";
		case "body":
			return "a grounded human-scale environment intensifying the physical signal";
		case "mental":
			return "a space reflecting the subjective perception shift without becoming muddy";
		case "pov":
			return "an immediate first-person space with strong foreground depth";
		case "dreamcore":
			return "a nostalgic empty memory-space washed in soft light";
		case "liminal":
			return "an empty transitional space under flat or fluorescent light";
		case "weirdcore":
			return "an uncanny but readable internet-born environment";
		case "analog_horror":
			return "a degraded institutional or surveillance environment";
		case "archive_vhs":
			return "a dated recorded environment with documentary credibility";
		case "ps2":
			return "a foggy low-poly game-space with sparse geometry";
		case "disposable_film":
			return "a lived-in real moment lit like a candid flash memory";
		case "editorial":
			return "a controlled premium environment with sculpted light and clean depth";
		case "historical":
			return "the exact period environment anchored with concrete historical clues";
		case "none":
			return "a clean uncluttered environment that supports the subject without competing";
		default:
			return "a clear environment that supports the scene without stealing focus";
	}
}

function inferDetailHints(
	text: string,
	visualStyle?: VideoVisualStyle,
): string[] {
	const recipe = matchPromptRecipe(text);
	if (recipe) return recipe.details;

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return [
				"worn surfaces",
				"tool marks",
				"material texture",
				"usable background depth",
			];
		case "science":
			return [
				"reaction cue",
				"supporting instrument or body sign",
				"clean cause-and-effect clue",
				"precise focal hierarchy",
			];
		case "construction":
			return [
				"materials in progress",
				"site markings",
				"tool presence",
				"clear structure lines",
			];
		case "before_after":
			return [
				"before-versus-after clue",
				"old surface decay or wear",
				"new material contrast",
				"clear reveal line",
			];
		case "makeover":
			return [
				"aspirational surface finish",
				"styling or lighting upgrade cue",
				"desirability detail",
				"clean premium reveal line",
			];
		case "restoration":
			return [
				"aged material texture",
				"repair trace",
				"tool detail",
				"renewed surface",
			];
		case "what_if":
			return [
				"altered-world clue",
				"normal-world reference",
				"consequence detail",
				"thumbnail-readable contrast",
			];
		case "mashup":
			return [
				"world A clue",
				"world B clue",
				"shared impossible object",
				"clean contrast line",
			];
		case "absurd":
			return [
				"ridiculous prop",
				"reaction clue",
				"clear contradiction",
				"uncluttered support detail",
			];
		case "body":
			return [
				"breath or pulse cue",
				"muscle tension",
				"skin or posture signal",
				"survival detail",
			];
		case "mental":
			return [
				"isolation cue",
				"subjective distortion",
				"emotionally loaded object",
				"coherent unease",
			];
		case "pov":
			return [
				"foreground hands or object",
				"depth cue",
				"immediate sensory clue",
				"present-tense motion support",
			];
		case "dreamcore":
			return [
				"pastel wash",
				"soft blur",
				"empty seating or hallway",
				"emotionally strange object",
			];
		case "liminal":
			return [
				"fluorescent light",
				"empty signage",
				"too-clean floor",
				"suspended silence",
			];
		case "weirdcore":
			return [
				"wrong sign",
				"odd text",
				"plastic object",
				"childlike uncanny cue",
			];
		case "analog_horror":
			return [
				"tape noise",
				"surveillance angle",
				"institutional cue",
				"almost-visible anomaly",
			];
		case "archive_vhs":
			return [
				"timestamp or wear",
				"broadcast artifact",
				"archival clue",
				"recovered-footage texture",
			];
		case "ps2":
			return ["low-poly landmark", "fog depth", "retro texture", "empty path"];
		case "disposable_film":
			return ["direct flash", "grain", "imperfect crop", "lived-in residue"];
		case "editorial":
			return [
				"fabric texture",
				"sculpted shadow",
				"styling accent",
				"silhouette edge",
			];
		case "historical":
			return [
				"period prop",
				"architecture clue",
				"material culture detail",
				"consequence cue",
			];
		case "none":
			return [
				"strong contrast",
				"clear focal hierarchy",
				"natural environmental motion",
				"mobile-readable detail",
			];
		default:
			return [
				"clear foreground detail",
				"supporting object",
				"depth cue",
				"concrete texture",
			];
	}
}

function shouldEnforceNoCharacterAbsence(
	visualStyle?: VideoVisualStyle,
): boolean {
	if (normalizeVideoVisualStyle(visualStyle) === "pov") return false;
	return Boolean(getVisualStyleRule(visualStyle)?.enforceNoHumans);
}

function cleanFragment(fragment: string): string {
	return fragment
		.trim()
		.replace(/^[,.;:\s]+/, "")
		.replace(/[.]+$/g, "")
		.replace(/\s{2,}/g, " ");
}

function filterPromptClauses(clauses: string[]): string[] {
	return clauses.filter((clause) => {
		if (!clause) return false;
		if (isMetaPromptClause(clause)) return false;
		if (BANNED_IMAGE_PROMPT_PATTERNS.some((pattern) => pattern.test(clause)))
			return false;
		if (GORE_IMAGE_PROMPT_PATTERNS.some((pattern) => pattern.test(clause)))
			return false;
		return true;
	});
}

function dedupeClauses(fragments: (string | null | undefined)[]): string[] {
	const seen = new Set<string>();
	const deduped: string[] = [];

	for (const fragment of fragments) {
		const cleaned = cleanFragment(fragment ?? "");
		if (!cleaned) continue;

		const key = cleaned
			.toLowerCase()
			.replace(/[^\w\s]/g, "")
			.replace(/\s+/g, " ")
			.trim();

		if (!key || seen.has(key)) continue;
		seen.add(key);
		deduped.push(cleaned);
	}

	return deduped;
}

function extractVisualFragments(
	subject: string,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string[] {
	const context = normalizeConceptText(
		[options?.sourcePrompt, subject].filter(Boolean).join(" "),
	);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const fragments: string[] = [];
	const isAtmosphericEmptyStyle =
		normalizedStyle === "dreamcore" ||
		normalizedStyle === "liminal" ||
		normalizedStyle === "weirdcore";
	const isConstructionContext =
		normalizedStyle === "construction" ||
		hasAnyKeyword(context, styleRule?.contextKeywords ?? []);

	if (
		hasAnyKeyword(context, ["piscine", "pool", "swimming pool", "natation"])
	) {
		fragments.push(
			isConstructionContext
				? "a residential backyard construction site with marked soil, excavation lines, rebar, concrete forms, and a future in-ground pool taking shape"
				: "an empty indoor swimming pool with faded turquoise tiles and stainless steel rails",
		);
	}

	if (hasAnyKeyword(context, ["escalier", "stair", "stairs", "ladder"])) {
		if (
			!isConstructionContext &&
			(normalizedStyle === "dreamcore" ||
				normalizedStyle === "liminal" ||
				normalizedStyle === "weirdcore")
		) {
			fragments.push(
				"an impossible staircase folding back into itself above the waterline",
			);
		}
	}

	if (
		hasKeywordRegex(context, [
			/\bdreamcore\b/i,
			/\bdream\b/i,
			/\breve\b/i,
			/\bonir(?:ique)?\b/i,
			/\boneir(?:ic)?\b/i,
		])
	) {
		fragments.push("dreamcore atmosphere, soft haze, slightly unreal geometry");
	}

	if (
		isAtmosphericEmptyStyle &&
		hasKeywordRegex(context, [
			/\bliminal\b/i,
			/\bempty\b/i,
			/\babandon(?:ed)?\b/i,
			/\bvacant\b/i,
			/\bvide\b/i,
		])
	) {
		fragments.push(
			"liminal emptiness, abandoned leisure-center stillness, echoing silence",
		);
	}

	if (
		isAtmosphericEmptyStyle &&
		hasAnyKeyword(context, [
			"eau",
			"water",
			"immobile",
			"calm",
			"calme",
			"still",
		])
	) {
		fragments.push(
			"mirror-still water with faint reflections and almost no ripple",
		);
	}

	if (
		hasAnyKeyword(context, [
			"lumiere douce",
			"soft light",
			"sunlight",
			"soleil",
			"voile",
			"veiled",
			"diffuse",
		])
	) {
		fragments.push(
			"soft diffused daylight filtering through frosted skylights",
		);
	}

	if (
		hasAnyKeyword(context, ["saturation", "ecrasant", "washed", "bleached"])
	) {
		fragments.push("washed pastel colors and slightly overexposed highlights");
	}

	if (
		hasAnyKeyword(context, ["durable", "lingering", "lasting", "dream lasts"])
	) {
		fragments.push(
			"a suspended sense of time that feels like the dream never ends",
		);
	}

	fragments.push(...(styleRule?.positiveImageHints ?? []));

	if (options?.prohibitHumanPresence) {
		fragments.push(
			"no people, no figure, no swimmer, architecture as the only focus",
		);
	}

	return fragments;
}

function buildNaturalImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		visualStyle?: VideoVisualStyle;
		prohibitHumanPresence?: boolean;
	},
): string {
	const contextText = getContextText([
		options?.sourcePrompt,
		subject,
		extraContext,
	]);
	const cameraAngle = pickCameraAngle(contextText || subject);
	const cleanedSubject = cleanFragment(subject);
	const baseSubject = character
		? `the recurring central character in a decisive frozen moment tied to ${cleanedSubject}`
		: inferSubjectFocus(contextText || cleanedSubject, options?.visualStyle, {
				prohibitHumanPresence: options?.prohibitHumanPresence,
			});
	const actionFocus = inferActionFocus(
		contextText || cleanedSubject,
		options?.visualStyle,
	);
	const environmentFocus = inferEnvironmentFocus(
		contextText || cleanedSubject,
		options?.visualStyle,
	);
	const detailHints = inferDetailHints(
		contextText || cleanedSubject,
		options?.visualStyle,
	);
	const fragments = dedupeClauses([
		`${cameraAngle} of ${baseSubject}`,
		actionFocus,
		environmentFocus,
		...detailHints,
		...filterPromptClauses(
			extractVisualFragments(contextText || cleanedSubject, {
				sourcePrompt: options?.sourcePrompt,
				visualStyle: options?.visualStyle,
				prohibitHumanPresence: options?.prohibitHumanPresence,
			}),
		),
		...filterPromptClauses(
			splitIntoClauses(extraContext ?? "")
				.filter((clause) => !isMetaPromptClause(clause))
				.map(cleanFragment),
		),
		style,
	]);

	return fragments.join(", ");
}

function sanitizeGeneratedImagePrompt(
	prompt?: string | null,
	options?: {
		visualStyle?: VideoVisualStyle;
		enforceNoCharacter?: boolean;
	},
): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	let clauses = filterPromptClauses(
		splitIntoClauses(cleaned).map(cleanFragment),
	).filter(Boolean);

	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);

	if (styleRule?.negativeImagePatterns?.length) {
		clauses = clauses.filter(
			(clause) =>
				!styleRule.negativeImagePatterns?.some((pattern) =>
					pattern.test(clause),
				),
		);
	}

	if (!options?.enforceNoCharacter) {
		clauses = clauses.filter(
			(clause) =>
				!normalizeConceptText(clause).includes("no people") &&
				!normalizeConceptText(clause).includes("no person") &&
				!normalizeConceptText(clause).includes("no human figure") &&
				!normalizeConceptText(clause).includes("empty scene"),
		);
	}

	if (!clauses.length) return null;

	return dedupeClauses(clauses).join(", ");
}

function sanitizeGeneratedVideoPrompt(prompt?: string | null): string | null {
	const cleaned = cleanPrompt(prompt);
	if (!cleaned) return null;

	const normalized = cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();

	if (
		GENERIC_VIDEO_PROMPT_PATTERNS.some((pattern) => pattern.test(normalized))
	) {
		return null;
	}

	return normalized;
}

function buildFallbackVideoPrompt(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt" | "videoPrompt">,
	options?: {
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
	},
): string {
	const contextText = getContextText([
		scene.videoPrompt,
		scene.imagePrompt,
		normalizeNarrationText(scene.narration),
		options?.sourcePrompt,
	]);
	const recipe = matchPromptRecipe(contextText);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const subjectFocus = inferSubjectFocus(contextText, options?.visualStyle);
	const actionFocus = inferActionFocus(contextText, options?.visualStyle);
	const motion = recipe?.videoMotion ?? DEFAULT_VIDEO_PROMPTS[normalizedStyle];
	const extraHint = styleRule?.positiveVideoHints?.[0];
	const beatHint = VIDEO_INTENT_BEAT_HINTS.hook;

	return dedupeClauses([
		motion,
		actionFocus,
		subjectFocus !== actionFocus
			? `keep ${subjectFocus} clearly readable`
			: null,
		beatHint,
		extraHint,
	])
		.join(", ")
		.replace(/\s+/g, " ")
		.trim();
}

function isPromptTooThin(prompt: string): boolean {
	const normalized = prompt.toLowerCase();
	const words = normalized.split(/\s+/).filter(Boolean);

	if (words.length < 18) {
		return true;
	}

	const genericWordCount = words.filter((word) =>
		GENERIC_SHORT_PHRASES.has(word.replace(/[.,:;]/g, "")),
	).length;

	return genericWordCount >= Math.ceil(words.length / 3);
}

function isPromptGenericPlaceholder(prompt: string): boolean {
	const normalized = prompt.trim();
	if (!normalized) return true;

	return GENERIC_PLACEHOLDER_PATTERNS.some((pattern) =>
		pattern.test(normalized),
	);
}

function containsHumanReference(text?: string | null): boolean {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return false;

	return HUMAN_REFERENCE_PATTERNS.some((pattern) => pattern.test(cleaned));
}

function isMetaPromptClause(clause: string): boolean {
	return META_PROMPT_CLAUSE_PATTERNS.some((pattern) => pattern.test(clause));
}

function splitIntoClauses(text: string): string[] {
	return text
		.split(/[,.;\n]+/)
		.map((clause) => clause.trim())
		.filter(Boolean);
}

function joinUniquePromptSegments(
	segments: Array<string | null | undefined>,
	delimiter = " ",
): string {
	const seen = new Set<string>();
	const unique: string[] = [];

	for (const segment of segments) {
		const cleaned = cleanPrompt(segment);
		if (!cleaned) continue;
		const key = cleaned
			.toLowerCase()
			.replace(/[.,;:!?]+/g, "")
			.replace(/\s+/g, " ")
			.trim();
		if (!key || seen.has(key)) continue;
		seen.add(key);
		unique.push(cleaned);
	}

	return unique.join(delimiter);
}

function normalizedPromptKey(value: string | null | undefined): string {
	return cleanPrompt(value)
		.toLowerCase()
		.replace(/[.,;:!?]+/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

function appendPromptSegmentIfMissing(
	base: string,
	segment: string | null | undefined,
): string | null {
	const cleanedSegment = cleanPrompt(segment);
	if (!cleanedSegment) return null;
	const baseKey = normalizedPromptKey(base);
	const segmentKey = normalizedPromptKey(cleanedSegment);
	if (!segmentKey || baseKey.includes(segmentKey)) {
		return null;
	}
	return cleanedSegment;
}

function removeHumanClauses(text?: string | null): string {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return "";

	return splitIntoClauses(cleaned)
		.filter((clause) => !containsHumanReference(clause))
		.filter((clause) => !isMetaPromptClause(clause))
		.join(", ");
}

function buildDetailedImagePrompt(
	subject: string,
	style: string,
	character?: string | null,
	extraContext?: string | null,
	options?: {
		sourcePrompt?: string | null;
		prohibitHumanPresence?: boolean;
		visualStyle?: VideoVisualStyle;
	},
): string {
	return buildNaturalImagePrompt(
		subject,
		style,
		character,
		extraContext,
		options,
	);
}

function isHistoricalTopic(text: string): boolean {
	const normalized = normalizeSearchText(text);

	return (
		/\b\d{3,4}\b/.test(normalized) ||
		includesAnySearchPhrase(normalized, [
			"empire",
			"rome",
			"romain",
			"romaine",
			"historical",
			"history",
			"histoire",
			"antique",
			"moyen age",
			"medieval",
			"roi",
			"reine",
			"empereur",
			"revolution",
			"guerre",
			"napoleon",
			"samurai",
			"barbares",
			"odoacre",
			"augustule",
		])
	);
}

function inferHistoricalAnchor(
	text: string,
	options?: { indoors?: boolean },
): string | null {
	const normalized = normalizeSearchText(text);

	if (
		includesAnySearchPhrase(normalized, [
			"pompei",
			"pompeii",
			"vesuve",
			"vesuvius",
			"cendres",
			"ash",
		])
	) {
		// For interior scenes (maison, intérieur), ashfall / stone streets / the volcano
		// haven't appeared yet — injecting them contaminates the look of a peaceful dinner.
		if (options?.indoors) {
			return "Use historically grounded first-century Pompeii interior details: stone-walled rooms, wooden tables, oil lamps, clay cups, Roman tunics and sandals, plaster walls. No ashfall, no volcano, no outdoor streets visible.";
		}
		return "Use historically grounded first-century Pompeii details: Roman stone streets, plastered houses, market stalls, oil lamps, clay cups, tunics, sandals, ashfall, and Mount Vesuvius. Avoid late Roman Empire imagery, legionary frontier forts, medieval styling, and fantasy ruins. No on-screen text.";
	}

	if (
		includesAnySearchPhrase(normalized, [
			"empire romain",
			"chute de rome",
			"rome tombe",
			"odoacre",
			"augustule",
		])
	) {
		return "Use historically grounded late Roman Empire details: Roman frontier forts, legionaries, imperial standards, senate halls, marble forums, Mediterranean stone architecture, period-appropriate clothing and armor. Avoid fantasy mega-walls, desert canyons, medieval cloaks, and pseudo-biblical robes.";
	}

	if (isHistoricalTopic(text)) {
		return "Use historically grounded architecture, clothing, props, and atmosphere appropriate to the exact era. Avoid fantasy imagery and anachronistic styling.";
	}

	return null;
}

function buildCharacterConstraint(
	character: VideoCharacter | undefined,
): string | null {
	if (!character || character === "none") return null;

	const description = CHARACTER_DESCRIPTION[character];
	if (!description) return null;

	return `The central visible figure must be ${description}. Keep the same identity, body design, face or skull structure, outfit, color palette, and silhouette clearly recognizable in every frame. Do not introduce unexplained visual changes between scenes.`;
}

function buildHistoricalCharacterConstraint(
	text: string,
	character: VideoCharacter | undefined,
): string | null {
	if (!character || character === "none") return null;
	if (!MODERN_CHARACTERS.has(character)) return null;
	if (!isHistoricalTopic(text)) return null;

	return "Place the modern character in the foreground as a present-day observer or narrator, face visible, while the historical event appears as a reconstruction behind them. Do not dress the modern character as an ancient person.";
}

function enrichImagePrompt(
	prompt: string,
	options?: {
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
		sceneCharacterIds?: string[];
		sourcePrompt?: string | null;
		template?: VideoTemplate;
		visualStyle?: VideoVisualStyle;
	},
): string {
	const sceneContext = resolvePromptSceneContext(options?.scene ?? {}, options);
	const contextText = [options?.sourcePrompt, prompt].filter(Boolean).join(" ");
	const characterConstraint = buildCharacterConstraint(options?.character);
	const castConstraint = buildSceneCastContext({
		cast: options?.cast,
		continuity: options?.continuity,
		scene: sceneContext,
		sceneCharacterIds: options?.sceneCharacterIds,
	});
	const historicalCharacterConstraint = buildHistoricalCharacterConstraint(
		contextText,
		options?.character,
	);
	const historicalAnchor = inferHistoricalAnchor(contextText, {
		indoors: isSceneIndoors({ continuity: options?.continuity, scene: sceneContext }),
	});
	const continuityContext = buildContinuityContext(options?.continuity);
	const sceneDirectiveContext = buildSceneDirectiveContext({
		continuity: options?.continuity,
		scene: sceneContext,
	});
	const style = resolveStyleString(options);

	// string before clause-level dedup so embedded repetitions from the LLM are caught even when
	// the subcategoryInstruction is a substring of what the LLM already wrote.
	const visualCore = [prompt, style, historicalAnchor]
		.filter(Boolean)
		.join(", ");
	const dedupedCore = dedupeClauses(splitIntoClauses(visualCore)).join(", ");
	// Character constraints are long structured sentences — keep them as whole segments.
	return joinUniquePromptSegments([
		dedupedCore,
		appendPromptSegmentIfMissing(dedupedCore, characterConstraint),
		appendPromptSegmentIfMissing(dedupedCore, castConstraint),
		appendPromptSegmentIfMissing(dedupedCore, continuityContext),
		appendPromptSegmentIfMissing(dedupedCore, sceneDirectiveContext),
		appendPromptSegmentIfMissing(dedupedCore, historicalCharacterConstraint),
	], ", ");
}

function sanitizeNoCharacterPrompt(prompt: string): string {
	let sanitized = prompt;

	for (const pattern of HUMAN_SUBJECT_CLAUSE_PATTERNS) {
		sanitized = sanitized.replace(
			pattern,
			"an empty scene with no human presence",
		);
	}

	sanitized = sanitized
		.replace(/\s+,/g, ",")
		.replace(/,\s*,+/g, ", ")
		.replace(/\s{2,}/g, " ")
		.replace(/\s+([,.])/g, "$1")
		.trim();

	if (normalizeConceptText(sanitized).includes("no people")) {
		return sanitized;
	}

	return `${sanitized} ${NO_CHARACTER_NEGATIVE_PROMPT}`.trim();
}

function buildNoCharacterSubject(
	scene: Pick<ScenePromptInput, "narration" | "imagePrompt">,
	options?: {
		sourcePrompt?: string | null;
	},
): string {
	const candidates = [
		removeHumanClauses(scene.narration),
		removeHumanClauses(options?.sourcePrompt),
		removeHumanClauses(scene.imagePrompt),
	].filter((candidate) => candidate.split(/\s+/).length >= 5);

	return (
		candidates[0] ??
		"an empty architectural environment with surreal depth and no human presence"
	);
}

function buildNoCharacterImagePrompt(
	scene: Pick<
		ScenePromptInput,
		"order" | "storyboardSceneId" | "characterIds" | "narration" | "imagePrompt"
	>,
	options?: {
		template?: VideoTemplate;
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const style = resolveStyleString(options);
	const subject = buildNoCharacterSubject(scene, {
		sourcePrompt: options?.sourcePrompt,
	});
	const originalImagePrompt = cleanPrompt(scene.imagePrompt);
	const preservedContext =
		originalImagePrompt &&
		!isPromptGenericPlaceholder(originalImagePrompt) &&
		!isPromptTooThin(originalImagePrompt)
			? removeHumanClauses(originalImagePrompt)
			: "";
	const historicalAnchor = inferHistoricalAnchor(
		[options?.sourcePrompt, scene.narration].filter(Boolean).join(" "),
		{ indoors: isSceneIndoors({ continuity: options?.continuity, scene: sceneContext }) },
	);
	const extraContext = joinUniquePromptSegments([
		preservedContext && preservedContext !== subject ? preservedContext : null,
		historicalAnchor,
	]);

	return buildDetailedImagePrompt(subject, style, null, extraContext, {
		sourcePrompt: options?.sourcePrompt,
		visualStyle: options?.visualStyle,
		prohibitHumanPresence: true,
	});
}

function resolveStyleString(options?: {
	template?: VideoTemplate;
	visualStyle?: VideoVisualStyle;
	style?: string | null;
}): string {
	const explicitStyle = cleanPrompt(options?.style);
	if (explicitStyle) return explicitStyle;

	const parts = [
		options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null,
		VIDEO_VISUAL_STYLE_STYLES[normalizeVideoVisualStyle(options?.visualStyle)],
	].filter(Boolean);

	return parts.join(", ") || DEFAULT_IMAGE_STYLE;
}

function buildFallbackImagePrompt(
	narration?: string | null,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(options?.scene ?? {}, options);
	const subject =
		cleanPrompt(narration) ??
		cleanPrompt(options?.sourcePrompt) ??
		"the central subject";
	const style = resolveStyleString(options);
	const character = [
		options?.character && options.character !== "none"
			? CHARACTER_DESCRIPTION[options.character]
			: null,
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene: sceneContext,
			sceneCharacterIds: options?.sceneCharacterIds,
		}),
	]
		.filter(Boolean)
		.join(" ");
	const extraContext = inferHistoricalAnchor(
		[options?.sourcePrompt, narration].filter(Boolean).join(" "),
		{ indoors: isSceneIndoors({ continuity: options?.continuity, scene: sceneContext }) },
	);
	return buildDetailedImagePrompt(
		subject,
		style,
		character,
		joinUniquePromptSegments([
			extraContext,
			buildContinuityContext(options?.continuity),
		]),
		{
			sourcePrompt: options?.sourcePrompt,
			visualStyle: options?.visualStyle,
			prohibitHumanPresence:
				options?.character === "none" &&
				shouldEnforceNoCharacterAbsence(options?.visualStyle),
		},
	);
}

export function resolveImagePrompt(
	scene: Pick<
		ScenePromptInput,
		| "order"
		| "storyboardSceneId"
		| "characterIds"
		| "narration"
		| "imagePrompt"
		| "transitionType"
	>,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		scene?: Pick<ScenePromptBlueprint, "order" | "storyboardSceneId" | "characterIds">;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const optionsWithSceneContext = {
		...options,
		scene: sceneContext ?? options?.scene,
	};
	const enforceNoCharacter =
		optionsWithSceneContext?.character === "none" &&
		shouldEnforceNoCharacterAbsence(optionsWithSceneContext?.visualStyle);
	const cleanedPrompt = sanitizeGeneratedImagePrompt(scene.imagePrompt, {
		visualStyle: optionsWithSceneContext?.visualStyle,
		enforceNoCharacter,
	});

	if (!cleanedPrompt) {
		const fallbackPrompt = buildFallbackImagePrompt(
			scene.narration,
			optionsWithSceneContext,
		);
		const nextPrompt = enforceNoCharacter
			? sanitizeNoCharacterPrompt(fallbackPrompt)
			: fallbackPrompt;
		return enrichImagePromptCameraDirection(nextPrompt, scene);
	}

	if (enforceNoCharacter && containsHumanReference(cleanedPrompt)) {
		return enrichImagePromptCameraDirection(
			buildNoCharacterImagePrompt(scene, options),
			scene,
		);
	}

	if (
		isPromptTooThin(cleanedPrompt) ||
		isPromptGenericPlaceholder(cleanedPrompt)
	) {
		if (!isPromptGenericPlaceholder(cleanedPrompt)) {
			const leanPrompt = joinUniquePromptSegments(
				[cleanedPrompt, resolveStyleString(optionsWithSceneContext)],
				", ",
			);
			const enrichedPrompt = enrichImagePrompt(
				leanPrompt,
				optionsWithSceneContext,
			);
			const nextPrompt = enforceNoCharacter
				? sanitizeNoCharacterPrompt(enrichedPrompt)
				: enrichedPrompt;
			return enrichImagePromptCameraDirection(nextPrompt, scene);
		}

		const style = resolveStyleString(optionsWithSceneContext);
		const character = [
			optionsWithSceneContext?.character &&
			optionsWithSceneContext.character !== "none"
				? CHARACTER_DESCRIPTION[optionsWithSceneContext.character]
				: null,
			buildSceneCastContext({
				cast: optionsWithSceneContext?.cast,
				continuity: optionsWithSceneContext?.continuity,
				scene: sceneContext,
				sceneCharacterIds: optionsWithSceneContext?.sceneCharacterIds,
			}),
		]
			.filter(Boolean)
			.join(" ");
		const narration =
			cleanPrompt(scene.narration) ??
			cleanPrompt(optionsWithSceneContext?.sourcePrompt) ??
			cleanedPrompt;
		const extraContext = inferHistoricalAnchor(
			[optionsWithSceneContext?.sourcePrompt, narration]
				.filter(Boolean)
				.join(" "),
			{
				indoors: isSceneIndoors({
					continuity: optionsWithSceneContext?.continuity,
					scene: sceneContext,
				}),
			},
		);

		const detailedPrompt = buildDetailedImagePrompt(
			narration,
			style,
			character,
			joinUniquePromptSegments([
				extraContext,
				buildContinuityContext(optionsWithSceneContext?.continuity),
			]),
			{
				sourcePrompt: optionsWithSceneContext?.sourcePrompt,
				visualStyle: optionsWithSceneContext?.visualStyle,
				prohibitHumanPresence: enforceNoCharacter,
			},
		);
		const nextPrompt = enforceNoCharacter
			? sanitizeNoCharacterPrompt(detailedPrompt)
			: detailedPrompt;
		return enrichImagePromptCameraDirection(nextPrompt, scene);
	}

	const enrichedPrompt = enrichImagePrompt(
		cleanedPrompt,
		optionsWithSceneContext,
	);
	const nextPrompt = enforceNoCharacter
		? sanitizeNoCharacterPrompt(enrichedPrompt)
		: enrichedPrompt;
	return enrichImagePromptCameraDirection(nextPrompt, scene);
}

export function buildImagePromptFromScene(
	scene: ScenePromptBlueprint,
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
	},
): string {
	const enforceNoCharacter =
		options?.character === "none" &&
		shouldEnforceNoCharacterAbsence(options?.visualStyle);
	const subject = joinUniquePromptSegments([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		...getSceneSignalFragments(scene.sceneSignals),
		scene.sceneKeyword,
		scene.goal,
		scene.ambience,
		scene.narration,
	]);

	if (enforceNoCharacter) {
		return enrichImagePromptCameraDirection(
			buildNoCharacterImagePrompt(
				{
					narration: joinUniquePromptSegments([
						scene.narration,
						scene.goal,
						scene.intent,
						scene.energy,
						scene.ambience,
					]),
					imagePrompt: subject,
				},
				options,
			),
			scene,
		);
	}

	const style = resolveStyleString(options);
	const character = [
		options?.character && options.character !== "none"
			? CHARACTER_DESCRIPTION[options.character]
			: null,
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		}),
	]
		.filter(Boolean)
		.join(" ");
	const extraContext = joinUniquePromptSegments([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		...getSceneSignalFragments(scene.sceneSignals),
		buildLocationDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		buildSceneDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		scene.intent,
		scene.energy,
		scene.ambience,
		inferHistoricalAnchor(
			[options?.sourcePrompt, scene.narration, scene.goal, scene.sceneKeyword]
				.filter(Boolean)
				.join(" "),
			{ indoors: isSceneIndoors({ continuity: options?.continuity, scene }) },
		),
		buildContinuityContext(options?.continuity),
	]);

	const prompt = buildDetailedImagePrompt(
		subject ||
			scene.narration ||
			options?.sourcePrompt ||
			"the central subject",
		style,
		character,
		extraContext,
		{
			sourcePrompt: joinUniquePromptSegments([
				options?.sourcePrompt,
				scene.locationAnchor,
				scene.visualSubject,
				scene.goal,
				scene.intent,
				scene.energy,
				scene.ambience,
			]),
			visualStyle: options?.visualStyle,
			prohibitHumanPresence: false,
		},
	);

	return enrichImagePromptCameraDirection(
		enrichImagePrompt(prompt, {
			...options,
			scene,
		}),
		scene,
	);
}

export function resolveVideoPrompt(
	scene: Pick<ScenePromptInput, "videoPrompt"> &
		Partial<
			Pick<
				ScenePromptInput,
				| "order"
				| "storyboardSceneId"
				| "characterIds"
				| "narration"
				| "imagePrompt"
				| "transitionType"
			>
		>,
	options?: {
		scene?: Pick<
			ScenePromptBlueprint,
			"order" | "storyboardSceneId" | "characterIds" | "transitionType"
		>;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
	},
): string {
	const sceneContext = resolvePromptSceneContext(scene, options);
	const sceneWithContext = {
		...scene,
		...(sceneContext ?? {}),
	};
	const optionsWithSceneContext = {
		...options,
		scene: sceneContext ?? options?.scene,
	};
	const rawPrompt = sanitizeGeneratedVideoPrompt(scene.videoPrompt);
	if (rawPrompt) {
		return enrichVideoPromptCameraDirection(rawPrompt, sceneWithContext);
	}

	const fallbackPrompt = buildFallbackVideoPrompt(sceneWithContext, optionsWithSceneContext);
	// Keep only structured hints in final prompts; free-form subcategory instructions stay for LLM guidance upstream.
	const combined = dedupeClauses([
		fallbackPrompt,
		VIDEO_INTENT_BEAT_HINTS.hook,
	]);
	return enrichVideoPromptCameraDirection(combined.join(", "), sceneWithContext);
}

export function buildVideoPromptFromScene(
	scene: ScenePromptBlueprint,
	options?: {
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		sceneCharacterIds?: string[];
		visualStyle?: VideoVisualStyle;
		sourcePrompt?: string | null;
		continuityTemplate?: string | null;
	},
): string {
	const contextText = getContextText([
		scene.locationAnchor,
		scene.visualSubject,
		scene.discoveryPoint,
		scene.motionBeat,
		scene.transitionType,
		...getSceneSignalFragments(scene.sceneSignals),
		buildLocationDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		buildSceneDirectiveContext({
			continuity: options?.continuity,
			scene,
		}),
		scene.sceneKeyword,
		scene.goal,
		scene.intent,
		scene.energy,
		scene.ambience,
		scene.narration,
		buildSceneCastContext({
			cast: options?.cast,
			continuity: options?.continuity,
			scene,
			sceneCharacterIds: options?.sceneCharacterIds ?? scene.characterIds,
		}),
		buildContinuityContext(options?.continuity),
		options?.sourcePrompt,
	]);
	const recipe = matchPromptRecipe(contextText);
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	const styleRule = getVisualStyleRule(normalizedStyle);
	const actionFocus = inferActionFocus(contextText, options?.visualStyle);
	const subjectFocus = inferSubjectFocus(contextText, options?.visualStyle);
	const motion =
		scene.motionBeat ??
		recipe?.videoMotion ??
		options?.continuityTemplate ??
		DEFAULT_VIDEO_PROMPTS[normalizedStyle];
	const intentBeatHint =
		VIDEO_INTENT_BEAT_HINTS[
			(scene.intent?.toLowerCase() as SceneIntent | undefined) ?? "development"
		];
	const cleanIntent =
		(scene.transitionType || scene.intent) &&
		!VIDEO_VISUAL_OVERLOAD_PATTERN.test(
			scene.transitionType ?? scene.intent ?? "",
		)
			? cleanFragment(scene.transitionType ?? scene.intent ?? "")
			: scene.intent && !VIDEO_VISUAL_OVERLOAD_PATTERN.test(scene.intent)
				? cleanFragment(scene.intent)
				: null;
	const cleanEnergy =
		scene.energy && !VIDEO_VISUAL_OVERLOAD_PATTERN.test(scene.energy)
			? cleanFragment(scene.energy)
			: null;

	return enrichVideoPromptCameraDirection(
		dedupeClauses([
			motion,
			actionFocus,
			subjectFocus !== actionFocus
				? `keep ${subjectFocus} clearly readable`
				: null,
			intentBeatHint,
			cleanIntent,
			cleanEnergy,
			styleRule?.positiveVideoHints?.[0],
		])
			.join(", ")
			.replace(/\s+/g, " ")
			.trim(),
		scene,
	);
}


export function finalizeScenePromptPackages(
	scenes: ScenePromptBlueprint[],
	options?: {
		template?: VideoTemplate;
		character?: VideoCharacter;
		cast?: ProjectCharacterProfile[];
		continuity?: ProjectContinuityBible | null;
		visualStyle?: VideoVisualStyle;
		style?: string | null;
		sourcePrompt?: string | null;
		continuityTemplate?: string | null;
	},
): ScenePromptPackage[] {
	const rawPackages = scenes.map((scene) => ({
		imagePrompt: scene.imagePrompt
			? resolveImagePrompt(scene, options)
			: buildImagePromptFromScene(scene, options),
		videoPrompt: scene.videoPrompt
			? resolveVideoPrompt(scene, options)
			: buildVideoPromptFromScene(scene, options),
	}));

	return scenes.map((scene, index) => {
		const imagePrompt = rawPackages[index]?.imagePrompt ?? "";
		const videoPrompt = rawPackages[index]?.videoPrompt ?? "";
		const warnings: string[] = [];
		const repaired =
			(!scene.imagePrompt && Boolean(imagePrompt)) ||
			(!scene.videoPrompt && Boolean(videoPrompt));

		const visualOverloadCount =
			videoPrompt.match(new RegExp(VIDEO_VISUAL_OVERLOAD_PATTERN.source, "gi"))
				?.length ?? 0;
		if (visualOverloadCount >= 3 || splitIntoClauses(videoPrompt).length > 8) {
			warnings.push("video_prompt_overloaded");
		}

		if (index === 0 && !scene.discoveryPoint) {
			warnings.push("weak_hook_discovery");
		}
		if (
			index === scenes.length - 1 &&
			!scene.discoveryPoint &&
			!scene.transitionType?.includes("payoff")
		) {
			warnings.push("weak_payoff_discovery");
		}

		if (!scene.locationAnchor) warnings.push("missing_location_anchor");
		if (!scene.visualSubject) warnings.push("missing_visual_subject");
		if (!scene.motionBeat) warnings.push("missing_motion_beat");

		const score = Math.max(35, 100 - warnings.length * 8);

		return {
			imagePrompt,
			videoPrompt,
			promptQualityScore: score,
			promptQualityWarnings: dedupeClauses(warnings),
			promptRepairApplied: repaired,
		};
	});
}
