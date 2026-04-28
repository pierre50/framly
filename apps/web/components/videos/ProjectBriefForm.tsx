"use client";

import type {
	TargetDurationOption,
	VideoCategory,
	VideoVisualStyle,
} from "@framly/shared";
import {
	detectSensitivePrompt,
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
import { ProjectSetupCategorySection } from "@/components/videos/setup/ProjectSetupCategorySection";
import { ProjectSetupDurationSection } from "@/components/videos/setup/ProjectSetupDurationSection";
import { ProjectSetupFooter } from "@/components/videos/setup/ProjectSetupFooter";
import { ProjectSetupPromptSection } from "@/components/videos/setup/ProjectSetupPromptSection";
import { ProjectSetupTypeSection } from "@/components/videos/setup/ProjectSetupTypeSection";
import { Stepper } from "@/components/videos/Stepper";
import {
	getDurationRecommendation,
	type ProjectSetupLanguage as Language,
	PROMPT_MAX_LENGTH,
	PROMPT_MIN_LENGTH,
	REVEAL_ANIMATION_CLASS_NAME,
} from "@/components/videos/projectSetup.helpers";
import { useLanguage } from "@/context/LanguageContext";

export interface ProjectBriefValues {
	prompt: string;
	language: Language;
	visualStyle: VideoVisualStyle;
	targetDurationSeconds: TargetDurationOption;
}

interface ProjectBriefFormProps {
	initialValues: ProjectBriefValues;
	title: string;
	subtitle: string;
	showStepper?: boolean;
	submitLabel: string;
	submitLoadingLabel: string;
	isLoading: boolean;
	isReadOnly?: boolean;
	stepperActiveIndex?: number;
	stepperSteps?: readonly string[];
	requireVibeSelection?: boolean;
	hideDirectionSelection?: boolean;
	promptErrorMessage?: string | null;
	onPromptEdited?: () => void;
	creditLabel?: string;
	secondaryAction?: ReactNode;
	onSubmit: (values: ProjectBriefValues) => void | Promise<void>;
}

export function ProjectBriefForm({
	initialValues,
	title,
	subtitle,
	showStepper = true,
	submitLabel,
	submitLoadingLabel,
	isLoading,
	isReadOnly = false,
	stepperActiveIndex = 0,
	stepperSteps,
	requireVibeSelection = false,
	hideDirectionSelection = false,
	promptErrorMessage,
	onPromptEdited,
	creditLabel,
	secondaryAction,
	onSubmit,
}: ProjectBriefFormProps) {
	const { language: appLanguage } = useLanguage();
	const copy = getVideoUiCopy(appLanguage);
	const categoryOptions = getVideoCategoryOptions(appLanguage);
	const [prompt, setPrompt] = useState(initialValues.prompt);
	const [language, setLanguage] = useState<Language>(initialValues.language);
	const [visualStyle, setVisualStyle] = useState<VideoVisualStyle>(
		normalizeVideoVisualStyle(initialValues.visualStyle),
	);
	const [targetDurationSeconds, setTargetDurationSeconds] =
		useState<TargetDurationOption>(initialValues.targetDurationSeconds);
	const [selectedCategory, setSelectedCategory] =
		useState<VideoCategory | null>(
			getVisualStyleCategory(initialValues.visualStyle),
		);
	const [hasSelectedType, setHasSelectedType] = useState(
		hideDirectionSelection ||
			!requireVibeSelection ||
			normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
	);
	const postTypeFieldsRef = useRef<HTMLDivElement | null>(null);
	const shouldAutoScrollRef = useRef(false);
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const effectiveStepperSteps = stepperSteps ?? copy.steps;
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
		setLanguage(initialValues.language);
		setVisualStyle(normalizeVideoVisualStyle(initialValues.visualStyle));
		setTargetDurationSeconds(initialValues.targetDurationSeconds);
		setSelectedCategory(getVisualStyleCategory(initialValues.visualStyle));
		setHasSelectedType(
			!requireVibeSelection ||
				normalizeVideoVisualStyle(initialValues.visualStyle) !== "none",
		);
	}, [
		initialValues.language,
		initialValues.prompt,
		initialValues.targetDurationSeconds,
		initialValues.visualStyle,
		requireVibeSelection,
	]);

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
		shouldAutoScrollRef.current = requireVibeSelection;
		setVisualStyle(normalizeVideoVisualStyle(nextVisualStyle));
		setSelectedCategory(getVisualStyleCategory(nextVisualStyle));
		setHasSelectedType(true);
	}

	const canSubmit =
		(!requireVibeSelection || hasSelectedType) &&
		trimmedPromptLength >= PROMPT_MIN_LENGTH &&
		!promptIsSensitive &&
		!isLoading &&
		!isReadOnly;

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-2">
				{showStepper ? (
					<Stepper
						steps={effectiveStepperSteps}
						activeIndex={stepperActiveIndex}
					/>
				) : null}
				<Typography variant="h2">{title}</Typography>
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			</div>

			{!hideDirectionSelection && (
				<ProjectSetupCategorySection
					copy={copy}
					categoryOptions={categoryOptions}
					selectedCategory={selectedCategory}
					isReadOnly={isReadOnly}
					onSelectCategory={handleCategorySelect}
				/>
			)}

			{!hideDirectionSelection && selectedCategory && selectedCategory !== "interview" ? (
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

			{hasSelectedType ? (
				<div ref={postTypeFieldsRef} className={REVEAL_ANIMATION_CLASS_NAME}>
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
						onPromptChange={(v) => { setPrompt(v); onPromptEdited?.(); }}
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

			{promptErrorMessage ? (
				<p className="text-sm text-destructive">{promptErrorMessage}</p>
			) : null}

			<ProjectSetupFooter
				creditLabel={creditLabel}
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
						language,
						visualStyle,
						targetDurationSeconds,
					});
				}}
			/>
		</div>
	);
}
