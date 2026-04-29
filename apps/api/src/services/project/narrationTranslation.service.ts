import { randomUUID } from "node:crypto";
import type {
	ProjectLanguage,
	SceneDurationOption,
	VideoTone,
} from "@framly/shared";
import { getNarrationCharacterLimit } from "@framly/shared";
import type { FastifyInstance } from "fastify";
import OpenAI from "openai";
import { isFakeMode } from "../../ai/project/decompose/dev/fakeData";
import { createProjectAiCall } from "./projectAiCallStore";

interface TranslatableNarrationScene {
	id: string;
	order: number;
	duration: SceneDurationOption;
	narration: string;
}

interface TranslatedNarrationScene {
	id: string;
	narration: string;
}

const OPENAI_TRANSLATION_MODEL =
	process.env.OPENAI_TRANSLATION_MODEL?.trim() || "gpt-4o-mini";

const LANGUAGE_LABELS: Record<ProjectLanguage, string> = {
	fr: "French",
	en: "English",
};

function cleanNarration(value: unknown): string {
	return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function buildFakeTranslatedNarration(
	scene: TranslatableNarrationScene,
	targetLanguage: ProjectLanguage,
): string {
	if (targetLanguage === "en") {
		const options = [
			"Watch this moment shift on screen. The same idea is now told in English, with the scene keeping its original rhythm and visual focus.",
			"This English test narration follows the current scene. It keeps the timing short, clear, and ready for the final localized render.",
			"Here, the video switches to an English voice-over. The images stay the same, while the final export proves the translation path works.",
			"This is the English version for this beat. It is generated in fake mode so subtitles, voice, and assembly can be tested end to end.",
		];
		return (
			options[(scene.order - 1) % options.length] ??
			"English fake narration for localized assembly testing."
		);
	}

	const options = [
		"Regarde ce moment basculer à l'écran. La même idée est maintenant racontée en français, avec le rythme et le focus visuel de la scène.",
		"Cette narration française de test suit la scène actuelle. Elle reste courte, claire et prête pour le rendu final localisé.",
		"Ici, la vidéo passe en voix off française. Les images restent les mêmes, pendant que l'export final valide le chemin de traduction.",
		"Ceci est la version française de ce beat. Elle est générée en fake mode pour tester les sous-titres, la voix et l'assemblage complet.",
	];
	return (
		options[(scene.order - 1) % options.length] ??
		"Narration française de test pour valider l'assemblage localisé."
	);
}

function buildTranslationSystemPrompt() {
	return [
		"You adapt short-form video narration between French and English.",
		"Return natural spoken voice-over, not literal subtitles.",
		"Preserve meaning, tone, hook, sequence, and concrete details.",
		"Respect each scene duration and max character budget.",
		"Return strict JSON only.",
	].join("\n");
}

function buildTranslationUserPrompt(input: {
	sourceLanguage: ProjectLanguage;
	targetLanguage: ProjectLanguage;
	tone: VideoTone;
	scenes: TranslatableNarrationScene[];
}) {
	const scenes = input.scenes.map((scene) => ({
		id: scene.id,
		order: scene.order,
		durationSeconds: scene.duration,
		maxCharacters: getNarrationCharacterLimit(
			scene.duration,
			input.targetLanguage,
		),
		narration: scene.narration,
	}));

	return JSON.stringify({
		task: "translate_and_adapt_scene_narrations",
		sourceLanguage: LANGUAGE_LABELS[input.sourceLanguage],
		targetLanguage: LANGUAGE_LABELS[input.targetLanguage],
		tone: input.tone,
		outputSchema: {
			scenes: [{ id: "same id as input", narration: "target-language text" }],
		},
		scenes,
	});
}

export async function translateNarrationScenes(
	fastify: FastifyInstance,
	input: {
		projectId: string;
		sourceLanguage: ProjectLanguage;
		targetLanguage: ProjectLanguage;
		tone: VideoTone;
		scenes: TranslatableNarrationScene[];
	},
): Promise<TranslatedNarrationScene[]> {
	if (input.sourceLanguage === input.targetLanguage) {
		return input.scenes.map((scene) => ({
			id: scene.id,
			narration: scene.narration,
		}));
	}

	if (isFakeMode(fastify.config.FAKE_DATA)) {
		return input.scenes.map((scene) => ({
			id: scene.id,
			narration: buildFakeTranslatedNarration(scene, input.targetLanguage),
		}));
	}

	const openai = new OpenAI({ apiKey: fastify.config.OPENAI_API_KEY });
	const traceGroupId = randomUUID();
	const systemPrompt = buildTranslationSystemPrompt();
	const userPrompt = buildTranslationUserPrompt(input);
	const startedAt = new Date();

	try {
		const response = await openai.chat.completions.create({
			model: OPENAI_TRANSLATION_MODEL,
			temperature: 0.2,
			response_format: { type: "json_object" },
			messages: [
				{ role: "system", content: systemPrompt },
				{ role: "user", content: userPrompt },
			],
		});
		const finishedAt = new Date();
		const responseText = response.choices[0]?.message?.content ?? "{}";
		const parsed = JSON.parse(responseText) as {
			scenes?: { id?: unknown; narration?: unknown }[];
		};
		const translatedEntries: [string, string][] = [];
		for (const scene of parsed.scenes ?? []) {
			const id = String(scene.id ?? "");
			const narration = cleanNarration(scene.narration);
			if (id && narration.length > 0) {
				translatedEntries.push([id, narration]);
			}
		}
		const translatedById = new Map<string, string>(translatedEntries);
		const translatedScenes = input.scenes.map((scene) => ({
			id: scene.id,
			narration: translatedById.get(scene.id) ?? scene.narration,
		}));

		await createProjectAiCall(fastify, {
			projectId: input.projectId,
			traceGroupId,
			step: "translate_narration",
			provider: "openai",
			model: response.model || OPENAI_TRANSLATION_MODEL,
			status: "success",
			inputTokens: response.usage?.prompt_tokens ?? null,
			outputTokens: response.usage?.completion_tokens ?? null,
			totalTokens: response.usage?.total_tokens ?? null,
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt: `${systemPrompt}\n\n${userPrompt}`,
			requestPayload: {
				model: OPENAI_TRANSLATION_MODEL,
				sourceLanguage: input.sourceLanguage,
				targetLanguage: input.targetLanguage,
				sceneCount: input.scenes.length,
			},
			responsePayload: {
				id: response.id,
				model: response.model,
				usage: response.usage ?? null,
				finishReason: response.choices[0]?.finish_reason ?? null,
			},
			responseText,
			metadata: {
				sourceLanguage: input.sourceLanguage,
				targetLanguage: input.targetLanguage,
				tone: input.tone,
			},
		});

		return translatedScenes;
	} catch (error) {
		const finishedAt = new Date();
		await createProjectAiCall(fastify, {
			projectId: input.projectId,
			traceGroupId,
			step: "translate_narration",
			provider: "openai",
			model: OPENAI_TRANSLATION_MODEL,
			status: "error",
			latencyMs: finishedAt.getTime() - startedAt.getTime(),
			startedAt: startedAt.toISOString(),
			finishedAt: finishedAt.toISOString(),
			systemPrompt,
			userPrompt,
			finalPrompt: `${systemPrompt}\n\n${userPrompt}`,
			requestPayload: {
				model: OPENAI_TRANSLATION_MODEL,
				sourceLanguage: input.sourceLanguage,
				targetLanguage: input.targetLanguage,
				sceneCount: input.scenes.length,
			},
			errorMessage:
				error instanceof Error ? error.message : "Narration translation failed",
			metadata: {
				sourceLanguage: input.sourceLanguage,
				targetLanguage: input.targetLanguage,
				tone: input.tone,
			},
		});
		throw error;
	}
}
