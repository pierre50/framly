"use client";

import type {
	TargetDurationOption,
	VideoCharacter,
	VideoTemplate,
	VideoTone,
} from "@framly/shared";
import {
	CHARACTER_OPTIONS,
	TEMPLATE_META,
	TARGET_DURATION_OPTIONS,
	TONE_OPTIONS,
	VIDEO_STEPS,
} from "@framly/shared";
import {
	BookOpen,
	Clapperboard,
	Loader2,
	Sparkles,
	Sword,
	Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { Stepper } from "@/components/videos/Stepper";
import { cn } from "@/lib/utils";

type Language = "fr" | "en";

const TEMPLATE_ICONS: Record<VideoTemplate, React.ElementType> = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
};

export interface VideoSetupValues {
	prompt: string;
	template: VideoTemplate;
	targetDurationSeconds: TargetDurationOption;
	language: Language;
	character: VideoCharacter;
	tone: VideoTone;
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
	secondaryAction,
	onSubmit,
}: VideoSetupFormProps) {
	const [prompt, setPrompt] = useState(initialValues.prompt);
	const [template, setTemplate] = useState<VideoTemplate>(initialValues.template);
	const [targetDurationSeconds, setTargetDurationSeconds] =
		useState<TargetDurationOption>(
			initialValues.targetDurationSeconds,
		);
	const [language, setLanguage] = useState<Language>(initialValues.language);
	const [character, setCharacter] = useState<VideoCharacter>(
		initialValues.character,
	);
	const [tone, setTone] = useState<VideoTone>(initialValues.tone);

	useEffect(() => {
		setPrompt(initialValues.prompt);
		setTemplate(initialValues.template);
		setTargetDurationSeconds(initialValues.targetDurationSeconds);
		setLanguage(initialValues.language);
		setCharacter(initialValues.character);
		setTone(initialValues.tone);
	}, [initialValues]);

	const canSubmit = prompt.trim().length >= 10 && !isLoading && !isReadOnly;

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-2">
				<Stepper steps={VIDEO_STEPS} activeIndex={stepperActiveIndex} />
				<Typography variant="h2">{title}</Typography>
				<Typography variant="sm" color="muted">
					{subtitle}
				</Typography>
			</div>

			<FormField
				id="prompt"
				label="Ton idee"
				action={
					<span className="text-xs text-muted-foreground">{prompt.length}/500</span>
				}
			>
				<Textarea
					id="prompt"
					placeholder="Ex : Explique pourquoi la chute de Rome a change le monde en 60 secondes..."
					className="min-h-30 resize-none text-base"
					maxLength={500}
					value={prompt}
					disabled={isReadOnly}
					onChange={(event) => setPrompt(event.target.value)}
				/>
			</FormField>

			<FormField id="template" label="Style visuel">
				<div className="grid grid-cols-3 gap-3">
					{TEMPLATE_META.map((item) => {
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
									<span className="text-sm font-semibold">{item.label}</span>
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

			<FormField
				id="target-duration"
				label="Duree cible"
				action={
					<Typography variant="sm" color="muted">
						· pense TikTok/Reels: 15 a 60 secondes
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

			<FormField id="character" label="Personnage central">
				<div className="grid grid-cols-4 gap-2">
					{CHARACTER_OPTIONS.map((option) => (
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
					))}
				</div>
			</FormField>

			<FormField id="language" label="Langue de la voix off">
				<div className="flex gap-2">
					{(["fr", "en"] as Language[]).map((lang) => {
						const isEn = lang === "en";
						return (
							<ToggleButton
								key={lang}
								selected={language === lang && !isEn}
								disabled={isEn || isReadOnly}
								onClick={() => setLanguage(lang)}
								className="flex h-10 items-center gap-2 px-4 text-sm"
							>
								{lang === "fr" ? "🇫🇷 Francais" : "🇬🇧 English"}
								{isEn ? (
									<Badge variant="outline" className="px-1.5 py-0 text-[10px]">
										Bientot
									</Badge>
								) : null}
							</ToggleButton>
						);
					})}
				</div>
			</FormField>

			<FormField id="tone" label="Ton">
				<div className="grid grid-cols-3 gap-3">
					{TONE_OPTIONS.map((option) => (
						<ToggleButton
							key={option.id}
							selected={tone === option.id}
							disabled={isReadOnly}
							onClick={() => setTone(option.id)}
							className="flex flex-col gap-2 p-4 text-left"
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

			<div className="flex items-center justify-between border-t pt-2">
				<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
					<Zap className="h-4 w-4 text-warning" />
					<span>1 credit</span>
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
