"use client";

import type { DecomposedScene, VideoCharacter } from "@framly/shared";
import {
	BookOpen,
	ChevronLeft,
	Clapperboard,
	Globe,
	Loader2,
	Sparkles,
	Sword,
	Zap,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCreateVideo } from "@/components/dashboard/hooks/useCreateVideo";
import { useDecomposeScenes } from "@/components/dashboard/hooks/useDecomposeScenes";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

type Template = "educatif" | "cinema" | "anime";
type Language = "fr" | "en";
type Step = "form" | "scenes";

const CHARACTERS: { id: VideoCharacter; label: string; emoji: string; description: string }[] = [
	{ id: "none",       label: "Aucun",         emoji: "🎬", description: "Visuel conceptuel" },
	{ id: "everyman",   label: "Homme lambda",  emoji: "👤", description: "Personnage moderne" },
	{ id: "skeleton",   label: "Squelette",     emoji: "💀", description: "Macabre & fun" },
	{ id: "napoleon",   label: "Napoléon",      emoji: "👑", description: "Historique" },
	{ id: "samurai",    label: "Samouraï",      emoji: "⚔️", description: "Action" },
	{ id: "scientist",  label: "Scientifique",  emoji: "🔬", description: "Éducatif" },
	{ id: "astronaut",  label: "Astronaute",    emoji: "🚀", description: "Futuriste" },
	{ id: "knight",     label: "Chevalier",     emoji: "🛡️", description: "Médiéval" },
];

const TEMPLATES: {
	id: Template;
	label: string;
	description: string;
	icon: React.ElementType;
	example: string;
}[] = [
	{
		id: "educatif",
		label: "Éducatif",
		description: "Personnage 3D cartoon, décors colorés",
		icon: BookOpen,
		example: "What If, Histoire, Science",
	},
	{
		id: "cinema",
		label: "Cinéma",
		description: "Photoréaliste, couleurs désaturées",
		icon: Clapperboard,
		example: "Storytelling, Drama",
	},
	{
		id: "anime",
		label: "Anime",
		description: "Illustration japonaise, traits nets",
		icon: Sword,
		example: "Pop culture, Gaming",
	},
];

const SCENE_OPTIONS = [3, 4, 5] as const;
const DURATION_OPTIONS = [5, 7, 10] as const;

// ─── Stepper ─────────────────────────────────────────────────────────────────

function Stepper({ step }: { step: Step }) {
	const steps = [
		{ key: "form", label: "Scènes" },
		{ key: "scenes", label: "Images" },
		{ key: "videos", label: "Vidéos" },
	];
	const activeIndex = step === "form" ? 0 : 1;

	return (
		<div className="flex items-center gap-2 text-sm">
			{steps.map((s, i) => {
				const isDone = i < activeIndex;
				const isActive = i === activeIndex;
				return (
					<div key={s.key} className="flex items-center gap-2">
						<div
							className={cn(
								"flex items-center gap-1.5 font-medium",
								isDone && "text-emerald-600",
								isActive && "text-primary",
								!isDone && !isActive && "text-muted-foreground",
							)}
						>
							<span
								className={cn(
									"w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
									isDone && "bg-emerald-100 text-emerald-700",
									isActive && "bg-primary/10 text-primary",
									!isDone && !isActive && "bg-muted text-muted-foreground",
								)}
							>
								{isDone ? "✓" : i + 1}
							</span>
							{s.label}
						</div>
						{i < steps.length - 1 && (
							<span className="text-muted-foreground/40">→</span>
						)}
					</div>
				);
			})}
		</div>
	);
}

// ─── Scene editor ─────────────────────────────────────────────────────────────

function SceneEditor({
	scene,
	index,
	onChange,
}: {
	scene: DecomposedScene;
	index: number;
	onChange: (updated: DecomposedScene) => void;
}) {
	return (
		<div className="flex flex-col gap-3 p-4 rounded-xl border border-border bg-card">
			<div className="flex items-center justify-between">
				<Typography variant="sm" className="font-semibold text-foreground/80">
					Scène {index + 1}
				</Typography>
				<div className="flex gap-1">
					{DURATION_OPTIONS.map((d) => (
						<button
							key={d}
							type="button"
							onClick={() => onChange({ ...scene, duration: d })}
							className={cn(
								"w-10 h-7 rounded text-xs font-medium border transition-all",
								scene.duration === d
									? "border-primary bg-primary/5 text-primary"
									: "border-border hover:border-primary/40 text-muted-foreground",
							)}
						>
							{d}s
						</button>
					))}
				</div>
			</div>

			<Textarea
				value={scene.narration}
				onChange={(e) => onChange({ ...scene, narration: e.target.value })}
				className="min-h-16 resize-none text-sm"
				placeholder="Texte de narration…"
			/>
		</div>
	);
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function NewVideoPage() {
	const searchParams = useSearchParams();
	const { decomposeScenes, isDecomposing } = useDecomposeScenes();
	const { createVideo, isCreating } = useCreateVideo();

	const [step, setStep] = useState<Step>("form");
	const [prompt, setPrompt] = useState(searchParams.get("prompt") ?? "");
	const [template, setTemplate] = useState<Template>(
		(searchParams.get("template") as Template) ?? "educatif",
	);
	const [sceneCount, setSceneCount] = useState<3 | 4 | 5>(4);
	const [language, setLanguage] = useState<Language>("fr");
	const [character, setCharacter] = useState<VideoCharacter>("none");
	const [scenes, setScenes] = useState<DecomposedScene[]>([]);

	const canSubmitForm = prompt.trim().length >= 10 && !isDecomposing;
	const canSubmitScenes = scenes.length > 0 && !isCreating;

	async function handleDecompose() {
		if (!canSubmitForm) return;
		const result = await decomposeScenes({ prompt, template, sceneCount, language, character });
		if (result) {
			setScenes(result);
			setStep("scenes");
		}
	}

	async function handleCreate() {
		if (!canSubmitScenes) return;
		await createVideo({ prompt, template, language, character, scenes });
	}

	function updateScene(index: number, updated: DecomposedScene) {
		setScenes((prev) => prev.map((s, i) => (i === index ? updated : s)));
	}

	// ── Step: form ──────────────────────────────────────────────────────────

	if (step === "form") {
		return (
			<div className="flex flex-col items-center justify-start py-10 px-4 min-h-full">
				<div className="w-full max-w-2xl flex flex-col gap-8">
					<div className="flex flex-col gap-2">
						<Stepper step="form" />
						<Typography variant="h2">Nouvelle vidéo</Typography>
						<Typography variant="sm" color="muted">
							Décris ta vidéo, choisis un style — on génère le reste.
						</Typography>
					</div>

					{/* Prompt */}
					<section className="flex flex-col gap-2">
						<label htmlFor="prompt" className="text-sm font-medium text-foreground">
							Ton idée
						</label>
						<Textarea
							id="prompt"
							placeholder="Ex : Explique pourquoi la chute de Rome a changé le monde en 60 secondes..."
							className="min-h-30 resize-none text-base"
							maxLength={500}
							value={prompt}
							onChange={(e) => setPrompt(e.target.value)}
						/>
						<span className="text-xs text-muted-foreground text-right self-end">
							{prompt.length}/500
						</span>
					</section>

					{/* Template */}
					<section className="flex flex-col gap-3">
						<Typography variant="sm" className="font-medium">
							Style visuel
						</Typography>
						<div className="grid grid-cols-3 gap-3">
							{TEMPLATES.map((t) => {
								const Icon = t.icon;
								const isSelected = template === t.id;
								return (
									<button
										key={t.id}
										type="button"
										onClick={() => setTemplate(t.id)}
										className={cn(
											"flex flex-col gap-2 p-4 rounded-(--radius) border text-left transition-all",
											isSelected
												? "border-primary bg-primary/5 shadow-sm"
												: "border-border hover:border-primary/40 hover:bg-muted/40",
										)}
									>
										<div
											className={cn(
												"flex items-center justify-center w-8 h-8 rounded-md",
												isSelected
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
									</button>
								);
							})}
						</div>
					</section>

					{/* Nombre de scènes */}
					<section className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Typography variant="sm" className="font-medium">
								Nombre de scènes
							</Typography>
							<Typography variant="sm" color="muted">
								· {sceneCount * 5}–{sceneCount * 10}s environ
							</Typography>
						</div>
						<div className="flex gap-2">
							{SCENE_OPTIONS.map((n) => (
								<button
									key={n}
									type="button"
									onClick={() => setSceneCount(n)}
									className={cn(
										"w-12 h-10 rounded-(--radius) border text-sm font-medium transition-all",
										sceneCount === n
											? "border-primary bg-primary/5 text-primary"
											: "border-border hover:border-primary/40 text-foreground",
									)}
								>
									{n}
								</button>
							))}
						</div>
					</section>

					{/* Personnage */}
					<section className="flex flex-col gap-3">
						<Typography variant="sm" className="font-medium">
							Personnage central
						</Typography>
						<div className="grid grid-cols-4 gap-2">
							{CHARACTERS.map((c) => {
								const isSelected = character === c.id;
								return (
									<button
										key={c.id}
										type="button"
										onClick={() => setCharacter(c.id)}
										className={cn(
											"flex flex-col items-center gap-1.5 p-3 rounded-(--radius) border text-center transition-all",
											isSelected
												? "border-primary bg-primary/5 shadow-sm"
												: "border-border hover:border-primary/40 hover:bg-muted/40",
										)}
									>
										<span className="text-xl">{c.emoji}</span>
										<span className="text-xs font-semibold leading-tight">{c.label}</span>
										<span className="text-[10px] text-muted-foreground leading-tight">{c.description}</span>
									</button>
								);
							})}
						</div>
					</section>

					{/* Langue */}
					<section className="flex flex-col gap-3">
						<div className="flex items-center gap-2">
							<Globe className="h-4 w-4 text-muted-foreground" />
							<Typography variant="sm" className="font-medium">
								Langue de la voix off
							</Typography>
						</div>
						<div className="flex gap-2">
							{(["fr", "en"] as Language[]).map((lang) => {
								const isEn = lang === "en";
								const isSelected = language === lang;
								return (
									<button
										key={lang}
										type="button"
										disabled={isEn}
										onClick={() => !isEn && setLanguage(lang)}
										className={cn(
											"flex items-center gap-2 px-4 h-10 rounded-(--radius) border text-sm font-medium transition-all",
											isSelected && !isEn
												? "border-primary bg-primary/5 text-primary"
												: "border-border text-foreground",
											isEn && "opacity-50 cursor-not-allowed",
										)}
									>
										{lang === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
										{isEn && (
											<Badge variant="outline" className="text-[10px] py-0 px-1.5">
												Bientôt
											</Badge>
										)}
									</button>
								);
							})}
						</div>
					</section>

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
					<Stepper step="scenes" />
					<Typography variant="h2">Valide tes scènes</Typography>
					<Typography variant="sm" color="muted">
						Modifie les narrations et la durée de chaque scène avant de générer les images.
					</Typography>
				</div>

				<div className="flex flex-col gap-3">
					{scenes.map((scene, i) => (
						<SceneEditor
							key={scene.id}
							scene={scene}
							index={i}
							onChange={(updated) => updateScene(i, updated)}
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
