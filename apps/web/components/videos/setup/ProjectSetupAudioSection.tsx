"use client";

import type {
	ProjectOutputLanguage,
	ProjectVoiceGender,
	VideoAudioMode,
	VideoUiCopy,
} from "@framly/shared";
import { Check, MessageSquareText, UserRound, Volume2, VolumeX } from "lucide-react";
import { FormField } from "@/components/ui/FormField";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import {
	AUDIO_MODE_ICONS,
	ProjectSetupLanguage,
	ProjectSetupOptionIcon,
} from "@/components/videos/projectSetup.helpers";

interface AudioModeOption {
	id: VideoAudioMode;
	label: string;
	description: string;
}

interface ProjectSetupAudioSectionProps {
	copy: VideoUiCopy;
	audioModeOptions: AudioModeOption[];
	audioMode: VideoAudioMode;
	voiceGender: ProjectVoiceGender;
	language: ProjectSetupLanguage;
	outputLanguages: ProjectOutputLanguage[];
	keepSourceAudioWhenAvailable: boolean;
	subtitleEnabled: boolean;
	nativeAudioOnly?: boolean;
	isReadOnly: boolean;
	onAudioModeChange: (audioMode: VideoAudioMode) => void;
	onVoiceGenderChange: (voiceGender: ProjectVoiceGender) => void;
	onKeepSourceAudioChange: (enabled: boolean) => void;
	onOutputLanguageToggle: (language: ProjectOutputLanguage) => void;
	onSubtitleChange: (enabled: boolean) => void;
}

export function ProjectSetupAudioSection({
	copy,
	audioModeOptions,
	audioMode,
	voiceGender,
	language,
	outputLanguages,
	keepSourceAudioWhenAvailable,
	subtitleEnabled,
	nativeAudioOnly = false,
	isReadOnly,
	onAudioModeChange,
	onVoiceGenderChange,
	onKeepSourceAudioChange,
	onOutputLanguageToggle,
	onSubtitleChange,
}: ProjectSetupAudioSectionProps) {
	return (
		<>
			{nativeAudioOnly ? null : (
				<FormField id="audio-mode" label={copy.videoSetup.audioModeLabel}>
					<div className="grid grid-cols-2 gap-3">
						{audioModeOptions.map((option) => (
							<ToggleButton
								key={option.id}
								selected={audioMode === option.id}
								disabled={isReadOnly}
								onClick={() => onAudioModeChange(option.id)}
								className="flex flex-col gap-2 p-4 text-left"
							>
								<ProjectSetupOptionIcon
									icon={AUDIO_MODE_ICONS[option.id]}
									selected={audioMode === option.id}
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
			)}

			{audioMode === "narration" && !nativeAudioOnly ? (
				<FormField
					id="voice-gender"
					label={copy.videoSetup.voiceGenderLabel}
					action={
						<Typography variant="sm" color="muted">
							{copy.videoSetup.voiceGenderHelp}
						</Typography>
					}
				>
					<div className="grid grid-cols-2 gap-3">
						<ToggleButton
							selected={voiceGender === "female"}
							disabled={isReadOnly}
							onClick={() => onVoiceGenderChange("female")}
							className="flex items-start gap-3 p-4 text-left"
						>
							<UserRound className="mt-0.5 h-4 w-4 shrink-0" />
							<div className="flex flex-col gap-0.5">
								<span className="text-sm font-semibold">
									{copy.videoSetup.voiceGenderFemale}
								</span>
								<span className="text-xs leading-snug text-muted-foreground">
									{copy.videoSetup.voiceGenderFemaleDescription}
								</span>
							</div>
						</ToggleButton>
						<ToggleButton
							selected={voiceGender === "male"}
							disabled={isReadOnly}
							onClick={() => onVoiceGenderChange("male")}
							className="flex items-start gap-3 p-4 text-left"
						>
							<UserRound className="mt-0.5 h-4 w-4 shrink-0" />
							<div className="flex flex-col gap-0.5">
								<span className="text-sm font-semibold">
									{copy.videoSetup.voiceGenderMale}
								</span>
								<span className="text-xs leading-snug text-muted-foreground">
									{copy.videoSetup.voiceGenderMaleDescription}
								</span>
							</div>
						</ToggleButton>
					</div>
				</FormField>
			) : null}

			{audioMode === "none" && !nativeAudioOnly ? (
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
							onClick={() => onKeepSourceAudioChange(true)}
							className="flex flex-col gap-2 p-4 text-left"
						>
							<ProjectSetupOptionIcon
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
							onClick={() => onKeepSourceAudioChange(false)}
							className="flex flex-col gap-2 p-4 text-left"
						>
							<ProjectSetupOptionIcon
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

			{(audioMode === "narration" || subtitleEnabled) && !nativeAudioOnly ? (
				<FormField
					id="output-languages"
					label={copy.videoSetup.outputLanguagesLabel}
					action={
						<Typography variant="sm" color="muted">
							{copy.videoSetup.sourceLanguageHint(
								language === "fr"
									? copy.videoSetup.languageOptions.fr
									: copy.videoSetup.languageOptions.en,
							)}
						</Typography>
					}
				>
					<div className="flex gap-2">
						{(["fr", "en"] as ProjectOutputLanguage[]).map((lang) => (
							<ToggleButton
								key={lang}
								selected={outputLanguages.includes(lang)}
								disabled={isReadOnly}
								onClick={() => onOutputLanguageToggle(lang)}
								className="flex h-10 items-center gap-2 px-4 text-sm"
							>
								{outputLanguages.includes(lang) ? (
									<Check className="h-3.5 w-3.5" />
								) : null}
								<span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
									{lang.toUpperCase()}
								</span>
								{lang === "fr"
									? copy.videoSetup.languageOptions.fr
									: copy.videoSetup.languageOptions.en}
							</ToggleButton>
						))}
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
						onClick={() => onSubtitleChange(true)}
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
						onClick={() => onSubtitleChange(false)}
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
		</>
	);
}
