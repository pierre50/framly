"use client";

import type {
	ProjectOutputLanguage,
	ProjectVoiceGender,
	VideoAudioMode,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";
import {
	getAmbienceTracks,
	getAudioModeOptions,
	getSuggestedAmbienceTrackIds,
	getTemplateMeta,
	getVideoUiCopy,
	normalizeVideoVisualStyle,
} from "@framly/shared";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Typography } from "@/components/ui/Typography";
import { ProjectSetupAmbienceSection } from "@/components/videos/setup/ProjectSetupAmbienceSection";
import { ProjectSetupAudioSection } from "@/components/videos/setup/ProjectSetupAudioSection";
import { ProjectSetupFooter } from "@/components/videos/setup/ProjectSetupFooter";
import { ProjectSetupTemplateSection } from "@/components/videos/setup/ProjectSetupTemplateSection";
import { Stepper } from "@/components/videos/Stepper";
import { type ProjectSetupLanguage as Language } from "@/components/videos/projectSetup.helpers";
import { useLanguage } from "@/context/LanguageContext";
import { useProfileAudioTracks } from "@/hooks/useProfileAudioTracks";

export interface ProjectProductionSettingsValues {
	template: VideoTemplate;
	language: Language;
	outputLanguages: ProjectOutputLanguage[];
	audioMode: VideoAudioMode;
	voiceGender: ProjectVoiceGender;
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	ambienceTrackId: string | null;
	customAmbienceTrackId: string | null;
}

interface ProjectProductionSettingsFormProps {
	initialValues: ProjectProductionSettingsValues;
	title: string;
	subtitle: string;
	showHeader?: boolean;
	submitLabel: string;
	submitLoadingLabel: string;
	isLoading: boolean;
	prompt: string;
	tone: VideoTone;
	visualStyle: VideoVisualStyle;
	preferNoNarration?: boolean;
	isReadOnly?: boolean;
	stepperActiveIndex?: number;
	stepperSteps?: readonly string[];
	creditLabel?: string;
	secondaryAction?: ReactNode;
	onSubmit: (
		values: ProjectProductionSettingsValues,
	) => void | Promise<void>;
}

export function ProjectProductionSettingsForm({
	initialValues,
	title,
	subtitle,
	showHeader = true,
	submitLabel,
	submitLoadingLabel,
	isLoading,
	prompt,
	tone,
	visualStyle,
	preferNoNarration = false,
	isReadOnly = false,
	stepperActiveIndex = 0,
	stepperSteps,
	creditLabel,
	secondaryAction,
	onSubmit,
}: ProjectProductionSettingsFormProps) {
	const { language: appLanguage } = useLanguage();
	const copy = getVideoUiCopy(appLanguage);
	const ambienceTracks = getAmbienceTracks(appLanguage);
	const audioModeOptions = getAudioModeOptions(appLanguage);
	const templateMeta = getTemplateMeta(appLanguage);
	const [template, setTemplate] = useState<VideoTemplate>(initialValues.template);
	const [language, setLanguage] = useState<Language>(initialValues.language);
	const [outputLanguages, setOutputLanguages] = useState<ProjectOutputLanguage[]>(
		initialValues.outputLanguages,
	);
	const [audioMode, setAudioMode] = useState<VideoAudioMode>(
		preferNoNarration ? "none" : initialValues.audioMode,
	);
	const shouldPreferNativeClipAudio = preferNoNarration;
	const [voiceGender, setVoiceGender] = useState<ProjectVoiceGender>(
		initialValues.voiceGender,
	);
	const [keepSourceAudioWhenAvailable, setKeepSourceAudioWhenAvailable] =
		useState(
			shouldPreferNativeClipAudio
				? true
				: initialValues.keepSourceAudioWhenAvailable,
		);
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
	const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
	const { tracks: customTracks } = useProfileAudioTracks();
	const normalizedVisualStyle = normalizeVideoVisualStyle(visualStyle);
	const isInterviewMode = normalizedVisualStyle === "street_interview";
	const effectiveStepperSteps = stepperSteps ?? copy.steps;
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
		setTemplate(initialValues.template);
		setLanguage(initialValues.language);
		setOutputLanguages(initialValues.outputLanguages);
		setAudioMode(preferNoNarration ? "none" : initialValues.audioMode);
		setVoiceGender(initialValues.voiceGender);
		setKeepSourceAudioWhenAvailable(
			shouldPreferNativeClipAudio
				? true
				: initialValues.keepSourceAudioWhenAvailable,
		);
		setSubtitleEnabled(initialValues.subtitleEnabled);
		setAmbienceTrackId(initialValues.ambienceTrackId);
		setCustomAmbienceTrackId(initialValues.customAmbienceTrackId);
		setShowAllAmbienceTracks(false);
		setAmbienceSearchTerm("");
		setTrackDurations({});
	}, [
		initialValues.ambienceTrackId,
		initialValues.audioMode,
		initialValues.customAmbienceTrackId,
		initialValues.keepSourceAudioWhenAvailable,
		initialValues.language,
		initialValues.outputLanguages,
		initialValues.subtitleEnabled,
		initialValues.template,
		initialValues.voiceGender,
		preferNoNarration,
		shouldPreferNativeClipAudio,
	]);

	useEffect(
		() => () => {
			for (const audio of Object.values(audioRefs.current)) {
				audio?.pause();
			}
		},
		[],
	);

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

	return (
		<div className="flex flex-col gap-8">
			{showHeader ? (
				<div className="flex flex-col gap-2">
					<Stepper
						steps={effectiveStepperSteps}
						activeIndex={stepperActiveIndex}
					/>
					<Typography variant="h2">{title}</Typography>
					<Typography variant="sm" color="muted">
						{subtitle}
					</Typography>
				</div>
			) : null}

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

			<ProjectSetupFooter
				creditLabel={creditLabel}
				isReadOnly={isReadOnly}
				isLoading={isLoading}
				canSubmit={!isLoading && !isReadOnly}
				submitLabel={submitLabel}
				submitLoadingLabel={submitLoadingLabel}
				secondaryAction={secondaryAction}
				onSubmit={() =>
					onSubmit({
						template,
						language,
						outputLanguages: isInterviewMode ? [language] : outputLanguages,
						audioMode: isInterviewMode ? "none" : audioMode,
						voiceGender,
						keepSourceAudioWhenAvailable: isInterviewMode
							? true
							: keepSourceAudioWhenAvailable,
						subtitleEnabled,
						ambienceTrackId,
						customAmbienceTrackId,
					})
				}
			/>
		</div>
	);
}
