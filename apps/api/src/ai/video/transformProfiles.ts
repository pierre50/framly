import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
} from "./decomposeRules";

export type TransformProfile =
	| "pool"
	| "interior_room"
	| "kitchen"
	| "bathroom"
	| "generic_build";

interface TransformStageBlueprint {
	stage: string;
	narration: string;
	imagePrompt: string;
	videoPrompt: string;
}

interface TransformStageDefinition {
	stage: string;
	goal: string;
	intent: PlannedScene["intent"];
	energy: PlannedScene["energy"];
	ambience: string;
}

function normalize(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function detectTransformProfile(prompt: string): TransformProfile {
	const text = normalize(prompt);

	if (
		(text.includes("piscine") || text.includes("pool")) &&
		[
			"construction",
			"enterree",
			"in-ground",
			"terrain plat",
			"excavation",
			"terrassement",
			"chantier",
		].some((keyword) => text.includes(keyword))
	) {
		return "pool";
	}

	if (
		["cuisine", "kitchen", "ilot central", "cabinetry", "backsplash"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "kitchen";
	}

	if (
		["salle de bain", "bathroom", "douche", "vanity", "tile shower"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "bathroom";
	}

	if (
		["chambre", "room", "bedroom", "interior", "piece", "mur", "flooring"].some(
			(keyword) => text.includes(keyword),
		)
	) {
		return "interior_room";
	}

	return "generic_build";
}

export function getTransformContinuityPack(
	profile: TransformProfile,
	visualStyle: CanonicalVisualStyle,
): PromptContinuityPack {
	const commonForbidden = [
		"liminal emptiness",
		"dreamcore atmosphere",
		"impossible architecture",
		"absurd context",
	];

	switch (profile) {
		case "pool":
			return {
				continuityFocus:
					"Keep the same backyard, pool footprint, house context, and chantier progression coherent across scenes.",
				requiredElements: [
					"visible pool-build stage in each scene",
					"backyard continuity and residential context",
					"tools, rebar, excavation, shell, coping, or water depending on the stage",
					"strong before-to-after readability",
				],
				forbiddenElements: [
					...commonForbidden,
					"indoor pool liminal imagery",
					"brick walls unrelated to pool shell",
					"paint-roller renovation clichés",
				],
				imageTemplate:
					"camera angle + pool construction stage + visible action + backyard continuity + tools/materials + grounded realism",
				videoTemplate:
					"one grounded chantier move tied to excavation, shell build, finishing, or final reveal",
			};
		case "interior_room":
			return {
				continuityFocus:
					"Keep the same room layout, walls, windows, and renovation progression coherent across scenes.",
				requiredElements: [
					"same room identity across scenes",
					"clear renovation stage per scene",
					"visible materials, demolition traces, flooring, paint, or furnishing depending on stage",
				],
				forbiddenElements: [
					...commonForbidden,
					"outdoor chantier cues that break the room logic",
				],
				imageTemplate:
					"camera angle + room renovation stage + visible work or upgrade + room continuity details + materials/tools + grounded realism",
				videoTemplate:
					"one readable renovation move tied to demolition, installation, finishing, or reveal inside the same room",
			};
		case "kitchen":
			return {
				continuityFocus:
					"Keep the same kitchen layout, cabinetry lines, appliances, and renovation progression coherent across scenes.",
				requiredElements: [
					"same kitchen footprint across scenes",
					"clear cabinetry, countertop, tiling, or appliance stage",
					"strong before-to-after readability",
				],
				forbiddenElements: [
					...commonForbidden,
					"unrelated bedroom or bathroom details",
				],
				imageTemplate:
					"camera angle + kitchen renovation stage + visible cabinetry/appliance action + layout continuity + materials/fixtures + grounded realism",
				videoTemplate:
					"one clean renovation move tied to demolition, installation, finishing, or final kitchen reveal",
			};
		case "bathroom":
			return {
				continuityFocus:
					"Keep the same bathroom footprint, shower/vanity location, and build progression coherent across scenes.",
				requiredElements: [
					"same bathroom identity across scenes",
					"clear waterproofing, tiling, fixture, or finishing stage",
					"visible transformation from plain or damaged to finished",
				],
				forbiddenElements: [
					...commonForbidden,
					"kitchen cabinetry language",
					"outdoor chantier imagery",
				],
				imageTemplate:
					"camera angle + bathroom renovation stage + visible fixture/tile/waterproofing action + layout continuity + materials + grounded realism",
				videoTemplate:
					"one readable bathroom-renovation move tied to demolition, tiling, fixture install, or final reveal",
			};
		case "generic_build":
		default:
			return {
				continuityFocus:
					"Keep the same site or room identity coherent while the build or renovation progresses physically across scenes.",
				requiredElements: [
					"one clear transformation stage per scene",
					"persistent environment continuity",
					"visible tools, materials, and physical progress",
				],
				forbiddenElements: commonForbidden,
				imageTemplate:
					"camera angle + transformation stage + visible action + environment continuity + materials/tools + grounded realism",
				videoTemplate:
					"one grounded transformation move tied to the next physical stage or final reveal",
			};
	}
}

function getTransformStageBlueprints(
	profile: TransformProfile,
	style: string,
): TransformStageBlueprint[] {
	switch (profile) {
		case "pool":
			return [
				{
					stage: "site_prep",
					narration:
						"Tout commence sur un terrain parfaitement plat. Le jardin est mesuré, tracé et préparé avant le premier coup de pelle.",
					imagePrompt: `High-angle shot of a clean suburban backyard with bright layout strings, wooden stakes, spray-paint markings showing the future in-ground pool footprint, measuring tape and chantier tools visible, modern house facade in background, clear pre-build setup, ${style}`,
					videoPrompt:
						"Slow push in over the marked ground as the pool footprint becomes obvious",
				},
				{
					stage: "excavation",
					narration:
						"Le terrassement change tout. La terre s'ouvre et le volume du futur bassin devient enfin visible.",
					imagePrompt: `Low-angle shot of an excavator digging a deep pool pit in the same residential backyard, fresh soil mounds, exposed earth layers, workers guiding the operation, active chantier energy, clear physical progression, ${style}`,
					videoPrompt:
						"Grounded follow move tracking the excavator arm as fresh soil opens the pool pit",
				},
				{
					stage: "structure",
					narration:
						"Le vrai squelette du bassin apparaît. Ferraillage, coffrage et réseaux techniques préparent la structure finale.",
					imagePrompt: `Over-the-shoulder shot into the pool shell with dense rebar grid, concrete formwork, plumbing lines and chantier tools visible, same backyard and house context, methodical construction detail, ${style}`,
					videoPrompt:
						"Slow crane down revealing rebar, formwork, and plumbing lines inside the pool shell",
				},
				{
					stage: "finishing",
					narration:
						"Les finitions transforment le chantier en espace de vie. Margelles, terrasse et abords rendent le projet lisible d'un seul regard.",
					imagePrompt: `Wide shot of the nearly finished backyard pool with pale stone coping, clean deck installation, leveled landscaping, water beginning to fill, premium residential finishing details, ${style}`,
					videoPrompt:
						"Smooth lateral reveal along the coping and deck as the finished pool space comes together",
				},
				{
					stage: "reveal",
					narration:
						"Le reveal final change complètement le jardin. L'eau turquoise et les lignes nettes remplacent enfin le simple terrain plat du départ.",
					imagePrompt: `Golden-hour hero shot of a finished luxury in-ground pool in the same backyard, turquoise water, immaculate terrace, subtle landscape lighting, strong before-after payoff, ${style}`,
					videoPrompt:
						"Slow dolly back revealing the full backyard transformation and finished pool in one satisfying payoff",
				},
			];
		case "interior_room":
			return [
				{
					stage: "existing_room",
					narration:
						"La pièce existe encore dans son état d'origine. Volumes, lumière et défauts sont visibles avant le début des travaux.",
					imagePrompt: `Wide shot of an ordinary bedroom before renovation, dated walls, bare flooring, existing window light, same room layout clearly visible, grounded residential realism, ${style}`,
					videoPrompt:
						"Slow push in through the empty room as the starting condition becomes clear",
				},
				{
					stage: "strip_out",
					narration:
						"Le chantier commence par vider et préparer la pièce. Les anciens éléments disparaissent pour laisser place à la transformation.",
					imagePrompt: `Grounded interior renovation shot of the same room mid-demolition, stripped walls, removed trim, exposed subfloor or patching work, tools and dust sheets visible, ${style}`,
					videoPrompt:
						"Grounded handheld follow move through the room as old finishes are stripped away",
				},
				{
					stage: "build_back",
					narration:
						"Les nouveaux matériaux prennent place. Sol, murs et détails principaux redonnent une structure claire à la pièce.",
					imagePrompt: `Medium-wide shot of the same room during rebuild, fresh wall treatment, flooring installation, trim pieces and tools in place, layout continuity clearly preserved, ${style}`,
					videoPrompt:
						"Smooth reveal move across the room as new flooring and wall details take shape",
				},
				{
					stage: "styling",
					narration:
						"Les finitions et le mobilier changent l'ambiance. La pièce devient enfin cohérente et prête à vivre.",
					imagePrompt: `Wide shot of the nearly finished bedroom with fresh paint, clean flooring, installed lighting, bed or core furnishing coming in, same room layout now polished, ${style}`,
					videoPrompt:
						"Slow lateral move revealing the finished finishes and furnishing details across the room",
				},
				{
					stage: "reveal",
					narration:
						"Le reveal final montre une vraie métamorphose. La chambre rénovée paraît plus nette, plus lumineuse et totalement habitée.",
					imagePrompt: `Hero shot of the completed renovated bedroom, cohesive palette, finished bed setup, styled lighting, crisp textures and strong before-after payoff in the same room, ${style}`,
					videoPrompt:
						"Slow dolly back revealing the full bedroom transformation in one clean final payoff",
				},
			];
		case "kitchen":
		case "bathroom":
		case "generic_build":
		default:
			return [
				{
					stage: "starting_state",
					narration:
						"Le point de départ est lisible immédiatement. L'espace existe encore dans son état brut ou daté avant la transformation.",
					imagePrompt: `Wide shot of the existing space before renovation, clearly readable layout, visible dated or unfinished state, same environment identity established, ${style}`,
					videoPrompt:
						"Slow push in revealing the original state of the space before transformation begins",
				},
				{
					stage: "work_begins",
					narration:
						"Les travaux commencent. Le lieu change physiquement et le chantier devient enfin visible.",
					imagePrompt: `Grounded renovation scene showing the same space during active work, visible tools, materials, stripped surfaces or demolition traces, strong transformation energy, ${style}`,
					videoPrompt:
						"Grounded follow move revealing the first visible stage of the renovation work",
				},
				{
					stage: "structure",
					narration:
						"La transformation se structure. Les nouveaux matériaux et éléments principaux redéfinissent le lieu.",
					imagePrompt: `Mid-build shot of the same space with visible structural or installation progress, materials and tools in place, continuity of layout preserved, ${style}`,
					videoPrompt:
						"Smooth reveal move showing the next clear structural or installation stage",
				},
				{
					stage: "finishing",
					narration:
						"Les finitions rendent le résultat lisible. Le chantier laisse place à un espace presque terminé.",
					imagePrompt: `Nearly finished renovation shot of the same space with clean finishes, installed key elements, reduced chantier mess, clear transformation payoff building, ${style}`,
					videoPrompt:
						"Slow lateral reveal as the finishing details bring the transformed space together",
				},
				{
					stage: "reveal",
					narration:
						"Le reveal final montre la transformation complète. L'avant a disparu derrière un résultat net et cohérent.",
					imagePrompt: `Hero reveal shot of the completed transformed space, clean final materials, cohesive styling, strong before-after payoff and same environment identity preserved, ${style}`,
					videoPrompt:
						"Slow dolly back revealing the full final transformation in one satisfying payoff",
				},
			];
	}
}

function getTransformStageDefinitions(
	profile: TransformProfile,
): TransformStageDefinition[] {
	switch (profile) {
		case "pool":
			return [
				{
					stage: "site_prep",
					goal: "Site prep",
					intent: "hook",
					energy: "urgent",
					ambience:
						"clear chantier setup, marked site, visible backyard continuity, before-build readability",
				},
				{
					stage: "excavation",
					goal: "Excavation",
					intent: "escalation",
					energy: "driven",
					ambience:
						"active terrassement, excavator motion, fresh soil, strong physical change",
				},
				{
					stage: "structure",
					goal: "Structure",
					intent: "development",
					energy: "driven",
					ambience:
						"rebar, formwork, plumbing lines, methodical technical build progression",
				},
				{
					stage: "finishing",
					goal: "Finishing",
					intent: "reveal",
					energy: "rising",
					ambience:
						"coping, decking, water fill, premium finishing details, site becoming livable",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"finished luxury pool, turquoise water, clean terrace, strong before-after payoff",
				},
			];
		case "interior_room":
			return [
				{
					stage: "existing_room",
					goal: "Existing room",
					intent: "hook",
					energy: "urgent",
					ambience:
						"dated room identity, visible defects, same room layout clearly established",
				},
				{
					stage: "strip_out",
					goal: "Strip out",
					intent: "escalation",
					energy: "driven",
					ambience:
						"active renovation, stripped surfaces, tools visible, same room under transformation",
				},
				{
					stage: "build_back",
					goal: "Build back",
					intent: "development",
					energy: "driven",
					ambience:
						"new flooring, fresh walls, trim details, coherent room rebuild progression",
				},
				{
					stage: "styling",
					goal: "Styling",
					intent: "reveal",
					energy: "rising",
					ambience:
						"finishing details, furnishings arriving, same room turning polished and livable",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"completed renovated bedroom, crisp textures, clean styling, strong before-after payoff",
				},
			];
		case "kitchen":
		case "bathroom":
		case "generic_build":
		default:
			return [
				{
					stage: "starting_state",
					goal: "Starting state",
					intent: "hook",
					energy: "urgent",
					ambience:
						"clearly readable original state, same environment identity established immediately",
				},
				{
					stage: "work_begins",
					goal: "Work begins",
					intent: "escalation",
					energy: "driven",
					ambience:
						"active renovation or build work, visible tools and materials, first major physical change",
				},
				{
					stage: "structure",
					goal: "Structure",
					intent: "development",
					energy: "driven",
					ambience:
						"main build or installation phase, clear structural progress, same environment continuity",
				},
				{
					stage: "finishing",
					goal: "Finishing",
					intent: "reveal",
					energy: "rising",
					ambience:
						"finishing details, reduced chantier noise, strong transformation becoming legible",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"fully transformed space, cohesive styling or build completion, strong before-after payoff",
				},
			];
	}
}

function compressTransformStages(
	definitions: TransformStageDefinition[],
	sceneCount: number,
): TransformStageDefinition[] {
	const safeCount = Math.max(1, Math.min(sceneCount, definitions.length));
	if (safeCount === definitions.length) return definitions;
	if (safeCount === 4 && definitions.length >= 5) {
		return [
			definitions[0]!,
			definitions[1]!,
			definitions[2]!,
			{
				...definitions[4]!,
				stage: `${definitions[3]!.stage}_${definitions[4]!.stage}`,
				goal: "Finishing + reveal",
				intent: "payoff",
				energy: "decisive",
				ambience: `${definitions[3]!.ambience}; ${definitions[4]!.ambience}`,
			},
		];
	}
	if (safeCount === 3 && definitions.length >= 5) {
		return [
			definitions[0]!,
			{
				...definitions[2]!,
				stage: `${definitions[1]!.stage}_${definitions[2]!.stage}`,
				goal: "Build progression",
				intent: "development",
				energy: "driven",
				ambience: `${definitions[1]!.ambience}; ${definitions[2]!.ambience}`,
			},
			definitions[4]!,
		];
	}
	return definitions.slice(0, safeCount);
}

export function buildTransformFallbackScene(
	profile: TransformProfile,
	scene: PlannedScene,
	style: string,
): FakeSceneContent {
	const blueprints = getTransformStageBlueprints(profile, style);
	const maxIndex = blueprints.length - 1;
	const stageIndex =
		blueprints.length === 1
			? 0
			: Math.min(
					maxIndex,
					Math.round(((scene.order - 1) / Math.max(1, 5 - 1)) * maxIndex),
				);
	return (
		blueprints[stageIndex] ?? {
			stage: "reveal",
			narration:
				"La transformation progresse par étapes lisibles jusqu'au reveal final.",
			imagePrompt: `Grounded transformation scene with visible progress and strong before-after readability, ${style}`,
			videoPrompt:
				"Slow reveal move showing the next clear stage of the physical transformation",
		}
	);
}

export function resolveTransformScenePlan(
	profile: TransformProfile,
	targetDurationSeconds?: 15 | 30 | 45 | 60,
	sceneCount?: 1 | 2 | 3 | 4 | 5 | 6 | 7,
): PlannedScene[] {
	const presetDurations: Record<15 | 30 | 45 | 60, Array<5 | 7 | 10>> = {
		15: [5, 5, 5],
		30: [5, 7, 10, 7],
		45: [5, 7, 10, 7, 10],
		60: [5, 7, 10, 10, 10],
	};

	const desiredCount =
		sceneCount ??
		(targetDurationSeconds
			? presetDurations[targetDurationSeconds]?.length
			: 4) ??
		4;
	const stages = compressTransformStages(
		getTransformStageDefinitions(profile),
		desiredCount,
	);
	const durations =
		(targetDurationSeconds ? presetDurations[targetDurationSeconds] : null) ??
		Array.from(
			{ length: stages.length },
			(_, index) =>
				(index === 0 || index === stages.length - 1 ? 5 : 7) as 5 | 7 | 10,
		);

	return stages.map((stage, index) => ({
		order: index + 1,
		duration: durations[index] ?? 7,
		goal: stage.goal,
		intent: stage.intent,
		energy: stage.energy,
		ambience: stage.ambience,
	}));
}
