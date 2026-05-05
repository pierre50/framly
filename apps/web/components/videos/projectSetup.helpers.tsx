"use client";

import type {
	TargetDurationOption,
	VideoAudioMode,
	VideoCategory,
	VideoTemplate,
	VideoVisualStyle,
} from "@framly/shared";
import { normalizeVideoVisualStyle } from "@framly/shared";
import {
	ArrowRightLeft,
	BookOpen,
	Brain,
	Camera,
	Clapperboard,
	Construction,
	DoorOpen,
	Film,
	FlaskConical,
	Gamepad2,
	Ghost,
	Hammer,
	HeartPulse,
	Landmark,
	Mic,
	MoonStar,
	Newspaper,
	Orbit,
	Podcast,
	Radio,
	Sparkles,
	Sword,
	Tv,
	VolumeX,
	WandSparkles,
	Waypoints,
	Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ProjectSetupLanguage = "fr" | "en";

type DurationRecommendationReason =
	| "quick"
	| "balanced"
	| "dense"
	| "visual"
	| "atmospheric";

export const TEMPLATE_ICONS: Record<VideoTemplate, React.ElementType> = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
};

export const CATEGORY_ICONS: Record<VideoCategory, React.ElementType> = {
	knowledge: BookOpen,
	transformation: Construction,
	speculative: Brain,
	embodied: HeartPulse,
	atmospheric: MoonStar,
	interview: Podcast,
};

export const VISUAL_STYLE_ICONS: Record<VideoVisualStyle, React.ElementType> = {
	none: Sparkles,
	historical: Landmark,
	science: FlaskConical,
	documentary: Film,
	construction: Construction,
	before_after: ArrowRightLeft,
	restoration: Hammer,
	makeover: WandSparkles,
	what_if: Brain,
	mashup: Zap,
	absurd: Ghost,
	body: HeartPulse,
	mental: Brain,
	pov: Waypoints,
	dreamcore: MoonStar,
	liminal: DoorOpen,
	weirdcore: Orbit,
	analog_horror: Radio,
	archive_vhs: Tv,
	ps2: Gamepad2,
	disposable_film: Camera,
	tutorial: BookOpen,
	street_interview: Podcast,
	editorial: Newspaper,
	readable: Sparkles,
	cinematic: Clapperboard,
	dream: MoonStar,
	surreal: Orbit,
};

export const AUDIO_MODE_ICONS: Record<VideoAudioMode, React.ElementType> = {
	narration: Mic,
	none: VolumeX,
};

export const PROMPT_MIN_LENGTH = 25;
export const PROMPT_MAX_LENGTH = 5000;
export const REVEAL_ANIMATION_CLASS_NAME =
	"space-y-8 animate-in fade-in slide-in-from-top-2 duration-300";

function countPromptDensitySignals(prompt: string) {
	const normalizedPrompt = prompt.trim().replace(/\s+/g, " ");
	if (!normalizedPrompt) return 0;

	const wordCount = normalizedPrompt.split(" ").filter(Boolean).length;
	const commaCount = (normalizedPrompt.match(/[,;:]/g) ?? []).length;
	const clauseCount = (
		normalizedPrompt.match(
			/\b(avec|dans|qui|pendant|while|with|inside|through)\b/gi,
		) ?? []
	).length;

	let score = 0;
	if (wordCount >= 10) score += 1;
	if (wordCount >= 18) score += 1;
	if (wordCount >= 28) score += 1;
	if (commaCount >= 2) score += 1;
	if (clauseCount >= 2) score += 1;

	return score;
}

export function getDurationRecommendation(params: {
	prompt: string;
	visualStyle: VideoVisualStyle;
}): {
	duration: TargetDurationOption;
	reason: DurationRecommendationReason;
} {
	const densityScore = countPromptDensitySignals(params.prompt);
	const normalizedVisualStyle = normalizeVideoVisualStyle(params.visualStyle);
	const isDenseConcept = densityScore >= 3;
	const isVeryDenseConcept = densityScore >= 4;

	switch (normalizedVisualStyle) {
		case "absurd":
		case "body":
			return {
				duration: isDenseConcept ? 30 : 15,
				reason: isDenseConcept ? "dense" : "quick",
			};
		case "what_if":
		case "mashup":
			return {
				duration: isVeryDenseConcept ? 60 : isDenseConcept ? 45 : 30,
				reason: isDenseConcept ? "dense" : "balanced",
			};
		case "construction":
		case "restoration":
		case "before_after":
		case "makeover":
			return {
				duration: isVeryDenseConcept ? 60 : 45,
				reason: "visual",
			};
		case "dreamcore":
		case "liminal":
		case "weirdcore":
		case "analog_horror":
		case "archive_vhs":
		case "ps2":
		case "disposable_film":
		case "editorial":
			return {
				duration: isDenseConcept ? 45 : 30,
				reason: "atmospheric",
			};
		case "street_interview":
			return {
				duration: isDenseConcept ? 60 : 45,
				reason: isDenseConcept ? "dense" : "balanced",
			};
		case "historical":
		case "science":
		case "documentary":
		case "mental":
		case "pov":
			return {
				duration: isDenseConcept ? 45 : 30,
				reason: isDenseConcept ? "dense" : "balanced",
			};
		default:
			return {
				duration: isVeryDenseConcept ? 45 : isDenseConcept ? 30 : 15,
				reason: isDenseConcept ? "dense" : "balanced",
			};
	}
}

export function isTypeSelected(params: {
	optionId: VideoVisualStyle;
	currentVisualStyle: VideoVisualStyle;
	hasSelectedType: boolean;
	requireTypeSelection: boolean;
}): boolean {
	if (params.requireTypeSelection && !params.hasSelectedType) {
		return false;
	}

	return params.optionId === params.currentVisualStyle;
}

export function ProjectSetupOptionIcon(props: {
	icon: React.ElementType;
	selected: boolean;
	className?: string;
}) {
	const { icon: Icon, selected, className } = props;

	return (
		<div
			className={cn(
				"flex h-10 w-10 items-center justify-center rounded-lg border transition-colors",
				selected
					? "border-primary/20 bg-primary/10 text-primary"
					: "border-border/70 bg-muted/40 text-muted-foreground",
				className,
			)}
		>
			<Icon className="h-4.5 w-4.5" />
		</div>
	);
}
