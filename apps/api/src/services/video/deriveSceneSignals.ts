import type { SceneSignalMap, VideoSubcategory, VideoVisualStyle } from "@framly/shared";
import { normalizeVideoVisualStyle } from "@framly/shared";

type CanonicalVisualStyle = Exclude<
	VideoVisualStyle,
	"readable" | "cinematic" | "dream" | "surreal"
>;

interface SceneSignalDeriveInput {
	narration?: string | null;
	sceneKeyword?: string | null;
	visualSubject?: string | null;
	discoveryPoint?: string | null;
	motionBeat?: string | null;
	locationAnchor?: string | null;
	transitionType?: string | null;
	sceneSignals?: SceneSignalMap | null;
	intent?: string | null;
	goal?: string | null;
	energy?: string | null;
	ambience?: string | null;
	sourcePrompt?: string | null;
	visualStyle?: VideoVisualStyle;
	subCategory?: VideoSubcategory | null;
}

function clean(value?: string | null): string | null {
	const cleaned = value?.trim().replace(/\s+/g, " ");
	return cleaned ? cleaned : null;
}

function compact(value?: string | null, maxWords = 12): string | null {
	const cleaned = clean(value);
	if (!cleaned) return null;
	return cleaned.split(/\s+/).slice(0, maxWords).join(" ");
}

function contextText(input: SceneSignalDeriveInput): string {
	return [
		input.sourcePrompt,
		input.narration,
		input.sceneKeyword,
		input.visualSubject,
		input.discoveryPoint,
		input.motionBeat,
		input.locationAnchor,
		input.goal,
		input.intent,
		input.energy,
		input.ambience,
	]
		.filter(Boolean)
		.join(" ")
		.toLowerCase();
}

function inferCameraDistance(text: string): string | null {
	if (/\b(macro|tiny|close texture|micro|detail)\b/i.test(text)) return "macro";
	if (/\b(close|hands|face|object detail)\b/i.test(text)) return "close";
	if (/\b(wide|hall|room|landscape|full space|arena)\b/i.test(text)) return "wide";
	return "medium";
}

function inferRevealTiming(input: SceneSignalDeriveInput): string | null {
	const transition = input.transitionType?.toLowerCase();
	if (transition === "payoff" || transition === "reveal") return "late";
	if (transition === "enter") return "instant";
	if (transition === "approach" || transition === "escalate") return "mid";
	return "early";
}

function inferVisualContrast(text: string): string | null {
	if (/\b(before|after|old|new|upgraded|restored|ruined|intact)\b/i.test(text)) {
		return compact(text.match(/\b(before|after|old|new|upgraded|restored|ruined|intact)[^.,;:]*/i)?.[0] ?? "old versus new contrast", 8);
	}
	return null;
}

function inferProofDetail(text: string): string | null {
	const match = text.match(
		/\b(timestamp|ledger|footprints|dust|warning label|map|invoice|tool marks|residue|signal loss|broadcast text|fresh marks|bloodless stain|gloves|badge|uniform)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 8);
}

function inferMechanismFocus(text: string): string | null {
	const match = text.match(
		/\b(pressure|reaction|infection|rupture|temperature|cell damage|oxygen loss|chain reaction|collapse|swelling|digestion|signal transmission|runaway heating)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 8);
}

function inferHeroObject(text: string): string | null {
	const match = text.match(
		/\b(door|staircase|table|machine|engine|tile saw|monitor|keyboard|cabinet|countertop|pool shell|rebar cage|valve|watch|chair|bottle|package|helmet|sign)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 6);
}

function inferMaterialSet(text: string): string | null {
	const fragments = [
		"textured stone",
		"wet tile",
		"oxidized brass",
		"rotting wood",
		"chrome",
		"glass",
		"fabric",
		"concrete",
		"rebar",
		"painted drywall",
		"polished metal",
	].filter((token) => text.includes(token.toLowerCase()));
	return fragments.length ? fragments.slice(0, 4).join(", ") : null;
}

function inferWorldRule(text: string): string | null {
	const match = text.match(
		/\b(alternate|impossible|wrong rule|broken logic|recovered footage|same place but|all .* except|world where|level logic|dream logic)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 10);
}

function inferBodySignal(text: string): string | null {
	const match = text.match(
		/\b(shaking hands|short breath|collapsed posture|wide eyes|tremor|fatigue|sweat|pulse|weakness|stiff shoulders|frozen stance)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 6);
}

function inferSensoryCue(text: string): string | null {
	const match = text.match(
		/\b(fluorescent hum|wet echo|cold light|soft haze|still water|heavy air|dust in beam|distant alarm|tape hiss|flash glare)\b[^.,;:]*/i,
	);
	return compact(match?.[0] ?? null, 6);
}

export function deriveSceneSignals(
	input: SceneSignalDeriveInput,
): SceneSignalMap | null {
	const text = contextText(input);
	const normalizedStyle = normalizeVideoVisualStyle(input.visualStyle) as CanonicalVisualStyle;
	const current = { ...(input.sceneSignals ?? {}) } as SceneSignalMap;

	const assign = (key: string, value: string | null) => {
		if (current[key]) return;
		if (!value) return;
		current[key] = value;
	};

	switch (normalizedStyle) {
		case "science":
			assign("mechanismFocus", inferMechanismFocus(text));
			assign("reactionCue", compact(input.discoveryPoint ?? input.visualSubject, 8));
			break;
		case "documentary":
			assign("proofDetail", inferProofDetail(text));
			assign("processStep", compact(input.goal ?? input.discoveryPoint, 8));
			break;
		case "historical":
			assign("periodCue", compact(input.locationAnchor ?? input.sceneKeyword, 8));
			assign("powerShift", compact(input.discoveryPoint ?? input.goal, 8));
			break;
		case "construction":
		case "restoration":
			assign("heroObject", inferHeroObject(text));
			assign("materialSet", inferMaterialSet(text));
			assign("stageContrast", inferVisualContrast(text));
			break;
		case "before_after":
		case "makeover":
			assign("visualContrast", inferVisualContrast(text));
			assign("heroObject", inferHeroObject(text));
			break;
		case "what_if":
		case "mashup":
		case "weirdcore":
		case "dreamcore":
		case "ps2":
			assign("worldRule", inferWorldRule(text));
			assign("visualContrast", inferVisualContrast(text));
			assign("revealTiming", inferRevealTiming(input));
			break;
		case "absurd":
			assign("visualContrast", inferVisualContrast(text));
			assign("revealTiming", inferRevealTiming(input));
			break;
		case "body":
		case "mental":
			assign("bodySignal", inferBodySignal(text));
			assign("sensoryCue", inferSensoryCue(text));
			break;
		case "pov":
		case "liminal":
		case "analog_horror":
		case "archive_vhs":
			assign("sensoryCue", inferSensoryCue(text));
			assign("proofDetail", inferProofDetail(text));
			assign("revealTiming", inferRevealTiming(input));
			break;
		case "editorial":
		case "disposable_film":
			assign("cameraDistance", inferCameraDistance(text));
			break;
		default:
			break;
	}

	switch (input.subCategory) {
		case "science_hidden_process":
			assign("hiddenLayer", compact(input.visualSubject ?? input.discoveryPoint, 8));
			break;
		case "science_scale_comparison":
			assign("scaleAnchor", compact(input.visualSubject ?? input.locationAnchor, 6));
			break;
		case "documentary_hidden_labor":
			assign("humanEffortCue", compact(input.discoveryPoint ?? input.goal, 8));
			break;
		case "what_if_historical_divergence":
			assign("institutionAnchor", compact(input.locationAnchor ?? input.sceneKeyword, 6));
			break;
		case "mashup_character_swap":
			assign("roleMismatch", compact(input.discoveryPoint ?? input.visualSubject, 8));
			break;
		case "pov_urbex_exploration":
			assign("tensionCue", compact(input.discoveryPoint ?? input.motionBeat, 8));
			break;
		case "analog_horror_emergency_broadcast":
			assign("broadcastCue", inferProofDetail(text));
			break;
		case "editorial_product_glamour":
			assign("luxuryCue", compact(input.visualSubject ?? input.discoveryPoint, 6));
			assign("surfacePriority", compact(input.visualSubject, 6));
			break;
		default:
			break;
	}

	return Object.keys(current).length ? current : null;
}
