import type {
	CanonicalVisualStyle,
	PlannedScene,
	PromptContinuityPack,
} from "./decomposeRules";
import type { TransformProfile } from "./transformProfiles";

interface TransformStageDefinition {
	stage: string;
	goal: string;
	intent: PlannedScene["intent"];
	energy: PlannedScene["energy"];
	ambience: string;
}

export function getTransformContinuityPackDefinition(
	profile: TransformProfile,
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
		case "facade":
			return {
				continuityFocus:
					"Keep the same building exterior, facade geometry, and street context coherent while the renovation progresses across scenes.",
				requiredElements: [
					"same building face and street context in each scene",
					"visible facade renovation stage per scene",
					"exterior materials, scaffolding, paint, render, or window details as appropriate",
					"strong before-to-after readability",
				],
				forbiddenElements: [
					...commonForbidden,
					"indoor renovation cues that break exterior context",
					"unrelated interiors or rooms",
				],
				imageTemplate:
					"camera angle + facade renovation stage + visible exterior action + building continuity + materials/tools + grounded realism",
				videoTemplate:
					"one clean exterior reveal move tied to scaffolding, rendering, painting, or final facade payoff",
			};
		case "outdoor":
			return {
				continuityFocus:
					"Keep the same yard, garden, or outdoor space layout coherent while the build or landscaping progresses across scenes.",
				requiredElements: [
					"same outdoor environment identity across scenes",
					"clear outdoor build or landscaping stage per scene",
					"visible materials, ground treatment, decking, planting, or furniture depending on stage",
					"strong before-to-after readability",
				],
				forbiddenElements: [
					...commonForbidden,
					"indoor renovation cues that break the outdoor context",
					"unrelated indoor spaces",
				],
				imageTemplate:
					"camera angle + outdoor build stage + visible landscaping or construction action + yard continuity + materials/tools + grounded realism",
				videoTemplate:
					"one grounded outdoor build move tied to groundwork, structure, finishing, or final outdoor reveal",
			};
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

export function getTransformStageDefinitions(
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
			return [
				{
					stage: "existing_room",
					goal: "Existing kitchen",
					intent: "hook",
					energy: "urgent",
					ambience:
						"dated kitchen footprint, cabinetry and appliance layout clearly established",
				},
				{
					stage: "strip_out",
					goal: "Demolition",
					intent: "escalation",
					energy: "driven",
					ambience:
						"cabinets removed, surfaces stripped, same kitchen under active transformation",
				},
				{
					stage: "build_back",
					goal: "Installation",
					intent: "development",
					energy: "driven",
					ambience:
						"new cabinetry, counters, or tiling taking shape with clear layout continuity",
				},
				{
					stage: "styling",
					goal: "Finishing",
					intent: "reveal",
					energy: "rising",
					ambience:
						"fixtures, lighting, and appliances making the kitchen feel premium and livable",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"completed kitchen, polished materials, strong before-after payoff",
				},
			];
		case "bathroom":
			return [
				{
					stage: "existing_room",
					goal: "Existing bathroom",
					intent: "hook",
					energy: "urgent",
					ambience:
						"plain or dated bathroom identity established, fixtures clearly visible",
				},
				{
					stage: "strip_out",
					goal: "Demolition",
					intent: "escalation",
					energy: "driven",
					ambience:
						"surfaces opened up, old fixtures removed, same bathroom under active work",
				},
				{
					stage: "build_back",
					goal: "Waterproofing and tile",
					intent: "development",
					energy: "driven",
					ambience:
						"tile, waterproofing, and structure details making progress with clear bathroom continuity",
				},
				{
					stage: "styling",
					goal: "Fixture finishing",
					intent: "reveal",
					energy: "rising",
					ambience:
						"vanity, shower, and hardware bringing the room toward a finished premium feel",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"completed bathroom, refined materials, strong before-after payoff",
				},
			];
		case "facade":
			return [
				{
					stage: "existing_facade",
					goal: "Existing facade",
					intent: "hook",
					energy: "urgent",
					ambience:
						"aged building exterior, visible surface defects, street context clearly established",
				},
				{
					stage: "preparation",
					goal: "Preparation",
					intent: "escalation",
					energy: "driven",
					ambience:
						"scaffolding up, surface stripping, active chantier, same building context maintained",
				},
				{
					stage: "main_work",
					goal: "Main facade work",
					intent: "development",
					energy: "driven",
					ambience:
						"new render or paint underway, visible improvement, workers at height",
				},
				{
					stage: "details",
					goal: "Finishing details",
					intent: "reveal",
					energy: "rising",
					ambience:
						"windows, trim, signage, lighting - facade personality coming together",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"fully renovated facade, strong before-after payoff, restored street presence",
				},
			];
		case "outdoor":
			return [
				{
					stage: "site_layout",
					goal: "Site layout",
					intent: "hook",
					energy: "urgent",
					ambience:
						"marked outdoor footprint, survey stakes, string lines, pre-build clarity",
				},
				{
					stage: "groundwork",
					goal: "Groundwork",
					intent: "escalation",
					energy: "driven",
					ambience:
						"active site prep, leveling, drainage, foundations clearly visible",
				},
				{
					stage: "structure",
					goal: "Structure",
					intent: "development",
					energy: "driven",
					ambience:
						"decking frame, pergola, paving blocks, or retaining structure rising clearly",
				},
				{
					stage: "finishing",
					goal: "Finishing",
					intent: "reveal",
					energy: "rising",
					ambience:
						"planting, furniture, lighting - outdoor space becoming livable",
				},
				{
					stage: "reveal",
					goal: "Final reveal",
					intent: "payoff",
					energy: "decisive",
					ambience:
						"completed outdoor space, warm lighting, strong before-after payoff in the same yard",
				},
			];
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

export type { TransformStageDefinition };
