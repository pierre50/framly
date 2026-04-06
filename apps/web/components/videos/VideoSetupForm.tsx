"use client";

import type {
	TargetDurationOption,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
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
	getVisualStyleCategory,
	getVisualStyleDefaults,
	getVisualStyleOptions,
	normalizeVideoVisualStyle,
	TARGET_DURATION_OPTIONS,
} from "@framly/shared";
import {
	BookOpen,
	Clapperboard,
	Loader2,
	MessageSquareText,
	Pause,
	Play,
	Sparkles,
	Sword,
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

const TEMPLATE_ICONS: Record<VideoTemplate, React.ElementType> = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
};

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

export interface VideoSetupValues {
	prompt: string;
	template: VideoTemplate;
	targetDurationSeconds: TargetDurationOption;
	language: Language;
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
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
	const [audioMode, setAudioMode] = useState<VideoAudioMode>(
		initialValues.audioMode,
	);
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
	const visualStyleOptions = getVisualStyleOptions(
		appLanguage,
		selectedCategory,
	);
	const promptPlaceholder =
		copy.videoSetup.promptPlaceholders[normalizedVisualStyle];
	const typeHelperText = requireVibeSelection
		? copy.videoSetup.typeHelperText
		: null;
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
		setAudioMode(initialValues.audioMode);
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
		initialValues.audioMode,
		initialValues.subtitleEnabled,
		initialValues.ambienceTrackId,
		requireVibeSelection,
	]);

	useEffect(() => {
		if (audioMode === "none" && subtitleEnabled) {
			setSubtitleEnabled(false);
		}
	}, [audioMode, subtitleEnabled]);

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
		setHasSelectedType(true);
		if (defaults.audioMode) setAudioMode(defaults.audioMode);
		if (defaults.character) setCharacter(defaults.character);
		if (defaults.tone) setTone(defaults.tone);
		setAmbienceTrackId(nextSuggestedTrackIds[0] ?? null);
	}

	const shouldShowPostTypeFields = hasSelectedType;
	const canSubmit =
		(!requireVibeSelection || hasSelectedType) &&
		prompt.trim().length >= 10 &&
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
							<div className="text-xl">{option.emoji}</div>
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
									<div className="text-xl">{option.emoji}</div>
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
						id="prompt"
						label={copy.videoSetup.ideaLabel}
						action={
							<span className="text-xs text-muted-foreground">
								{prompt.length}/500
							</span>
						}
					>
						<Textarea
							id="prompt"
							placeholder={promptPlaceholder}
							className="min-h-30 resize-none text-base"
							maxLength={500}
							value={prompt}
							disabled={isReadOnly}
							onChange={(event) => setPrompt(event.target.value)}
						/>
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
										onClick={() => setAudioMode(option.id)}
										className="flex flex-col gap-2 p-4 text-left"
									>
										<div className="text-xl">{option.emoji}</div>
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
										<span className="text-xl">{option.emoji}</span>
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

					{audioMode === "narration" ? (
						<div className="space-y-5 rounded-[calc(var(--radius)+8px)] border border-[hsl(var(--linked-fields-border))] bg-[hsl(var(--linked-fields-bg))] p-4 sm:p-5 animate-in fade-in zoom-in-95 duration-200">
							<div className="flex flex-col gap-2">
								<span className="inline-flex w-fit items-center rounded-full border border-[hsl(var(--linked-fields-pill-border))] bg-[hsl(var(--linked-fields-pill-bg))] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--linked-fields-pill-text))]">
									{copy.videoSetup.narrationSectionBadge}
								</span>
								<Typography
									variant="sm"
									className="text-[hsl(var(--linked-fields-text))]"
								>
									{copy.videoSetup.narrationSectionDescription}
								</Typography>
							</div>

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
												{lang === "fr"
													? `🇫🇷 ${copy.videoSetup.languageOptions.fr}`
													: `🇬🇧 ${copy.videoSetup.languageOptions.en}`}
											</ToggleButton>
										);
									})}
								</div>
							</FormField>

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
						</div>
					) : null}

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
									audioMode,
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
