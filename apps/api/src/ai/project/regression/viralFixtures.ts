import type {
	ProjectLanguage,
	TargetDurationOption,
	VideoTemplate,
	VideoTone,
	VideoVisualStyle,
} from "@framly/shared";

export interface ViralRegressionFixture {
	id: string;
	title: string;
	prompt: string;
	language: ProjectLanguage;
	template: VideoTemplate;
	visualStyle: VideoVisualStyle;
	tone: VideoTone;
	targetDurationSeconds: TargetDurationOption;
}

export const viralRegressionFixtures: ViralRegressionFixture[] = [
	// knowledge family (historical / science / documentary)
	{
		id: "science-knowledge",
		title: "Why ice floats",
		prompt:
			"Explain why ice floats on liquid water while almost every other solid sinks, and what that means for life on Earth.",
		language: "en",
		template: "cinema",
		visualStyle: "science",
		tone: "serious",
		targetDurationSeconds: 30,
	},
	// transformation family (before_after / restoration / makeover)
	{
		id: "before-after-room",
		title: "Chambre transformée",
		prompt:
			"Transformer une chambre encombrée et sombre en espace clair et organisé, avec un avant/après marqué.",
		language: "fr",
		template: "cinema",
		visualStyle: "before_after",
		tone: "serious",
		targetDurationSeconds: 30,
	},
	// speculative family (what_if / mashup)
	{
		id: "what-if-mood",
		title: "What if moods were visible",
		prompt:
			"What if everyone's emotional state appeared as a visible color above their head? Show the consequences in a busy city.",
		language: "en",
		template: "cinema",
		visualStyle: "what_if",
		tone: "humor",
		targetDurationSeconds: 45,
	},
	// absurd family
	{
		id: "absurd-accountant",
		title: "L'expert-comptable contre la nature",
		prompt:
			"Un expert-comptable tente de résoudre une invasion d'ours dans un camping en utilisant uniquement des tableaux Excel et des réglementations.",
		language: "fr",
		template: "cinema",
		visualStyle: "absurd",
		tone: "humor",
		targetDurationSeconds: 45,
	},
	// interview family
	{
		id: "street-interview-lesson",
		title: "Leçon de vie micro-trottoir",
		prompt:
			"Une personne raconte comment elle a compris trop tard qu'elle prenait les mauvaises décisions pour les bonnes raisons.",
		language: "fr",
		template: "cinema",
		visualStyle: "street_interview",
		tone: "serious",
		targetDurationSeconds: 30,
	},
	// atmospheric family (liminal / dreamcore / weirdcore)
	{
		id: "liminal-mall",
		title: "Empty mall at 3am",
		prompt:
			"Exploring an empty shopping mall at 3am: the lights are on, the escalators run, but one store is open and it should not be.",
		language: "en",
		template: "cinema",
		visualStyle: "liminal",
		tone: "serious",
		targetDurationSeconds: 30,
	},
];
