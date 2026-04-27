import "dotenv/config";
import { randomUUID } from "node:crypto";
import { decomposePrompt } from "../decomposePrompt";
import { critiqueDecomposedScenes } from "../decompose/directorCritic";
import { viralRegressionFixtures } from "./viralFixtures";

function getArgValue(name: string): string | null {
	const prefix = `--${name}=`;
	const arg = process.argv.find((item) => item.startsWith(prefix));
	return arg ? arg.slice(prefix.length) : null;
}

async function main() {
	const fixtureId = getArgValue("fixture");
	const providerArg = getArgValue("provider");
	const provider =
		providerArg === "anthropic" || providerArg === "fal" || providerArg === "openai"
			? providerArg
			: "openai";
	const fixtures = fixtureId
		? viralRegressionFixtures.filter((fixture) => fixture.id === fixtureId)
		: viralRegressionFixtures;

	if (!fixtures.length) {
		throw new Error(`No viral regression fixture found for ${fixtureId}`);
	}

	const results = [];
	for (const fixture of fixtures) {
		const result = await decomposePrompt({
			prompt: fixture.prompt,
			template: fixture.template,
			targetDurationSeconds: fixture.targetDurationSeconds,
			language: fixture.language,
			character: "none",
			tone: fixture.tone,
			visualStyle: fixture.visualStyle,
			audioMode: fixture.visualStyle === "street_interview" ? "none" : "narration",
			subtitleEnabled: true,
			cast: [],
			continuity: null,
			provider,
			openaiApiKey: process.env.OPENAI_API_KEY,
			falApiKey: process.env.FAL_KEY,
			anthropicApiKey: process.env.ANTHROPIC_API_KEY,
			traceGroupId: `viral-regression-${fixture.id}-${randomUUID()}`,
			lowQuality: false,
		});

		const critique = critiqueDecomposedScenes({
			scenes: result.scenes,
			visualStyle: fixture.visualStyle,
			language: fixture.language,
		});
		results.push({
			id: fixture.id,
			title: fixture.title,
			sceneCount: result.scenes.length,
			score: critique.score,
			findings: critique.findings,
			userError: result.userError ?? null,
			scenes: result.scenes.map((scene) => ({
				order: scene.order,
				duration: scene.duration,
				narration: scene.narration,
				warnings: scene.promptQualityWarnings ?? [],
			})),
		});
	}

	console.log(JSON.stringify({ results }, null, 2));
	if (results.some((result) => result.userError || result.score < 70)) {
		process.exitCode = 1;
	}
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
