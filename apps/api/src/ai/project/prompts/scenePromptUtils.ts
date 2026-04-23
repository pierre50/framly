import {
	normalizeVideoVisualStyle,
	type SceneDurationOption,
	type SceneSignalMap,
	VIDEO_TEMPLATE_STYLES,
	VIDEO_VISUAL_STYLE_STYLES,
	type VideoTemplate,
	type VideoVisualStyle,
} from "@framly/shared";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ScenePromptInput {
	order?: number;
	storyboardSceneId?: string | null;
	characterIds?: string[];
	narration?: string | null;
	imagePrompt?: string | null;
	videoPrompt?: string | null;
	transitionType?: string | null;
	imagePromptReady?: boolean;
}

export interface ScenePromptBlueprint extends ScenePromptInput {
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
	shotIntent?: string | null;
	startingFrame?: string | null;
	turningPoint?: string | null;
	endingFrame?: string | null;
	cameraFeel?: string | null;
	dramaticFocus?: string | null;
	duration?: number | null;
}

export interface ScenePromptPackage {
	imagePrompt: string;
	videoPrompt: string;
	promptQualityScore: number;
	promptQualityWarnings: string[];
	promptRepairApplied: boolean;
}

export type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

export interface VisualStyleRule {
	enforceNoHumans?: boolean;
	positiveImageHints?: string[];
	positiveVideoHints?: string[];
	negativeImagePatterns?: RegExp[];
	contextKeywords?: string[];
}

export interface PromptRecipe {
	patterns: RegExp[];
	subject: string;
	action: string;
	environment: string;
	details: string[];
	videoMotion: string;
}

export type SceneIntent =
	| "hook"
	| "setup"
	| "development"
	| "escalation"
	| "reveal"
	| "climax"
	| "payoff"
	| "release";

export type ScenePromptContext = Pick<
	ScenePromptBlueprint,
	"order" | "storyboardSceneId" | "characterIds" | "transitionType"
>;

// ─── Constants ────────────────────────────────────────────────────────────────

export const DEFAULT_IMAGE_STYLE =
	"vertical 9:16 hyperreal capture, instantly readable mobile composition, dominant foreground subject, believable natural or neutral light, grounded texture, clean background separation";

const FALLBACK_CAMERA_ANGLES = [
	"Low-angle shot",
	"Over-the-shoulder shot",
	"Dutch tilt shot",
	"Extreme close-up",
];

export const GENERIC_SHORT_PHRASES = new Set([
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

export const GENERIC_PLACEHOLDER_PATTERNS = [
	/\bthe central subject\b/i,
	/\bcentral subject\b/i,
	/\bsingle decisive visual moment showing:\s*the central subject\b/i,
	/\bmain subject is clearly isolated\b/i,
	/\beasy to read instantly\b/i,
];

export const META_PROMPT_CLAUSE_PATTERNS = [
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

export const BANNED_IMAGE_PROMPT_PATTERNS = [
	/\bvoici l['']idee cle\b/i,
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
export const GORE_IMAGE_PROMPT_PATTERNS = [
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

export const HUMAN_REFERENCE_PATTERNS = [
	/\b(diver|swimmer|person|people|human|figure|figures|man|woman|boy|girl|presenter|host|observer|narrator|crowd|lounging)\b/i,
	/\b(hand|hands|arm|arms|leg|legs|face|eyes?|mouth|shoulder|torso|body|bodies)\b/i,
	/\b(grasping|staring|looking up|looking down|walking|standing|lounging)\b/i,
	/\bconfusion\b/i,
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

export const VIDEO_VISUAL_STYLE_RULES: Partial<
	Record<CanonicalVisualStyle, VisualStyleRule>
> = {
	none: {
		enforceNoHumans: true,
	},
	historical: {
		positiveImageHints: [
			"historically grounded architecture, props, clothing, and material culture tied to the exact era",
			"one visible historical consequence, public routine, or power shift that makes the moment feel documented rather than mythic",
		],
		positiveVideoHints: [
			"one visible historical consequence, shift in control, or public action becoming legible inside the shot",
		],
	},
	science: {
		positiveImageHints: [
			"a clear visible mechanism, concrete bodily or physical cause and effect, and educational readability",
			"one readable reaction clue proving the mechanism in the same frame",
		],
		positiveVideoHints: [
			"one visible mechanism or reaction becoming obvious during the shot",
			"clear cause then reaction then outcome, without abstract filler",
		],
	},
	documentary: {
		positiveImageHints: [
			"observational realism, believable environment detail, and grounded documentary clarity",
			"one proof detail, trace of labor, or lived routine making the frame feel truly observed",
		],
		positiveVideoHints: [
			"grounded handheld or documentary motion tied to one visible real-world action",
			"one process step, proof detail, or human gesture that feels captured on location",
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
			"a clearly altered reality with one immediate visual divergence from the normal world, but grounded in believable everyday materials and social behavior",
			"ordinary infrastructure, routine, or public behavior proving the changed rule without needing explanation",
		],
		positiveVideoHints: [
			"an immediate hook-first reveal of the changed world or its consequence with grounded physical logic",
			"captured-reality movement showing the altered rule affecting normal life in real time",
		],
	},
	mashup: {
		positiveImageHints: [
			"one impossible but readable collision of worlds, eras, or symbols with specific social, material, or status clues from both sides",
			"one believable shared environment where both worlds visibly coexist at the same time",
		],
		positiveVideoHints: [
			"one sharp reveal making the crossover readable at a glance through grounded behavior or interaction",
			"physical interaction between both world logics, not just stylized contrast",
		],
	},
	absurd: {
		positiveImageHints: [
			"one bold ridiculous visual contradiction that stays easy to understand at a glance, with ordinary behavior, social texture, and hyperreal everyday detail",
		],
		positiveVideoHints: [
			"one comedic reveal or ordinary absurd action that escalates the beat cleanly without losing realism",
		],
	},
	body: {
		positiveImageHints: [
			"visible bodily stress, physical weakness, survival signals, or medical realism made easy to read",
			"hyperreal skin, breath, posture, strain, or contact detail proving the symptom physically",
		],
		positiveVideoHints: [
			"one direct bodily signal or physical response becoming obvious in the shot",
			"body-scale movement and timing that make the physical state feel real rather than performed",
		],
	},
	mental: {
		positiveImageHints: [
			"subjective perception shifts, emotional unease, isolation, or mental strain made visually coherent",
			"believable routine detail, blocking, or environment drift that makes the inner state visible without fantasy polish",
		],
		positiveVideoHints: [
			"one subjective perception shift or emotional drift guiding the motion",
			"subtle repetition, hesitation, gaze error, or spatial unease rather than dramatic acting",
		],
	},
	pov: {
		positiveImageHints: [
			"direct experiential framing, immediate sensory detail, and first-person-feeling immersion",
			"foreground contact, body-scale depth, and believable reach or obstacle distance",
		],
		positiveVideoHints: [
			"an immediate in-the-body reveal with direct sensory motion",
			"physically credible first-person movement tied to balance, reach, contact, or impact distance",
		],
	},
	dreamcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"pastel nostalgia, dreamy emptiness, soft blur, emotionally loaded stillness",
			"remembered-object specificity, faded surfaces, and half-real spatial continuity",
		],
		positiveVideoHints: [
			"a soft drifting move that keeps the scene empty, slow, and emotionally suspended",
			"tiny ambient movement like curtains, reflections, water, haze, or fluorescent shimmer",
		],
		negativeImagePatterns: DREAMCORE_CONFLICT_PATTERNS,
	},
	liminal: {
		enforceNoHumans: true,
		positiveImageHints: [
			"transitional architecture, eerie silence, flat artificial light, unsettling normality",
			"ordinary signage, floor texture, seating, or water detail that should feel safe but does not",
		],
		positiveVideoHints: [
			"a slow architectural glide deepening silence, emptiness, and suspended unease",
			"held-frame wrongness or tiny spatial inconsistency becoming more noticeable over time",
		],
		negativeImagePatterns: LIMINAL_CONFLICT_PATTERNS,
	},
	weirdcore: {
		enforceNoHumans: true,
		positiveImageHints: [
			"strange signage, childlike unease, broken spatial logic, internet-born surrealism",
			"literal wrongness that reads fast: wrong text, wrong object, wrong room logic, wrong smiling cue",
		],
		positiveVideoHints: [
			"an uncanny reveal exposing one broken rule or sign in a readable way",
			"simple wrong motion or system break rather than visual overload",
		],
	},
	analog_horror: {
		enforceNoHumans: true,
		positiveImageHints: [
			"degraded analog media texture, surveillance dread, ominous archival atmosphere",
			"small but undeniable recorded anomaly inside a credible monitored frame",
		],
		positiveVideoHints: [
			"an archival or surveillance move revealing one stronger anomaly or threat clue",
			"evidence accumulation through signal issues, timing drift, or monitored irregularity",
		],
	},
	archive_vhs: {
		enforceNoHumans: true,
		positiveImageHints: [
			"dated documentary texture, recovered recording feel, VHS or broadcast wear, found-footage credibility",
			"real broadcast or tape-document logic, not a generic retro filter",
		],
		positiveVideoHints: [
			"a tape-like reveal that feels like real recovered footage, not polished cinema",
			"period camera behavior, modest zooms, handheld correction, and real recording artifacts",
		],
	},
	ps2: {
		enforceNoHumans: true,
		positiveImageHints: [
			"PS2-era nostalgia, low-poly geometry, foggy digital depth, retro game-space emptiness",
			"one readable level landmark, route, trigger area, or gameplay clue anchoring the frame",
		],
		positiveVideoHints: [
			"an old-game drift through a readable low-poly space with one memorable landmark",
			"controller-like movement, engine logic, or level-response motion instead of cinematic camera language",
		],
	},
	disposable_film: {
		positiveImageHints: [
			"direct flash feel, candid framing, grain, imperfect memory texture, lived-in realism",
			"messy crop, room residue, sweat, blur, red-eye energy, and accidental social timing",
		],
		positiveVideoHints: [
			"a loose candid handheld motion that feels captured in the moment",
			"imperfect memory motion and social timing rather than polished montage rhythm",
		],
	},
	street_interview: {
		positiveImageHints: [
			"raw daytime vertical smartphone street interview, chest-up medium close-up, slight three-quarter angle, interviewer-held microphone entering from the lower side or edge of frame, interviewee never holds the microphone, ordinary public background, calm imperfect daylight, charismatic natural woman, composed expressive face, realistic skin texture, no beauty filter, no cinematic grading, no nighttime reenactment",
		],
		positiveVideoHints: [
			"locked handheld daytime street-interview framing, chest-up medium close-up, interviewer-held microphone remains visible, subject stays planted and speaks naturally with subtle mouth movement, no walking, no push-in, no orbit, no cutaway, no text overlays",
		],
	},
	editorial: {
		positiveImageHints: [
			"intentional styling, sculpted light, premium composition, fashion-image precision",
			"material honesty, strong silhouette, and premium realism without glossy AI luxury sheen",
		],
		positiveVideoHints: [
			"a controlled premium reveal around silhouette, texture, or pose",
			"intentional editorial capture energy rather than perfume-ad cinematic motion",
		],
		negativeImagePatterns: EDITORIAL_CONFLICT_PATTERNS,
	},
};

export const PROMPT_RECIPES: PromptRecipe[] = [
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

// ─── Utility functions ────────────────────────────────────────────────────────

export function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
}

export function includesSearchPhrase(text: string, phrase: string): boolean {
	const haystack = ` ${normalizeSearchText(text)} `;
	const needle = ` ${normalizeSearchText(phrase)} `;
	return haystack.includes(needle);
}

export function includesAnySearchPhrase(
	text: string,
	phrases: string[],
): boolean {
	return phrases.some((phrase) => includesSearchPhrase(text, phrase));
}

export function normalizeConceptText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function cleanPrompt(value?: string | null): string | null {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
}

export function normalizeNarrationText(text?: string | null): string | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;

	return cleaned
		.replace(/\s+/g, " ")
		.replace(/\s+([,.;!?])/g, "$1")
		.trim();
}

export function pickCameraAngle(seed: string): string {
	const value = seed
		.split("")
		.reduce((acc, char) => acc + char.charCodeAt(0), 0);
	return (
		FALLBACK_CAMERA_ANGLES[value % FALLBACK_CAMERA_ANGLES.length] ??
		FALLBACK_CAMERA_ANGLES[0] ??
		"Medium shot"
	);
}

export function hasAnyKeyword(text: string, keywords: string[]): boolean {
	return keywords.some((keyword) => text.includes(keyword));
}

export function hasKeywordRegex(text: string, patterns: RegExp[]): boolean {
	return patterns.some((pattern) => pattern.test(text));
}

export function getVisualStyleRule(
	visualStyle?: VideoVisualStyle,
): VisualStyleRule | undefined {
	const normalizedStyle = normalizeVideoVisualStyle(visualStyle);
	return VIDEO_VISUAL_STYLE_RULES[normalizedStyle];
}

export function getContextText(
	parts: Array<string | null | undefined>,
): string {
	return parts.filter(Boolean).join(" ").trim();
}

export function getSceneSignalFragments(
	sceneSignals?: SceneSignalMap | null,
): string[] {
	if (!sceneSignals) return [];
	return Object.values(sceneSignals)
		.map((value) => cleanPrompt(value))
		.filter((value): value is string => Boolean(value));
}

export function matchPromptRecipe(text: string): PromptRecipe | null {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return null;
	return (
		PROMPT_RECIPES.find((recipe) =>
			recipe.patterns.some((pattern) => pattern.test(cleaned)),
		) ?? null
	);
}

export function getStyleLabel(
	visualStyle?: VideoVisualStyle,
): CanonicalVisualStyle {
	return normalizeVideoVisualStyle(visualStyle);
}

export function isMetaPromptClause(clause: string): boolean {
	return META_PROMPT_CLAUSE_PATTERNS.some((pattern) => pattern.test(clause));
}

export function containsHumanReference(text?: string | null): boolean {
	const cleaned = cleanPrompt(text);
	if (!cleaned) return false;

	return HUMAN_REFERENCE_PATTERNS.some((pattern) => pattern.test(cleaned));
}

export function cleanFragment(fragment: string): string {
	return fragment
		.trim()
		.replace(/^[,.;:\s]+/, "")
		.replace(/[.]+$/g, "")
		.replace(/\s{2,}/g, " ");
}

export function filterPromptClauses(clauses: string[]): string[] {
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

export function dedupeClauses(
	fragments: (string | null | undefined)[],
): string[] {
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

export function splitIntoClauses(text: string): string[] {
	return text
		.split(/[,.;\n]+/)
		.map((clause) => clause.trim())
		.filter(Boolean);
}

export const VIDEO_PROMPT_MAX_CLAUSES: Record<SceneDurationOption, number> = { 3: 3, 5: 6, 7: 8, 10: 10 };

export function clampVideoPromptClauses(
	videoPrompt: string | null | undefined,
	duration: SceneDurationOption,
): string | null {
	if (!videoPrompt) return null;
	// Normalize sentence separators to commas so the clamp applies regardless of model output format
	const normalized = videoPrompt
		.replace(/[.!?]+\s+/g, ", ")
		.replace(/[.!?]+$/, "")
		.replace(/,\s*,+/g, ", ")
		.trim();
	const clauses = normalized.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
	const max = VIDEO_PROMPT_MAX_CLAUSES[duration];
	return clauses.slice(0, max).join(", ");
}

export function joinUniquePromptSegments(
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

export function normalizedPromptKey(value: string | null | undefined): string {
	const cleaned = cleanPrompt(value);
	if (!cleaned) return "";

	return cleaned
		.toLowerCase()
		.replace(/[.,;:!?]+/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

export function appendPromptSegmentIfMissing(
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

export function isNarrationThin(
	narration: string | null | undefined,
	duration: SceneDurationOption,
): boolean {
	const cleaned = cleanPrompt(narration);
	if (!cleaned) return true;

	const words = cleaned.split(/\s+/).filter(Boolean);
	const minWords = duration === 10 ? 10 : duration === 7 ? 8 : duration === 3 ? 3 : 6;
	const minCharacters = duration === 10 ? 74 : duration === 7 ? 52 : duration === 3 ? 18 : 36;

	return words.length < minWords || cleaned.length < minCharacters;
}

export function isPromptTooThin(prompt: string): boolean {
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

export function isPromptGenericPlaceholder(prompt: string): boolean {
	const normalized = prompt.trim();
	if (!normalized) return true;

	return GENERIC_PLACEHOLDER_PATTERNS.some((pattern) =>
		pattern.test(normalized),
	);
}

// ─── Inference functions (used by both image and video resolvers) ─────────────

export function inferSubjectFocus(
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
				? "a real environment with one concrete proof or trace of labor at the center of the frame"
				: "one real-world subject, gesture, or process beat caught like observed evidence";
		case "science":
			return "the visible mechanism, reaction, or body-state clue at the center of the explanation";
		case "construction":
			return "the current chantier stage as the dominant focal point";
		case "before_after":
			return "the exact contrast point between the old state and the transformed result";
		case "restoration":
			return "the damaged material at the exact moment of repair";
		case "makeover":
			return "the upgraded subject at the most readable reveal moment";
		case "what_if":
			return "the altered-world detail proving the changed premise instantly inside a believable everyday reality";
		case "mashup":
			return "the impossible crossover subject making both worlds readable in the same believable real moment";
		case "absurd":
			return "the impossible subject or contradiction behaving like it belongs in an ordinary social scene";
		case "body":
			return "the bodily signal, strain, or physical symptom that the viewer can read instantly in the body";
		case "mental":
			return "the visual clue carrying the perception shift, fixation, or emotional unease";
		case "pov":
			return "the direct first-person focal action happening in the immediate foreground at body scale";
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
		case "street_interview":
			return "the interviewee chest-up in a daytime raw phone street interview frame with an interviewer-held microphone";
		case "editorial":
			return "the styled subject, silhouette, or texture carrying the premium image";
		case "historical":
			return "the historical actor, place, or public consequence proving the event at a glance";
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

export function inferActionFocus(
	text: string,
	visualStyle?: VideoVisualStyle,
): string {
	const recipe = matchPromptRecipe(text);
	if (recipe) return recipe.action;

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return "one real-world gesture, proof detail, or process step is clearly visible";
		case "science":
			return "a cause, reaction, or mechanism becomes obvious through one readable physical change";
		case "construction":
			return "tools, materials, or structure make the next build stage physically obvious";
		case "before_after":
			return "the old state and the upgraded result collide in one readable transformation beat";
		case "restoration":
			return "one tactile repair gesture shows wear turning into renewal";
		case "makeover":
			return "one styling or reveal gesture makes the upgrade desirable instantly";
		case "what_if":
			return "the altered rule of reality becomes visible through one believable consequence or routine";
		case "mashup":
			return "two incompatible worlds interact in one impossible but socially readable everyday beat";
		case "absurd":
			return "one ordinary social behavior makes the absurd subject feel strangely routine";
		case "body":
			return "the physical response is visible through breath, tension, weakness, pain, balance, or grip";
		case "mental":
			return "the frame reveals a perception shift, fixation, hesitation, isolation, or emotional drift";
		case "pov":
			return "the viewer feels dropped directly into the action as it happens through body-scale movement and contact";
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
		case "street_interview":
			return "the interviewee stays planted and visibly speaks to the interviewer with tiny natural facial movement";
		case "editorial":
			return "light, pose, or fabric produces one clean premium visual beat";
		case "historical":
			return "the next concrete historical action, mechanism, or public consequence is visible at a glance";
		case "none":
			return "one clear action or reaction is readable at a glance on mobile with no visual noise";
		default:
			return "one decisive action or reveal is immediately understandable";
	}
}

export function inferEnvironmentFocus(
	text: string,
	visualStyle?: VideoVisualStyle,
): string {
	const recipe = matchPromptRecipe(text);
	if (recipe) return recipe.environment;

	switch (getStyleLabel(visualStyle)) {
		case "documentary":
			return "a believable real environment with usable depth, concrete context, and evidence of lived routine or labor";
		case "science":
			return "a grounded explanatory space that supports the mechanism without clutter and keeps the reaction readable";
		case "construction":
			return "a chantier or build environment with clear spatial continuity";
		case "before_after":
			return "the same real space or object shown at both its worst and its upgraded state";
		case "makeover":
			return "a polished real-world setting that makes the upgrade feel desirable and premium";
		case "restoration":
			return "the damaged material, surface, or object itself as the entire environment";
		case "what_if":
			return "a normal-looking world made visibly different by one altered rule and its everyday consequences";
		case "mashup":
			return "a shared believable space where both worlds are visible at once through real props, status, and routine";
		case "absurd":
			return "a lived-in everyday environment whose realism makes the contradiction hit harder";
		case "body":
			return "a grounded human-scale environment intensifying the physical signal without theatrical staging";
		case "mental":
			return "a believable space reflecting the subjective perception shift without becoming muddy or purely symbolic";
		case "pov":
			return "an immediate first-person space with strong foreground depth, contact distance, and believable obstacles";
		case "dreamcore":
			return "a nostalgic empty memory-space washed in soft light and held together by one remembered detail";
		case "liminal":
			return "an empty transitional space under flat or fluorescent light with one harmless detail that feels wrong";
		case "weirdcore":
			return "an uncanny but readable internet-born environment governed by one literal wrong rule";
		case "analog_horror":
			return "a degraded institutional or surveillance environment where recorded evidence still feels credible";
		case "archive_vhs":
			return "a dated recorded environment with documentary credibility and pre-existing tape logic";
		case "ps2":
			return "a foggy low-poly game-space with sparse geometry and one clear level landmark";
		case "disposable_film":
			return "a lived-in real moment lit like a candid flash memory with social mess still visible";
		case "street_interview":
			return "an ordinary daytime street, sidewalk, campus, or public place seen from a close phone-interview distance";
		case "editorial":
			return "a controlled premium environment with sculpted light and clean depth";
		case "historical":
			return "the exact period environment anchored with concrete historical clues and visible public consequence";
		case "none":
			return "a clean uncluttered environment that supports the subject without competing";
		default:
			return "a clear environment that supports the scene without stealing focus";
	}
}

export function inferDetailHints(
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
				"proof or labor trace",
			];
		case "science":
			return [
				"reaction cue",
				"supporting instrument or body sign",
				"clean cause-and-effect clue",
				"visible outcome cue",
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
				"believable everyday texture",
			];
		case "mashup":
			return [
				"world A clue",
				"world B clue",
				"shared impossible object",
				"social or status marker",
			];
		case "absurd":
			return [
				"ordinary prop or accessory",
				"attitude or expression clue",
				"social status marker",
				"clear everyday texture",
			];
		case "body":
			return [
				"breath or pulse cue",
				"muscle tension",
				"skin or posture signal",
				"contact or balance detail",
			];
		case "mental":
			return [
				"isolation or fixation cue",
				"subjective distortion",
				"routine-disruption detail",
				"coherent unease",
			];
		case "pov":
			return [
				"foreground hands or object",
				"depth cue",
				"immediate sensory clue",
				"contact or impact distance",
			];
		case "dreamcore":
			return [
				"pastel wash",
				"soft blur",
				"empty seating or hallway",
				"remembered object cue",
			];
		case "liminal":
			return [
				"fluorescent light",
				"empty signage",
				"too-clean floor",
				"wrong ordinary detail",
			];
		case "weirdcore":
			return [
				"wrong sign",
				"odd text",
				"plastic object",
				"literal wrongness cue",
			];
		case "analog_horror":
			return [
				"tape noise",
				"surveillance angle",
				"institutional cue",
				"evidence anomaly",
			];
		case "archive_vhs":
			return [
				"timestamp or wear",
				"broadcast artifact",
				"archival clue",
				"pre-existing tape cue",
			];
		case "ps2":
			return ["low-poly landmark", "fog depth", "retro texture", "level-route cue"];
		case "disposable_film":
			return ["direct flash", "grain", "imperfect crop", "social residue"];
		case "street_interview":
			return [
				"interviewer-held microphone",
				"real skin texture",
				"casual stylish clothes",
				"ordinary daytime street background",
			];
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
				"public consequence cue",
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

// ─── Style resolver (used by image resolver only, but depends purely on shared constants) ─

export function resolveStyleString(options?: {
	template?: VideoTemplate;
	visualStyle?: VideoVisualStyle;
	style?: string | null;
}): string {
	const normalizedStyle = normalizeVideoVisualStyle(options?.visualStyle);
	if (normalizedStyle === "street_interview") {
		return VIDEO_VISUAL_STYLE_STYLES[normalizedStyle];
	}

	const explicitStyle = cleanPrompt(options?.style);
	if (explicitStyle) return explicitStyle;

	const parts = [
		options?.template ? VIDEO_TEMPLATE_STYLES[options.template] : null,
		VIDEO_VISUAL_STYLE_STYLES[normalizedStyle],
	].filter(Boolean);

	return parts.join(", ") || DEFAULT_IMAGE_STYLE;
}
