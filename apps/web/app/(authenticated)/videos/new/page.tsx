"use client";

import {
	CHARACTER_OPTIONS,
	type DecomposedScene,
	SCENE_COUNT_OPTIONS,
	type SceneCountOption,
	TEMPLATE_META,
	VIDEO_STEPS,
	type VideoCharacter,
} from "@framly/shared";
import {
	BookOpen,
	ChevronLeft,
	Clapperboard,
	Loader2,
	Sparkles,
	Sword,
	Zap,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
import { usePreviewAudio } from "@/components/dashboard/hooks/usePreviewAudio";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { SceneEditor } from "@/components/videos/SceneEditor";
import { Stepper } from "@/components/videos/Stepper";
import { cn } from "@/lib/utils";

type Template = "educatif" | "cinema" | "anime";
type Language = "fr" | "en";
type Step = "form" | "scenes";

const TEMPLATE_ICONS: Record<Template, React.ElementType> = {
	educatif: BookOpen,
	cinema: Clapperboard,
	anime: Sword,
};

// ─── Page ────────────────────────────────────────────────────────────────────

export default function NewVideoPage() {
	const searchParams = useSearchParams();
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();
	const { createVideo, isCreating } = useCreateVideo();
	const { generateAudio, generatingIds } = usePreviewAudio();

	const [step, setStep] = useState<Step>("form");
	const [prompt, setPrompt] = useState(searchParams.get("prompt") ?? "");
	const [template, setTemplate] = useState<Template>(
		(searchParams.get("template") as Template) ?? "educatif",
	);
	const [sceneCount, setSceneCount] = useState<SceneCountOption>(4);
	const [language, setLanguage] = useState<Language>("fr");
	const [character, setCharacter] = useState<VideoCharacter>("none");
	const [scenes, setScenes] = useState<DecomposedScene[]>([]);

	const canSubmitForm = prompt.trim().length >= 10 && !isDecomposing;
	const canSubmitScenes = scenes.length > 0 && !isCreating && generatingIds.size === 0;

	async function handleDecompose() {
		if (!canSubmitForm) return;
		const result = await decomposeScenes({
			prompt,
			template,
			sceneCount,
			language,
			character,
		});
		if (!result) return;

		setScenes(result);
		setStep("scenes");

		// Auto-génère l'audio pour toutes les scènes dès l'étape 1
		const audioResults = await generateAudio(
			result.map((s) => ({ id: s.id, narration: s.narration })),
		);
		if (audioResults) {
			const audioMap = new Map(audioResults.map((r) => [r.id, r.audioUrl]));
			setScenes(result.map((s) => ({ ...s, audioUrl: audioMap.get(s.id) ?? null })));
		}
	}

	async function handleCreate() {
		if (!canSubmitScenes) return;
		await createVideo({ prompt, template, language, character, scenes });
	}

	function updateScene(index: number, updated: DecomposedScene) {
		setScenes((prev) => prev.map((s, i) => (i === index ? updated : s)));
	}

	async function handleGenerateAudio(index: number) {
		const scene = scenes[index];
		if (!scene) return;
		const results = await generateAudio([{ id: scene.id, narration: scene.narration }]);
		if (results?.[0]) {
			updateScene(index, { ...scene, audioUrl: results[0].audioUrl });
		}
	}

	// ── Step: form ──────────────────────────────────────────────────────────

	if (step === "form") {
		return (
			<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
				<div className="w-full max-w-2xl flex flex-col gap-8">
					<div className="flex flex-col gap-2">
						<Stepper steps={VIDEO_STEPS} activeIndex={0} />
						<Typography variant="h2">Nouvelle vidéo</Typography>
						<Typography variant="sm" color="muted">
							Décris ta vidéo, choisis un style — on génère le reste.
						</Typography>
					</div>

					{/* Prompt */}
					<FormField
						id="prompt"
						label="Ton idée"
						action={
							<span className="text-xs text-muted-foreground">
								{prompt.length}/500
							</span>
						}
					>
						<Textarea
							id="prompt"
							placeholder="Ex : Explique pourquoi la chute de Rome a changé le monde en 60 secondes..."
							className="min-h-30 resize-none text-base"
							maxLength={500}
							value={prompt}
							onChange={(e) => setPrompt(e.target.value)}
						/>
					</FormField>

					{/* Template */}
					<FormField id="template" label="Style visuel">
						<div className="grid grid-cols-3 gap-3">
							{TEMPLATE_META.map((t) => {
								const Icon = TEMPLATE_ICONS[t.id];
								return (
									<ToggleButton
										key={t.id}
										selected={template === t.id}
										onClick={() => setTemplate(t.id)}
										className="flex flex-col gap-2 p-4 text-left"
									>
										<div
											className={cn(
												"flex items-center justify-center w-8 h-8 rounded-md",
												template === t.id
													? "bg-primary/10 text-primary"
													: "bg-muted text-muted-foreground",
											)}
										>
											<Icon className="h-4 w-4" />
										</div>
										<div className="flex flex-col gap-0.5">
											<span className="text-sm font-semibold">{t.label}</span>
											<span className="text-xs text-muted-foreground leading-snug">
												{t.description}
											</span>
											<span className="text-xs text-muted-foreground/70 mt-1">
												{t.example}
											</span>
										</div>
									</ToggleButton>
								);
							})}
						</div>
					</FormField>

					{/* Nombre de scènes */}
					<FormField
						id="scene-count"
						label="Nombre de scènes"
						action={
							<Typography variant="sm" color="muted">
								· {sceneCount * 5}–{sceneCount * 10}s environ
							</Typography>
						}
					>
						<div className="flex gap-2">
							{SCENE_COUNT_OPTIONS.map((n) => (
								<ToggleButton
									key={n}
									selected={sceneCount === n}
									onClick={() => setSceneCount(n)}
									className="w-12 h-10 text-sm"
								>
									{n}
								</ToggleButton>
							))}
						</div>
					</FormField>

					{/* Personnage */}
					<FormField id="character" label="Personnage central">
						<div className="grid grid-cols-4 gap-2">
							{CHARACTER_OPTIONS.map((c) => (
								<ToggleButton
									key={c.id}
									selected={character === c.id}
									onClick={() => setCharacter(c.id)}
									className="flex flex-col items-center gap-1.5 p-3 text-center"
								>
									<span className="text-xl">{c.emoji}</span>
									<span className="text-xs font-semibold leading-tight">
										{c.label}
									</span>
									<span className="text-[10px] text-muted-foreground leading-tight">
										{c.description}
									</span>
								</ToggleButton>
							))}
						</div>
					</FormField>

					{/* Langue */}
					<FormField id="language" label="Langue de la voix off">
						<div className="flex gap-2">
							{(["fr", "en"] as Language[]).map((lang) => {
								const isEn = lang === "en";
								return (
									<ToggleButton
										key={lang}
										selected={language === lang && !isEn}
										disabled={isEn}
										onClick={() => setLanguage(lang)}
										className="flex items-center gap-2 px-4 h-10 text-sm"
									>
										{lang === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
										{isEn && (
											<Badge
												variant="outline"
												className="text-[10px] py-0 px-1.5"
											>
												Bientôt
											</Badge>
										)}
									</ToggleButton>
								);
							})}
						</div>
					</FormField>

					{/* Submit */}
					<div className="flex items-center justify-between pt-2 border-t">
						<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
							<Zap className="h-4 w-4 text-amber-500" />
							<span>1 crédit</span>
						</div>
						<Button
							onClick={handleDecompose}
							disabled={!canSubmitForm}
							rightIcon={isDecomposing ? undefined : Sparkles}
						>
							{isDecomposing ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin mr-2" />
									Génération des scènes…
								</>
							) : (
								"Générer les scènes"
							)}
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// ── Step: scenes ────────────────────────────────────────────────────────

	return (
		<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
			<div className="w-full max-w-2xl flex flex-col gap-6">
				<div className="flex flex-col gap-2">
					<Stepper steps={VIDEO_STEPS} activeIndex={1} />
					<Typography variant="h2">Valide tes scènes</Typography>
					<Typography variant="sm" color="muted">
						Modifie les narrations et la durée de chaque scène avant de générer
						les images.
					</Typography>
				</div>

				<div className="flex flex-col gap-3">
					{scenes.map((scene, i) => (
						<SceneEditor
							key={scene.id}
							scene={scene}
							index={i}
							isGeneratingAudio={generatingIds.has(scene.id)}
							onChange={(updated) => updateScene(i, updated)}
							onGenerateAudio={() => handleGenerateAudio(i)}
						/>
					))}
				</div>

				<div className="flex items-center justify-between pt-2 border-t">
					<Button
						variant="ghost"
						onClick={() => setStep("form")}
						leftIcon={ChevronLeft}
					>
						Modifier le prompt
					</Button>
					<div className="flex items-center gap-3">
						<div className="flex items-center gap-1.5 text-sm text-muted-foreground">
							<Zap className="h-4 w-4 text-amber-500" />
							<span>1 crédit</span>
						</div>
						<Button
							onClick={handleCreate}
							disabled={!canSubmitScenes}
							rightIcon={isCreating ? undefined : Sparkles}
						>
							{isCreating ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin mr-2" />
									Lancement…
								</>
							) : (
								"Valider → Générer les images"
							)}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
