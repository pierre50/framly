"use client";

import type {
	TargetDurationOption,
	ProjectOutputLanguage,
	ProjectVoiceGender,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	detectSensitivePrompt,
	getAmbienceTracks,
	getAudioModeOptions,
	getSuggestedAmbienceTrackIds,
	getTemplateMeta,
	getVideoCategoryOptions,
	getVideoUiCopy,
	getVisualStyleCategory,
	getVisualStyleOptions,
	normalizeVideoVisualStyle,
} from "@framly/shared";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Typography } from "@/components/ui/Typography";
import { ProjectSetupAmbienceSection } from "@/components/videos/setup/ProjectSetupAmbienceSection";
import { ProjectSetupAudioSection } from "@/components/videos/setup/ProjectSetupAudioSection";
import { ProjectSetupCategorySection } from "@/components/videos/setup/ProjectSetupCategorySection";
import { ProjectSetupDurationSection } from "@/components/videos/setup/ProjectSetupDurationSection";
import { ProjectSetupFooter } from "@/components/videos/setup/ProjectSetupFooter";
import { ProjectSetupPromptSection } from "@/components/videos/setup/ProjectSetupPromptSection";
import { ProjectSetupTemplateSection } from "@/components/videos/setup/ProjectSetupTemplateSection";
import { ProjectSetupTypeSection } from "@/components/videos/setup/ProjectSetupTypeSection";
import { Stepper } from "@/components/videos/Stepper";
import {
	getDurationRecommendation,
	ProjectSetupLanguage as Language,
	PROMPT_MAX_LENGTH,
	PROMPT_MIN_LENGTH,
	REVEAL_ANIMATION_CLASS_NAME,
} from "@/components/videos/projectSetup.helpers";
import { useLanguage } from "@/context/LanguageContext";
import { useProfileAudioTracks } from "@/hooks/useProfileAudioTracks";

export interface ProjectSetupValues {
	prompt: string;
	template: VideoTemplate;
	targetDurationSeconds: TargetDurationOption;
	language: Language;
	outputLanguages: ProjectOutputLanguage[];
	character: VideoCharacter;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	audioMode: VideoAudioMode;
	voiceGender: ProjectVoiceGender;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
	customAmbienceTrackId: string | null;
}

interface ProjectSetupFormProps {
	initialValues: ProjectSetupValues;
	title: string;
	subtitle: string;
	submitLabel: string;
	submitLoadingLabel: string;
	isLoading: boolean;
	isReadOnly?: boolean;
	stepperActiveIndex?: number;
	stepperSteps?: readonly string[];
	requireVibeSelection?: boolean;
	secondaryAction?: ReactNode;
	onSubmit: (values: ProjectSetupValues) => void | Promise<void>;
}

export function ProjectSetupForm({
	initialValues,
	title,
	subtitle,
	submitLabel,
	submitLoadingLabel,
	isLoading,
	isReadOnly = false,
	stepperActiveIndex = 0,
	stepperSteps,
	requireVibeSelection = false,
	secondaryAction,
	onSubmit,
}: ProjectSetupFormProps) {
	const { language: appLanguage } = useLanguage();
	const copy = getVideoUiCopy(appLanguage);
	const ambienceTracks = getAmbienceTracks(appLanguage);
	const audioModeOptions = getAudioModeOptions(appLanguage);
	const categoryOptions = getVideoCategoryOptions(appLanguage);
	const templateMeta = getTemplateMeta(appLanguage);
	const [prompt, setPrompt] = useState(initialValues.prompt);
	const [template, setTemplate] = useState<VideoTemplate>(
		initialValues.template,
	);
	const [targetDurationSeconds, setTargetDurationSeconds] =
		useState<TargetDurationOption>(initialValues.targetDurationSeconds);
	const [language, setLanguage] = useState<Language>(initialValues.language);
	const [outputLanguages, setOutputLanguages] = useState<ProjectOutputLanguage[]>(
		initialValues.outputLanguages,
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
	const [voiceGender, setVoiceGender] = useState<ProjectVoiceGender>(
		initialValues.voiceGender,
	);
	const [keepSourceAudioWhenAvailable, setKeepSourceAudioWhenAvailable] =
		useState(initialValues.keepSourceAudioWhenAvailable);
	const [subtitleEnabled, setSubtitleEnabled] = useState(
		initialValues.subtitleEnabled,
	);
	const [ambienceTrackId, setAmbienceTrackId] = useState<string | null>(
		initialValues.ambienceTrackId,
	);
	const [customAmbienceTrackId, setCustomAmbienceTrackId] = useState<
		string | null
	>(initialValues.customAmbienceTrackId);
	const [showAllAmbienceTracks, setShowAllAmbienceTracks] = useState(false);
	const [ambienceSearchTerm, setAmbienceSearchTerm] = useState("");
	const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
	const [trackDurations, setTrackDurations] = useState<
		Record<string, number | null>
	>({});
	const [hasSelectedType, setHasSelectedType] = useState(
		!requireVibeSelection ||
			normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
	);
	const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
	const { tracks: customTracks } = useProfileAudioTracks();
	const postTypeFieldsRef = useRef<HTMLDivElement | null>(null);
	const shouldAutoScrollRef = useRef(false);
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const isInterviewMode =
		normalizedVisualStyle === "street_interview" ||
		selectedCategory === "interview";
	const effectiveStepperSteps =
		stepperSteps ??
		(isInterviewMode
			? copy.steps.filter((_, index) => index !== 1)
			: copy.steps);
	const durationRecommendation = getDurationRecommendation({
		prompt,
		visualStyle: normalizedVisualStyle,
	});
	const visualStyleOptions = getVisualStyleOptions(
		appLanguage,
		selectedCategory,
	);
	const promptPlaceholder =
		copy.videoSetup.promptPlaceholders[normalizedVisualStyle];
	const typeHelperText = requireVibeSelection
		? copy.videoSetup.typeHelperText
		: null;
	const trimmedPromptLength = prompt.trim().length;
	const promptIsSensitive = detectSensitivePrompt(prompt).isSensitive;
	const promptIsTooShort =
		trimmedPromptLength > 0 && trimmedPromptLength < PROMPT_MIN_LENGTH;
	const remainingPromptCharacters = Math.max(
		PROMPT_MIN_LENGTH - trimmedPromptLength,
		0,
	);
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
		setOutputLanguages(initialValues.outputLanguages);
		setTone(initialValues.tone);
		setVisualStyle(normalizeVideoVisualStyle(initialValues.visualStyle));
		setSelectedCategory(getVisualStyleCategory(initialValues.visualStyle));
		setAudioMode(initialValues.audioMode);
		setVoiceGender(initialValues.voiceGender);
		setKeepSourceAudioWhenAvailable(initialValues.keepSourceAudioWhenAvailable);
		setSubtitleEnabled(initialValues.subtitleEnabled);
		setAmbienceTrackId(initialValues.ambienceTrackId);
		setCustomAmbienceTrackId(initialValues.customAmbienceTrackId);
		setShowAllAmbienceTracks(false);
		setAmbienceSearchTerm("");
		setTrackDurations({});
		setHasSelectedType(
			!requireVibeSelection ||
				normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
		);
	}, [
		initialValues.prompt,
		initialValues.template,
		initialValues.targetDurationSeconds,
		initialValues.language,
		initialValues.outputLanguages,
		initialValues.tone,
		initialValues.visualStyle,
		initialValues.audioMode,
		initialValues.voiceGender,
		initialValues.keepSourceAudioWhenAvailable,
		initialValues.subtitleEnabled,
		initialValues.ambienceTrackId,
		initialValues.customAmbienceTrackId,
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

	async function handleCopyPrompt() {
		try {
			if (
				typeof navigator === "undefined" ||
				!navigator.clipboard ||
				typeof navigator.clipboard.writeText !== "function"
			) {
				throw new Error("clipboard_unavailable");
			}

			await navigator.clipboard.writeText(prompt);
			toast.success(copy.videoSetup.copyPromptSuccess);
		} catch {
			toast.error(copy.videoSetup.copyPromptError);
		}
	}

	function handleCategorySelect(nextCategory: VideoCategory) {
		setSelectedCategory(nextCategory);
		if (nextCategory === "interview") {
			shouldAutoScrollRef.current = requireVibeSelection;
			setVisualStyle("street_interview");
			setHasSelectedType(true);
			setAudioMode("none");
			setKeepSourceAudioWhenAvailable(true);
			setOutputLanguages([language]);
			setAmbienceTrackId(null);
			setCustomAmbienceTrackId(null);
			return;
		}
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
		const nextSuggestedTrackIds = getSuggestedAmbienceTrackIds({
			prompt,
			visualStyle: normalizedNextVisualStyle,
			template,
			tone,
		});

		shouldAutoScrollRef.current = requireVibeSelection;
		setVisualStyle(normalizedNextVisualStyle);
		setSelectedCategory(getVisualStyleCategory(normalizedNextVisualStyle));
		setHasSelectedType(true);
		if (normalizedNextVisualStyle === "street_interview") {
			setAudioMode("none");
			setKeepSourceAudioWhenAvailable(true);
			setOutputLanguages([language]);
		}
		setAmbienceTrackId(nextSuggestedTrackIds[0] ?? null);
		setCustomAmbienceTrackId(null);
	}

	function toggleOutputLanguage(nextLanguage: ProjectOutputLanguage) {
		setOutputLanguages((current) => {
			if (current.includes(nextLanguage)) {
				const nextLanguages = current.filter(
					(language) => language !== nextLanguage,
				);
				return nextLanguages.length > 0 ? nextLanguages : current;
			}

			return [...current, nextLanguage];
		});
	}

	const shouldShowPostTypeFields = hasSelectedType;
	const canSubmit =
		(!requireVibeSelection || hasSelectedType) &&
		trimmedPromptLength >= PROMPT_MIN_LENGTH &&
		!promptIsSensitive &&
		!isLoading &&
		!isReadOnly;

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-2">
				<Stepper steps={effectiveStepperSteps} activeIndex={stepperActiveIndex} />
				<Typography variant="h2">{title}</Typography>
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			</div>

			<ProjectSetupCategorySection
				copy={copy}
				categoryOptions={categoryOptions}
				selectedCategory={selectedCategory}
				isReadOnly={isReadOnly}
				onSelectCategory={handleCategorySelect}
			/>

			{selectedCategory && selectedCategory !== "interview" ? (
				<ProjectSetupTypeSection
					copy={copy}
					visualStyleOptions={visualStyleOptions}
					currentVisualStyle={visualStyle}
					hasSelectedType={hasSelectedType}
					requireTypeSelection={requireVibeSelection}
					isReadOnly={isReadOnly}
					typeHelperText={typeHelperText}
					onSelectType={handleTypeSelect}
				/>
			) : null}

				{shouldShowPostTypeFields ? (
					<div
						ref={postTypeFieldsRef}
						className={REVEAL_ANIMATION_CLASS_NAME}
					>
						<ProjectSetupPromptSection
							copy={copy}
							prompt={prompt}
							promptPlaceholder={promptPlaceholder}
							isReadOnly={isReadOnly}
							promptMaxLength={PROMPT_MAX_LENGTH}
							promptMinLength={PROMPT_MIN_LENGTH}
							promptIsTooShort={promptIsTooShort}
							promptIsSensitive={promptIsSensitive}
							remainingPromptCharacters={remainingPromptCharacters}
							trimmedPromptLength={trimmedPromptLength}
							onCopyPrompt={handleCopyPrompt}
							onPromptChange={setPrompt}
						/>

						<ProjectSetupAmbienceSection
							copy={copy}
							ambienceTrackId={ambienceTrackId}
							customAmbienceTrackId={customAmbienceTrackId}
							customTracks={customTracks}
							showAllAmbienceTracks={showAllAmbienceTracks}
							ambienceSearchTerm={ambienceSearchTerm}
							isReadOnly={isReadOnly}
							playingTrackId={playingTrackId}
							suggestedAmbienceTrackIds={suggestedAmbienceTrackIds}
							filteredAmbienceTracks={filteredAmbienceTracks}
							collapsedAmbienceTracks={collapsedAmbienceTracks}
							trackDurations={trackDurations}
							audioRefs={audioRefs}
							onToggleLibrary={() => {
								setShowAllAmbienceTracks((current) => {
									const nextValue = !current;
									if (!nextValue) {
										setAmbienceSearchTerm("");
									}
									return nextValue;
								});
							}}
							onSearchTermChange={setAmbienceSearchTerm}
							onClearSearch={() => setAmbienceSearchTerm("")}
							onSelectNoTrack={() => {
								setAmbienceTrackId(null);
								setCustomAmbienceTrackId(null);
							}}
							onSelectTrack={(trackId) => {
								setAmbienceTrackId(trackId);
								setCustomAmbienceTrackId(null);
							}}
							onSelectCustomTrack={(trackId) => {
								setCustomAmbienceTrackId(trackId);
								setAmbienceTrackId(null);
							}}
							onToggleTrackPreview={toggleTrackPreview}
							onTrackEnded={(trackId) =>
								setPlayingTrackId((current) =>
									current === trackId ? null : current,
								)
							}
							onTrackMetadataLoaded={(trackId, durationSeconds) => {
								setTrackDurations((current) => {
									if (current[trackId] === durationSeconds) {
										return current;
									}

									return {
										...current,
										[trackId]: durationSeconds,
									};
								});
							}}
						/>

						<ProjectSetupTemplateSection
							copy={copy}
							template={template}
							templateMeta={templateMeta}
							isReadOnly={isReadOnly}
							onTemplateChange={setTemplate}
						/>

						<ProjectSetupAudioSection
							copy={copy}
							audioModeOptions={audioModeOptions}
							audioMode={audioMode}
							voiceGender={voiceGender}
							language={language}
							outputLanguages={outputLanguages}
							keepSourceAudioWhenAvailable={keepSourceAudioWhenAvailable}
							subtitleEnabled={subtitleEnabled}
							nativeAudioOnly={isInterviewMode}
							isReadOnly={isReadOnly}
							onAudioModeChange={(nextAudioMode) => {
								setAudioMode(nextAudioMode);
								if (nextAudioMode === "narration") {
									setKeepSourceAudioWhenAvailable(false);
								}
							}}
							onVoiceGenderChange={setVoiceGender}
							onKeepSourceAudioChange={setKeepSourceAudioWhenAvailable}
							onOutputLanguageToggle={toggleOutputLanguage}
							onSubtitleChange={setSubtitleEnabled}
						/>

						<ProjectSetupDurationSection
							copy={copy}
							targetDurationSeconds={targetDurationSeconds}
							recommendedDuration={durationRecommendation.duration}
							recommendedDurationReason={recommendedDurationReason}
							isReadOnly={isReadOnly}
							onTargetDurationChange={setTargetDurationSeconds}
							onApplyRecommendedDuration={() =>
								setTargetDurationSeconds(durationRecommendation.duration)
							}
						/>

					</div>
			) : null}

			<ProjectSetupFooter
				creditLabel={copy.videoSetup.creditLabel}
				isReadOnly={isReadOnly}
				isLoading={isLoading}
				canSubmit={canSubmit}
				submitLabel={submitLabel}
				submitLoadingLabel={submitLoadingLabel}
				secondaryAction={secondaryAction}
				onSubmit={() => {
					if (promptIsSensitive) {
						toast.error(copy.videoSetup.sensitivePromptError);
						return;
					}

					onSubmit({
						prompt,
						template,
						targetDurationSeconds,
						language,
						outputLanguages: isInterviewMode ? [language] : outputLanguages,
						character: "none",
						tone,
						visualStyle,
						audioMode: isInterviewMode ? "none" : audioMode,
						voiceGender,
						keepSourceAudioWhenAvailable: isInterviewMode
							? true
							: keepSourceAudioWhenAvailable,
						subtitleEnabled,
						ambienceTrackId,
						customAmbienceTrackId,
					});
				}}
			/>
		</div>
	);
}
