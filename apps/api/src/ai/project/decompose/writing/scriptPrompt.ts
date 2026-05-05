import type {
	ProjectLanguage,
	VideoTone,
} from "@framly/shared";
import { getNarrationCharacterTargetRange } from "../utils/helpers";

export function buildNarrationLengthInstruction(params: {
	plannedScenes: Array<{ order: number; duration: 3 | 5 | 7 | 10 }>;
	language: ProjectLanguage;
}): string {
	const avgWordLen = params.language === "fr" ? 5.5 : 4.5;
	return `NARRATION LENGTH — TARGET RANGE + HARD LIMIT (count characters including spaces before submitting):
${params.plannedScenes
	.map((scene) => {
		const range = getNarrationCharacterTargetRange(
			scene.duration,
			params.language,
		);
		const approxWords = Math.round(range.ideal / avgWordLen);
		return `- Scene ${scene.order} (${scene.duration}s): target ${range.min}-${range.ideal} characters, hard max ${range.max} (~${approxWords} words)`;
	})
	.join("\n")}
Audio and subtitle settings do not change these targets: keep the narration text useful as planning metadata even when it is not rendered.
If your narration is below the minimum character count: you MUST write more — this is subtitle screen time, not a stylistic choice. Add a concrete sentence about what the viewer sees, feels, or hears in this moment. One-line captions are not acceptable for scenes longer than 3 seconds.
If your narration is over the hard max: cut sentences, not characters. Remove the least essential clause. Do not rephrase — shorten.`;
}

export function buildNarrationDeliveryInstruction(params: {
	subtitleEnabled: boolean;
}): string {
	return params.subtitleEnabled
		? `NARRATION DELIVERY (subtitles enabled):
- Narration text will be displayed as on-screen subtitles for the full scene duration.
- The target character range is a READING TIME requirement, not a suggestion — a subtitle that is too short leaves the viewer staring at an empty screen.
- Do not write title cards or one-line captions. Each scene needs enough text to fill its screen time.
- BAD: "Le début de l'histoire." — BAD: "Paris, 2024." — BAD: "Chapitre 1." — these are title cards, not narration.
- GOOD: "Elle pose son sac sur la table. Il n'a pas encore remarqué. La pièce est silencieuse."
- Still make every scene understandable from the image and motion alone.`
		: `NARRATION DELIVERY:
- Subtitles are disabled, so narration text is internal planning metadata unless voice-over is enabled.
- Do not make the story depend on captions, title cards, readable signs, or on-screen writing.
- Put essential meaning into visible action, objects, expressions, composition, and camera movement.`;
}

export function buildStreetInterviewSpeechInstruction(params: {
	isStreetInterview: boolean;
}): string {
	if (!params.isStreetInterview) return "";
	return `STREET INTERVIEW SPEECH OVERRIDE:
- In this format, the JSON field named "narration" means: the interviewee's spoken words / subtitle transcript.
- Write it as the person speaking, not as a narrator describing the person.
- Use first person or direct address whenever possible.
- Forbidden third-person summary openings: "il raconte", "elle raconte", "il explique", "elle explique", "la personne dit", "l'homme confie", "la femme confie", "he says", "she says", "the person explains".
- The project language controls the speech language: if language=fr, write native French speech; if language=en, write native English speech.
- Write for spoken rhythm, not formal narration: short breath groups, natural pauses with the ellipsis character (…), and occasional native conversational markers only when they sound real.
- Avoid long comma chains and overpacked sentences because the generated voice may rush or swallow words.
- Keep the same speaker personality across scenes: same age, confidence, emotional restraint, and casual rhythm.`;
}

export function buildVlogSpeechInstruction(params: {
	isVlog: boolean;
	isStreetInterview: boolean;
}): string {
	if (!params.isVlog || params.isStreetInterview) return "";
	return `VLOG SPEECH OVERRIDE:
- "narration" = the creator's spoken words into the phone, not a description of what they do.
- Write what the creator SAYS — live reaction, direct address, or decision spoken aloud.
- FORBIDDEN: narration that is a stage direction ("Je descends", "Je m'agenouille", "Je glisse la photo") or a title-card fragment ("Sirènes. Bombes proches."). Rewrite as speech.
- FORBIDDEN: meta-narration that announces educational content instead of delivering it ("je chuchote comment on vit…"). Write the actual fact.
- For historical/educational vlogs: every scene must deliver at least one concrete fact, number, or detail — not a label.
- The creator speaks in the project language.`;
}

export function buildToneSpecificNarrationRules(tone: VideoTone): string {
	return tone === "serious" || tone === "dramatic"
		? `If tone is serious or dramatic:
- No modern references
- Stay grounded
- Use the briefAnalysis narrationGrammar for factual, testimonial, atmospheric, or dialogue-specific constraints
- Serious tone does NOT mean minimal narration — still hit the character target range`
		: "";
}

export function buildNarrationStructureInstruction(): string {
	return `STRUCTURE:
- Use the storyboard, productionProfile, and project bible as the source of the scene arc.
- Each scene must add one new beat and preserve the locked reveal/payoff order.`;
}
