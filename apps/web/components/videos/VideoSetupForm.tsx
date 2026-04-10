"use client";

import type {
	TargetDurationOption,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
	VideoSubcategory,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	getVideoUiCopy,
	getAmbienceTracks,
	getAudioModeOptions,
	getCharacterOptions,
	getDefaultToneForVisualStyle,
	getSuggestedAmbienceTrackIds,
	getTemplateMeta,
	getVideoCategoryOptions,
	getVideoSubcategoryOptions,
	getVisualStyleCategory,
	getVisualStyleDefaults,
	getVisualStyleOptions,
	isVideoSubcategoryCompatible,
	normalizeVideoSubcategory,
	normalizeVideoVisualStyle,
	TARGET_DURATION_OPTIONS,
} from "@framly/shared";
import {
	ArrowRightLeft,
	Brain,
	BookOpen,
	Camera,
	Clapperboard,
	Construction,
	Crown,
	DoorOpen,
	Film,
	FlaskConical,
	Gamepad2,
	Ghost,
	Hammer,
	HeartPulse,
	Landmark,
	Loader2,
	MessageSquareText,
	Mic,
	MoonStar,
	Newspaper,
	Orbit,
	Pause,
	Play,
	Radio,
	Rocket,
	Shield,
	Skull,
	Sparkles,
	Sword,
	Tv,
	UserRound,
	Volume2,
	VolumeX,
	WandSparkles,
	Waypoints,
	Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { SearchInput } from "@/components/ui/SearchInput";
import { Textarea } from "@/components/ui/Textarea";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { useLanguage } from "@/context/LanguageContext";
import { Stepper } from "@/components/videos/Stepper";
import { cn } from "@/lib/utils";

type Language = "fr" | "en";

type DurationRecommendationReason =
	| "quick"
	| "balanced"
	| "dense"
	| "visual"
	| "atmospheric";

const TEMPLATE_ICONS: Record<VideoTemplate, React.ElementType> = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
};

const CATEGORY_ICONS: Record<VideoCategory, React.ElementType> = {
	knowledge: BookOpen,
	transformation: Construction,
	speculative: Brain,
	embodied: HeartPulse,
	atmospheric: MoonStar,
};

const VISUAL_STYLE_ICONS: Record<VideoVisualStyle, React.ElementType> = {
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
	editorial: Newspaper,
	readable: Sparkles,
	cinematic: Clapperboard,
	dream: MoonStar,
	surreal: Orbit,
};

const AUDIO_MODE_ICONS: Record<VideoAudioMode, React.ElementType> = {
	narration: Mic,
	none: VolumeX,
};

const CHARACTER_ICONS: Record<VideoCharacter, React.ElementType> = {
	none: Clapperboard,
	everyman: UserRound,
	skeleton: Skull,
	napoleon: Crown,
	samurai: Sword,
	scientist: FlaskConical,
	astronaut: Rocket,
	knight: Shield,
};

function countPromptDensitySignals(prompt: string) {
	const normalizedPrompt = prompt.trim().replace(/\s+/g, " ");
	if (!normalizedPrompt) return 0;

	const wordCount = normalizedPrompt.split(" ").filter(Boolean).length;
	const commaCount = (normalizedPrompt.match(/[,;:]/g) ?? []).length;
	const clauseCount = (normalizedPrompt.match(/\b(avec|dans|qui|pendant|while|with|inside|through)\b/gi) ?? [])
		.length;

	let score = 0;
	if (wordCount >= 10) score += 1;
	if (wordCount >= 18) score += 1;
	if (wordCount >= 28) score += 1;
	if (commaCount >= 2) score += 1;
	if (clauseCount >= 2) score += 1;

	return score;
}

function getDurationRecommendation(params: {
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
		case "historical":
		case "science":
		case "documentary":
		case "mental":
		case "pov":
			return {
				duration: isDenseConcept ? 45 : 30,
				reason: isDenseConcept ? "dense" : "balanced",
			};
		case "none":
		default:
			return {
				duration: isVeryDenseConcept ? 45 : isDenseConcept ? 30 : 15,
				reason: isDenseConcept ? "dense" : "balanced",
			};
	}
}

function isTypeSelected(params: {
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

function OptionIcon(props: {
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

export interface VideoSetupValues {
	prompt: string;
	template: VideoTemplate;
	targetDurationSeconds: TargetDurationOption;
	language: Language;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	subCategory: VideoSubcategory;
	audioMode: VideoAudioMode;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
}

interface VideoSetupFormProps {
	initialValues: VideoSetupValues;
	title: string;
	subtitle: string;
	submitLabel: string;
	submitLoadingLabel: string;
	isLoading: boolean;
	isReadOnly?: boolean;
	stepperActiveIndex?: number;
	requireVibeSelection?: boolean;
	secondaryAction?: ReactNode;
	onSubmit: (values: VideoSetupValues) => void | Promise<void>;
}

const PROMPT_MIN_LENGTH = 25;
const PROMPT_MAX_LENGTH = 5000;

export function VideoSetupForm({
	initialValues,
	title,
	subtitle,
	submitLabel,
	submitLoadingLabel,
	isLoading,
	isReadOnly = false,
	stepperActiveIndex = 0,
	requireVibeSelection = false,
	secondaryAction,
	onSubmit,
}: VideoSetupFormProps) {
	const { language: appLanguage } = useLanguage();
	const copy = getVideoUiCopy(appLanguage);
	const ambienceTracks = getAmbienceTracks(appLanguage);
	const audioModeOptions = getAudioModeOptions(appLanguage);
	const categoryOptions = getVideoCategoryOptions(appLanguage);
	const characterOptions = getCharacterOptions(appLanguage);
	const templateMeta = getTemplateMeta(appLanguage);
	const [prompt, setPrompt] = useState(initialValues.prompt);
	const [template, setTemplate] = useState<VideoTemplate>(
		initialValues.template,
	);
	const [targetDurationSeconds, setTargetDurationSeconds] =
		useState<TargetDurationOption>(initialValues.targetDurationSeconds);
	const [language, setLanguage] = useState<Language>(initialValues.language);
	const [character, setCharacter] = useState<VideoCharacter>(
		initialValues.character,
	);
	const [tone, setTone] = useState<VideoTone>(initialValues.tone);
	const [visualStyle, setVisualStyle] = useState<VideoVisualStyle>(
		normalizeVideoVisualStyle(initialValues.visualStyle),
	);
	const [selectedCategory, setSelectedCategory] =
		useState<VideoCategory | null>(
			getVisualStyleCategory(initialValues.visualStyle),
		);
	const [subCategory, setSubCategory] = useState<VideoSubcategory>(
		normalizeVideoSubcategory(initialValues.subCategory),
	);
	const [audioMode, setAudioMode] = useState<VideoAudioMode>(
		initialValues.audioMode,
	);
	const [keepSourceAudioWhenAvailable, setKeepSourceAudioWhenAvailable] =
		useState(initialValues.keepSourceAudioWhenAvailable);
	const [subtitleEnabled, setSubtitleEnabled] = useState(
		initialValues.subtitleEnabled,
	);
	const [ambienceTrackId, setAmbienceTrackId] = useState<string | null>(
		initialValues.ambienceTrackId,
	);
	const [showAllAmbienceTracks, setShowAllAmbienceTracks] = useState(false);
	const [ambienceSearchTerm, setAmbienceSearchTerm] = useState("");
	const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
	const [hasSelectedType, setHasSelectedType] = useState(
		!requireVibeSelection ||
			normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
	);
	const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
	const postTypeFieldsRef = useRef<HTMLDivElement | null>(null);
	const shouldAutoScrollRef = useRef(false);
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const durationRecommendation = getDurationRecommendation({
		prompt,
		visualStyle: normalizedVisualStyle,
	});
	const visualStyleOptions = getVisualStyleOptions(
		appLanguage,
		selectedCategory,
	);
	const subcategoryOptions = getVideoSubcategoryOptions(
		appLanguage,
		normalizedVisualStyle,
	);
	const promptPlaceholder =
		copy.videoSetup.promptPlaceholders[normalizedVisualStyle];
	const typeHelperText = requireVibeSelection
		? copy.videoSetup.typeHelperText
		: null;
	const trimmedPromptLength = prompt.trim().length;
	const promptIsTooShort =
		trimmedPromptLength > 0 && trimmedPromptLength < PROMPT_MIN_LENGTH;
	const revealAnimationClassName =
		"space-y-8 animate-in fade-in slide-in-from-top-2 duration-300";
	const suggestedAmbienceTrackIds = new Set(
		getSuggestedAmbienceTrackIds({
			prompt,
			visualStyle: normalizedVisualStyle,
			template,
			tone,
		}),
	);
	const selectedAmbienceTrack =
		ambienceTrackId === null
			? null
			: (ambienceTracks.find((track) => track.id === ambienceTrackId) ?? null);
	const ambienceSearch = ambienceSearchTerm.trim().toLowerCase();
	const filteredAmbienceTracks = showAllAmbienceTracks
		? ambienceTracks.filter((track) => {
				if (!ambienceSearch) return true;

				return (
					track.label.toLowerCase().includes(ambienceSearch) ||
					track.description.toLowerCase().includes(ambienceSearch) ||
					track.tags.some((tag) => tag.toLowerCase().includes(ambienceSearch))
				);
			})
		: [];
	const visibleSuggestedTracks = ambienceTracks.filter((track) =>
		suggestedAmbienceTrackIds.has(track.id),
	);
	const collapsedAmbienceTracks = selectedAmbienceTrack
		? [
				...visibleSuggestedTracks,
				...(!suggestedAmbienceTrackIds.has(selectedAmbienceTrack.id)
					? [selectedAmbienceTrack]
					: []),
			]
			: visibleSuggestedTracks;
	const recommendedDurationReason =
		durationRecommendation.reason === "quick"
			? copy.videoSetup.recommendedDurationReasonQuick
			: durationRecommendation.reason === "dense"
				? copy.videoSetup.recommendedDurationReasonDense
				: durationRecommendation.reason === "visual"
					? copy.videoSetup.recommendedDurationReasonVisual
					: durationRecommendation.reason === "atmospheric"
						? copy.videoSetup.recommendedDurationReasonAtmospheric
						: copy.videoSetup.recommendedDurationReasonBalanced;

	useEffect(() => {
		setPrompt(initialValues.prompt);
		setTemplate(initialValues.template);
		setTargetDurationSeconds(initialValues.targetDurationSeconds);
		setLanguage(initialValues.language);
		setCharacter(initialValues.character);
		setTone(
			initialValues.tone ??
				getDefaultToneForVisualStyle(initialValues.visualStyle),
		);
		setVisualStyle(normalizeVideoVisualStyle(initialValues.visualStyle));
		setSelectedCategory(getVisualStyleCategory(initialValues.visualStyle));
		setSubCategory(normalizeVideoSubcategory(initialValues.subCategory));
		setAudioMode(initialValues.audioMode);
		setKeepSourceAudioWhenAvailable(
			initialValues.keepSourceAudioWhenAvailable,
		);
		setSubtitleEnabled(initialValues.subtitleEnabled);
		setAmbienceTrackId(initialValues.ambienceTrackId);
		setShowAllAmbienceTracks(false);
		setAmbienceSearchTerm("");
		setHasSelectedType(
			!requireVibeSelection ||
				normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
		);
	}, [
		initialValues.prompt,
		initialValues.template,
		initialValues.targetDurationSeconds,
		initialValues.language,
		initialValues.character,
		initialValues.tone,
		initialValues.visualStyle,
		initialValues.subCategory,
		initialValues.audioMode,
		initialValues.keepSourceAudioWhenAvailable,
		initialValues.subtitleEnabled,
		initialValues.ambienceTrackId,
		requireVibeSelection,
	]);

	useEffect(
		() => () => {
			for (const audio of Object.values(audioRefs.current)) {
				audio?.pause();
			}
		},
		[],
	);

	useEffect(() => {
		if (!shouldAutoScrollRef.current || !hasSelectedType) {
			return;
		}

		shouldAutoScrollRef.current = false;

		requestAnimationFrame(() => {
			postTypeFieldsRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "start",
			});
		});
	}, [hasSelectedType]);

	async function toggleTrackPreview(trackId: string) {
		const nextAudio = audioRefs.current[trackId];
		if (!nextAudio) return;

		if (playingTrackId === trackId) {
			nextAudio.pause();
			nextAudio.currentTime = 0;
			setPlayingTrackId(null);
			return;
		}

		for (const [id, audio] of Object.entries(audioRefs.current)) {
			if (id === trackId) continue;
			audio?.pause();
			if (audio) audio.currentTime = 0;
		}

		try {
			await nextAudio.play();
			setPlayingTrackId(trackId);
		} catch {
			setPlayingTrackId(null);
		}
	}

	function handleCategorySelect(nextCategory: VideoCategory) {
		setSelectedCategory(nextCategory);
		if (getVisualStyleCategory(visualStyle) === nextCategory) {
			setHasSelectedType(true);
			return;
		}

		setHasSelectedType(false);
		setVisualStyle("none");
		setSubCategory("auto");
	}

	function handleTypeSelect(nextVisualStyle: VideoVisualStyle) {
		const normalizedNextVisualStyle =
			normalizeVideoVisualStyle(nextVisualStyle);
		const defaults = getVisualStyleDefaults(normalizedNextVisualStyle);
		const nextTone = defaults.tone ?? tone;
		const nextSuggestedTrackIds = getSuggestedAmbienceTrackIds({
			prompt,
			visualStyle: normalizedNextVisualStyle,
			template,
			tone: nextTone,
		});

		shouldAutoScrollRef.current = requireVibeSelection;
		setVisualStyle(normalizedNextVisualStyle);
		setSelectedCategory(getVisualStyleCategory(normalizedNextVisualStyle));
		setSubCategory((current) =>
			isVideoSubcategoryCompatible(current, normalizedNextVisualStyle)
				? current
				: "auto",
		);
		setHasSelectedType(true);
		if (defaults.audioMode) setAudioMode(defaults.audioMode);
		if (defaults.character) setCharacter(defaults.character);
		if (defaults.tone) setTone(defaults.tone);
		setAmbienceTrackId(nextSuggestedTrackIds[0] ?? null);
	}

	const shouldShowPostTypeFields = hasSelectedType;
	const canSubmit =
		(!requireVibeSelection || hasSelectedType) &&
		trimmedPromptLength >= PROMPT_MIN_LENGTH &&
		!isLoading &&
		!isReadOnly;

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-2">
				<Stepper steps={copy.steps} activeIndex={stepperActiveIndex} />
				<Typography variant="h2">{title}</Typography>
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			</div>

			<FormField
				id="video-category"
				label={copy.videoSetup.categoryLabel}
				action={
					<Typography variant="sm" color="muted">
						{copy.videoSetup.categoryHelp}
					</Typography>
				}
			>
				<div className="grid grid-cols-2 gap-3 md:grid-cols-3">
					{categoryOptions.map((option) => (
						<ToggleButton
							key={option.id}
							selected={selectedCategory === option.id}
							disabled={isReadOnly}
							onClick={() => handleCategorySelect(option.id)}
							className="flex min-h-24 flex-col gap-2 p-4 text-left"
						>
							<OptionIcon
								icon={CATEGORY_ICONS[option.id]}
								selected={selectedCategory === option.id}
							/>
							<div className="flex flex-col gap-0.5">
								<span className="text-sm font-semibold">{option.label}</span>
								<span className="text-xs leading-snug text-muted-foreground">
									{option.description}
								</span>
							</div>
						</ToggleButton>
					))}
				</div>
			</FormField>

			{selectedCategory ? (
				<FormField
					id="visual-style"
					label={copy.videoSetup.typeLabel}
					action={
						<Typography variant="sm" color="muted">
							{copy.videoSetup.typeHelp}
						</Typography>
					}
				>
					<div className="grid grid-cols-2 gap-3 md:grid-cols-3">
						{visualStyleOptions.map((option) => {
							const optionId = normalizeVideoVisualStyle(option.id);
							return (
								<ToggleButton
									key={option.id}
									selected={isTypeSelected({
										optionId,
										currentVisualStyle: visualStyle,
										hasSelectedType,
										requireTypeSelection: requireVibeSelection,
									})}
									disabled={isReadOnly}
									onClick={() => handleTypeSelect(optionId)}
									className="flex min-h-28 flex-col gap-2 p-4 text-left"
								>
									<OptionIcon
										icon={VISUAL_STYLE_ICONS[optionId]}
										selected={isTypeSelected({
											optionId,
											currentVisualStyle: visualStyle,
											hasSelectedType,
											requireTypeSelection: requireVibeSelection,
										})}
									/>
									<div className="flex flex-col gap-0.5">
										<span className="text-sm font-semibold">
											{option.label}
										</span>
										<span className="text-xs leading-snug text-muted-foreground">
											{option.description}
										</span>
									</div>
								</ToggleButton>
							);
						})}
					</div>
					{typeHelperText && !hasSelectedType ? (
						<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-dashed border-border/70 bg-muted/20 p-3">
							<Typography variant="sm" color="muted">
								{typeHelperText}
							</Typography>
						</div>
					) : null}
				</FormField>
			) : null}

			{shouldShowPostTypeFields ? (
				<div ref={postTypeFieldsRef} className={revealAnimationClassName}>
					<FormField
						id="subcategory"
						label={copy.videoSetup.subcategoryLabel}
						action={
							<Typography variant="sm" color="muted">
								{copy.videoSetup.subcategoryHelp}
							</Typography>
						}
					>
						<select
							id="subcategory"
							value={subCategory}
							disabled={isReadOnly}
							onChange={(event) =>
								setSubCategory(event.target.value as VideoSubcategory)
							}
							className="flex h-12 w-full rounded-(--radius) border border-border bg-background px-4 text-sm text-foreground outline-none transition-colors focus:border-primary/60 disabled:cursor-not-allowed disabled:opacity-60"
						>
							{subcategoryOptions.map((option) => (
								<option key={option.id} value={option.id}>
									{option.label} - {option.description}
								</option>
							))}
						</select>
					</FormField>

					<FormField
						id="prompt"
						label={copy.videoSetup.ideaLabel}
						action={
							<span className="text-xs text-muted-foreground">
								{copy.videoSetup.promptCharacterCount(
									prompt.length,
									PROMPT_MAX_LENGTH,
								)}
							</span>
						}
					>
						<Textarea
							id="prompt"
							placeholder={promptPlaceholder}
							className="min-h-30 resize-none text-base"
							minLength={PROMPT_MIN_LENGTH}
							maxLength={PROMPT_MAX_LENGTH}
							value={prompt}
							disabled={isReadOnly}
							onChange={(event) => setPrompt(event.target.value)}
						/>
						{promptIsTooShort ? (
							<Typography variant="sm" color="muted" className="mt-2">
								{copy.videoSetup.promptMinLength(PROMPT_MIN_LENGTH)}
							</Typography>
						) : null}
					</FormField>

					<FormField
						id="ambience-track"
						label={copy.videoSetup.ambienceLabel}
						action={
							<Typography variant="sm" color="muted">
								{copy.videoSetup.ambienceOptional}
							</Typography>
						}
					>
						<div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[calc(var(--radius)+4px)] border border-dashed border-border/70 bg-muted/20 px-4 py-3">
							<Typography variant="sm" color="muted">
								{showAllAmbienceTracks
									? copy.videoSetup.ambienceLibraryHelperExpanded
									: copy.videoSetup.ambienceLibraryHelperCollapsed}
							</Typography>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => {
									setShowAllAmbienceTracks((current) => {
										const nextValue = !current;
										if (!nextValue) {
											setAmbienceSearchTerm("");
										}
										return nextValue;
									});
								}}
							>
								{showAllAmbienceTracks
									? copy.videoSetup.hideLibrary
									: copy.videoSetup.showAllAmbiences}
							</Button>
						</div>

						{showAllAmbienceTracks ? (
							<div className="mb-3">
								<SearchInput
									value={ambienceSearchTerm}
									onChange={(event) =>
										setAmbienceSearchTerm(event.target.value)
									}
									onClear={() => setAmbienceSearchTerm("")}
									placeholder={copy.videoSetup.searchAmbience}
									disabled={isReadOnly}
								/>
							</div>
						) : null}

						<div className="grid gap-3 md:grid-cols-2">
							<ToggleButton
								selected={ambienceTrackId === null}
								disabled={isReadOnly}
								onClick={() => setAmbienceTrackId(null)}
								className="flex min-h-28 flex-col items-start justify-between gap-4 p-4 text-left"
							>
								<div className="flex flex-col gap-1">
									<span className="text-sm font-semibold">
										{copy.videoSetup.noAmbienceTitle}
									</span>
									<span className="text-xs leading-snug text-muted-foreground">
										{copy.videoSetup.noAmbienceDescription}
									</span>
								</div>
								<div className="flex w-full items-center justify-between border-t border-border/60 pt-3">
									<span className="text-xs text-muted-foreground">
										{copy.videoSetup.noPlayer}
									</span>
									<span className="text-sm font-semibold">
										{ambienceTrackId === null
											? copy.videoSetup.selected
											: copy.videoSetup.choose}
									</span>
								</div>
							</ToggleButton>

							{(showAllAmbienceTracks
								? filteredAmbienceTracks
								: collapsedAmbienceTracks
							).map((track) => {
								const isSelected = ambienceTrackId === track.id;
								const isPlaying = playingTrackId === track.id;
								const isSuggested = suggestedAmbienceTrackIds.has(track.id);

								return (
									<div
										key={track.id}
										className={cn(
											"border transition-all rounded-(--radius)",
											isSelected
												? "border-primary bg-primary/5 text-primary shadow-sm"
												: "border-border text-foreground",
											isReadOnly && "opacity-50",
										)}
									>
										{/* biome-ignore lint/a11y/useMediaCaption: preview-only instrumental ambience track */}
										<audio
											ref={(node) => {
												audioRefs.current[track.id] = node;
											}}
											src={track.url}
											preload="none"
											onEnded={() =>
												setPlayingTrackId((current) =>
													current === track.id ? null : current,
												)
											}
										/>
										<div className="flex w-full items-start justify-between gap-3 p-4">
											<div className="flex flex-col gap-1">
												<div className="flex flex-wrap items-center gap-2">
													<span className="text-sm font-semibold">
														{track.label}
													</span>
													{isSuggested ? (
														<Badge variant="successGlass" size="xs">
															{copy.videoSetup.suggested}
														</Badge>
													) : null}
												</div>
												<span className="text-xs leading-snug text-muted-foreground">
													{copy.videoSetup.ambienceDescriptions[track.id] ??
														track.description}
												</span>
												<div className="flex flex-wrap gap-1 pt-1">
													{track.tags.slice(0, 4).map((tag) => (
														<Badge
															key={tag}
															variant="outline"
															size="xs"
															shape="pill"
														>
															#{tag}
														</Badge>
													))}
												</div>
											</div>
											<button
												type="button"
												className={cn(
													"relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border leading-none transition-colors [&_svg]:block",
													isPlaying
														? "border-success/50 bg-success/10 text-success"
														: "border-border bg-background text-foreground",
												)}
												onClick={(event) => {
													event.preventDefault();
													event.stopPropagation();
													void toggleTrackPreview(track.id);
												}}
												aria-label={
													isPlaying
														? `${copy.sceneEditor.stopListening} ${track.label}`
														: `${copy.sceneEditor.listenVoice} ${track.label}`
												}
											>
												{isPlaying ? (
													<Pause className="h-4 w-4" />
												) : (
													<Play className="ml-0.5 h-4 w-4" />
												)}
											</button>
										</div>
										<ToggleButton
											selected={isSelected}
											disabled={isReadOnly}
											onClick={() => setAmbienceTrackId(track.id)}
											className="flex w-full items-center justify-between rounded-t-none border-x-0 border-b-0 border-t border-border/60 px-4 py-3 text-left"
										>
											<span className="text-xs text-muted-foreground">
												{isPlaying
													? copy.videoSetup.listening
													: copy.videoSetup.preview}
											</span>
											<span className="text-sm font-semibold">
												{isSelected
													? copy.videoSetup.selected
													: copy.videoSetup.choose}
											</span>
										</ToggleButton>
									</div>
								);
							})}
						</div>
						{!showAllAmbienceTracks && collapsedAmbienceTracks.length === 0 ? (
							<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-border/70 bg-muted/20 p-3">
								<Typography variant="sm" color="muted">
									{copy.videoSetup.noRecommendation}
								</Typography>
							</div>
						) : null}
						{showAllAmbienceTracks && filteredAmbienceTracks.length === 0 ? (
							<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-border/70 bg-muted/20 p-3">
								<Typography variant="sm" color="muted">
									{copy.videoSetup.noSearchResultPrefix} "{ambienceSearchTerm}".
								</Typography>
							</div>
						) : null}
					</FormField>

					<FormField
						id="template"
						label={copy.videoSetup.imageStyleLabel}
						action={
							<Typography variant="sm" color="muted">
								{copy.videoSetup.imageStyleHelp}
							</Typography>
						}
					>
						<div className="grid grid-cols-3 gap-3">
							{templateMeta.map((item) => {
								const Icon = TEMPLATE_ICONS[item.id];
								return (
									<ToggleButton
										key={item.id}
										selected={template === item.id}
										disabled={isReadOnly}
										onClick={() => setTemplate(item.id)}
										className="flex flex-col gap-2 p-4 text-left"
									>
										<div
											className={cn(
												"flex h-8 w-8 items-center justify-center rounded-md",
												template === item.id
													? "bg-primary/10 text-primary"
													: "bg-muted text-muted-foreground",
											)}
										>
											<Icon className="h-4 w-4" />
										</div>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-semibold">
												{item.label}
											</span>
											<span className="text-xs leading-snug text-muted-foreground">
												{item.description}
											</span>
											<span className="mt-1 text-xs text-muted-foreground/70">
												{item.example}
											</span>
										</div>
									</ToggleButton>
								);
							})}
						</div>
					</FormField>

					<FormField id="audio-mode" label={copy.videoSetup.audioModeLabel}>
						<div className="grid grid-cols-2 gap-3">
							{audioModeOptions.map((option) => {
								return (
									<ToggleButton
										key={option.id}
										selected={audioMode === option.id}
										disabled={isReadOnly}
										onClick={() => {
											setAudioMode(option.id);
											if (option.id === "narration") {
												setKeepSourceAudioWhenAvailable(false);
											}
										}}
										className="flex flex-col gap-2 p-4 text-left"
									>
										<OptionIcon
											icon={AUDIO_MODE_ICONS[option.id]}
											selected={audioMode === option.id}
										/>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-semibold">
												{option.label}
											</span>
											<span className="text-xs leading-snug text-muted-foreground">
												{option.description}
											</span>
										</div>
									</ToggleButton>
								);
							})}
						</div>
					</FormField>

						{audioMode === "none" ? (
							<FormField
								id="keep-source-audio"
								label={copy.videoSetup.keepSourceAudioLabel}
								action={
									<Typography variant="sm" color="muted">
										{copy.videoSetup.keepSourceAudioHelp}
									</Typography>
								}
							>
								<div className="grid grid-cols-2 gap-3">
									<ToggleButton
										selected={keepSourceAudioWhenAvailable}
										disabled={isReadOnly}
									onClick={() => setKeepSourceAudioWhenAvailable(true)}
									className="flex flex-col gap-2 p-4 text-left"
								>
										<OptionIcon
											icon={Volume2}
											selected={keepSourceAudioWhenAvailable}
										/>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-semibold">
												{copy.videoSetup.keepSourceAudioEnabled}
											</span>
											<span className="text-xs leading-snug text-muted-foreground">
												{copy.videoSetup.keepSourceAudioEnabledDescription}
											</span>
										</div>
									</ToggleButton>
									<ToggleButton
										selected={!keepSourceAudioWhenAvailable}
										disabled={isReadOnly}
									onClick={() => setKeepSourceAudioWhenAvailable(false)}
									className="flex flex-col gap-2 p-4 text-left"
								>
										<OptionIcon
											icon={VolumeX}
											selected={!keepSourceAudioWhenAvailable}
										/>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-semibold">
												{copy.videoSetup.keepSourceAudioDisabled}
											</span>
											<span className="text-xs leading-snug text-muted-foreground">
												{copy.videoSetup.keepSourceAudioDisabledDescription}
											</span>
										</div>
									</ToggleButton>
								</div>
							</FormField>
						) : null}

					<FormField id="character" label={copy.videoSetup.characterLabel}>
						<div className="grid grid-cols-4 gap-2">
							{characterOptions.map((option) => {
								return (
									<ToggleButton
										key={option.id}
										selected={character === option.id}
										disabled={isReadOnly}
										onClick={() => setCharacter(option.id)}
										className="flex flex-col items-center gap-1.5 p-3 text-center"
									>
										<OptionIcon
											icon={CHARACTER_ICONS[option.id]}
											selected={character === option.id}
											className="h-9 w-9"
										/>
										<span className="text-xs font-semibold leading-tight">
											{option.label}
										</span>
										<span className="text-[10px] leading-tight text-muted-foreground">
											{option.description}
										</span>
									</ToggleButton>
								);
							})}
						</div>
					</FormField>

					{audioMode === "narration" || subtitleEnabled ? (
						<FormField
							id="language"
							label={copy.videoSetup.voiceLanguageLabel}
						>
							<div className="flex gap-2">
								{(["fr", "en"] as Language[]).map((lang) => {
									return (
										<ToggleButton
											key={lang}
											selected={language === lang}
											disabled={isReadOnly}
											onClick={() => setLanguage(lang)}
											className="flex h-10 items-center gap-2 px-4 text-sm"
										>
											<span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
												{lang.toUpperCase()}
											</span>
											{lang === "fr"
												? copy.videoSetup.languageOptions.fr
												: copy.videoSetup.languageOptions.en}
										</ToggleButton>
									);
								})}
							</div>
						</FormField>
					) : null}

					<FormField
						id="subtitles"
						label={copy.videoSetup.subtitlesLabel}
						action={
							<Typography variant="sm" color="muted">
								{copy.videoSetup.subtitlesSaved}
							</Typography>
						}
					>
						<div className="grid grid-cols-2 gap-3">
							<ToggleButton
								selected={subtitleEnabled}
								disabled={isReadOnly}
								onClick={() => setSubtitleEnabled(true)}
								className="flex items-start gap-3 p-4 text-left"
							>
								<MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" />
								<div className="flex flex-col gap-0.5">
									<span className="text-sm font-semibold">
										{copy.videoSetup.subtitlesEnabled}
									</span>
									<span className="text-xs leading-snug text-muted-foreground">
										{copy.videoSetup.subtitlesEnabledDescription}
									</span>
								</div>
							</ToggleButton>
							<ToggleButton
								selected={!subtitleEnabled}
								disabled={isReadOnly}
								onClick={() => setSubtitleEnabled(false)}
								className="flex items-start gap-3 p-4 text-left"
							>
								<MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" />
								<div className="flex flex-col gap-0.5">
									<span className="text-sm font-semibold">
										{copy.videoSetup.subtitlesDisabled}
									</span>
									<span className="text-xs leading-snug text-muted-foreground">
										{copy.videoSetup.subtitlesDisabledDescription}
									</span>
								</div>
							</ToggleButton>
						</div>
					</FormField>

					<FormField
						id="target-duration"
						label={copy.videoSetup.targetDurationLabel}
						action={
							<Typography variant="sm" color="muted">
								{copy.videoSetup.targetDurationHelp}
							</Typography>
						}
						>
							<div className="flex gap-2">
								{TARGET_DURATION_OPTIONS.map((duration) => (
									<ToggleButton
									key={duration}
									selected={targetDurationSeconds === duration}
									disabled={isReadOnly}
									onClick={() => setTargetDurationSeconds(duration)}
									className="h-10 min-w-16 px-3 text-sm"
								>
									{duration}s
									</ToggleButton>
								))}
							</div>
							<div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-primary/15 bg-primary/5 px-4 py-3">
								<div className="flex min-w-0 flex-1 flex-col gap-1">
									<div className="flex items-center gap-2">
										<Badge variant="secondary">
											{copy.videoSetup.recommendedDurationBadge}
										</Badge>
										<Typography variant="sm" className="font-medium">
											{copy.videoSetup.recommendedDurationLabel(
												durationRecommendation.duration,
											)}
										</Typography>
									</div>
									<Typography variant="sm" color="muted">
										{recommendedDurationReason}
									</Typography>
								</div>
								{targetDurationSeconds !== durationRecommendation.duration ? (
									<Button
										variant="outline"
										size="sm"
										disabled={isReadOnly}
										onClick={() =>
											setTargetDurationSeconds(durationRecommendation.duration)
										}
									>
										{copy.videoSetup.applyRecommendedDuration}
									</Button>
								) : null}
							</div>
						</FormField>
					</div>
				) : null}

			<div className="flex items-center justify-between border-t pt-2">
				<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
					<Zap className="h-4 w-4 text-warning" />
					<span>{copy.videoSetup.creditLabel}</span>
				</div>
				<div className="flex items-center gap-2">
					{secondaryAction}
					{!isReadOnly ? (
						<Button
							onClick={() =>
								onSubmit({
									prompt,
									template,
									targetDurationSeconds,
									language,
									character,
									tone,
									visualStyle,
									subCategory,
									audioMode,
									keepSourceAudioWhenAvailable,
									subtitleEnabled,
									ambienceTrackId,
								})
							}
							disabled={!canSubmit}
							rightIcon={isLoading ? undefined : Sparkles}
						>
							{isLoading ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									{submitLoadingLabel}
								</>
							) : (
								submitLabel
							)}
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}
