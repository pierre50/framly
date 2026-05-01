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
- In this format, the JSON field named "narration" means: the on-camera creator's spoken words / subtitle transcript.
- Write exactly what the visible creator says to the audience in that clip. The line must be speakable while the action happens.
- Use first person, live reaction, and direct address whenever possible. The creator is not being described from outside; they are performing the vlog.
- Never write a location card, documentary caption, or third-person summary as narration. If the line sounds like a narrator describing the creator, rewrite it as the creator speaking naturally into the phone.
- The creator may be any gender or presentation implied by the source brief/casting. Do not default to a woman, man, or beauty profile unless the source brief/casting says so.
- GOOD spoken French: "Ok, je suis devant Notre-Dame… sauf qu'ils sont encore en train de la construire, et l'ouvrier vient de me crier dessus."
- GOOD spoken French with interaction: "Attendez, il me bloque avec sa hallebarde. Monsieur, je peux juste passer ?"
- Every narration must include either a live reaction, a decision, a direct audience aside, or an interaction attempt with someone/something nearby.
- Across the full scene list, avoid a sequence of pure face-camera monologues. Mix speech with physical action: fleeing/backing away, opening or blocking a door, grabbing an object, hiding, asking someone a question, reacting to an answer, or trying something that visibly fails.
- Do not make "I film / I show / I zoom / I put the phone down" the core action unless the phone itself causes the problem. The phone is the viewpoint; the scene action is the interruption, refusal, warning, object contact, blocked path, failed attempt, or decision happening during the vlog.
- If a locked storyboard beat only says someone watches or stares, upgrade the generated scene into plausible visible friction without changing the premise: a short refusal, warning gesture, hand reaching toward the phone, spear/door/body blocking the path, crowd shifting around the creator, or object pushed into their hands.
- Dialogue is welcome when the storyboard implies another person, voice, object, or obstacle can respond. Use short spoken exchanges or direct questions, but only where the interaction feels motivated.
- If another person answers the creator, keep the narration as the creator's line only; put the other person's answer in videoPrompt later as visible spoken dialogue.
- The creator speaks in the project language. Other people or creatures respond only in a language, sound, gesture, or nonverbal behavior plausible for their diegetic world. If a modern language would break the world, use gestures, confusion, refusal sounds, invented/local speech, or body language instead of modern dialogue.
- For scenes longer than 3s, give the creator enough spoken rhythm to fill the clip: two short breath groups usually work better than one caption.
- If the creator speaks in the videoPrompt, the spoken content must match this narration text exactly.`;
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
