import { randomUUID } from "node:crypto";
import type { DecomposedScene } from "@framly/shared";
import type { CanonicalVisualStyle, PlannedScene } from "../index";

export interface FakeSceneContent {
	narration: string;
	imagePrompt: string;
	videoPrompt: string;
}

function getPromptSubject(prompt: string): string {
	const cleaned = prompt.replace(/\s+/g, " ").trim();
	if (!cleaned) return "le sujet";

	const povMatch = cleaned.match(
		/\bPOV\b\s*(?:d['’]une?|de|of)?\s*([^.!?\n]+)$/i,
	);
	if (povMatch?.[1]) {
		return cleanupExtractedSubject(povMatch[1]);
	}

	const subjectMatch = cleaned.match(
		/\b(?:sujet|topic)\s*:\s*([^.!?\n]+(?:\s[^.!?\n]+){0,15})/i,
	);
	if (subjectMatch?.[1]) {
		return cleanupExtractedSubject(subjectMatch[1]);
	}

	const surMatch = cleaned.match(
		/\b(?:sur|about)\s+([^.!?\n]+(?:\s[^.!?\n]+){0,15})/i,
	);
	if (surMatch?.[1]) {
		return cleanupExtractedSubject(surMatch[1]);
	}

	const hobbyMatch = cleaned.match(
		/\b(un|une)\s+hobb?y[^.!?\n]*/i,
	);
	if (hobbyMatch?.[0]) {
		return cleanupExtractedSubject(hobbyMatch[0]);
	}

	const topic = cleanupExtractedSubject(cleaned);
	if (looksLikeInstruction(topic)) {
		return "le sujet";
	}

	const words = topic.split(/\s+/).filter(Boolean);
	if (words.length > 18) {
		return words.slice(0, 18).join(" ");
	}

	return topic;
}

function cleanupExtractedSubject(raw: string): string {
	const cleaned = raw
		.replace(/\b(structure attendue|angle éditorial|contraintes?|objectif)\b.*$/i, "")
		.replace(/^[\s:,-]+|[\s:,-]+$/g, "")
		.replace(/\s+/g, " ")
		.trim();

	if (!cleaned) return "le sujet";

	return cleaned.replace(/[.;,:!?]+$/g, "").trim() || "le sujet";
}

function looksLikeInstruction(text: string): boolean {
	return /\b(fais|cr[eé]e|g[eé]n[eé]re|write|make|create|video tiktok courte|tiktok courte)\b/i.test(
		text,
	);
}

function isGenericSubject(text: string): boolean {
	return /\b(hobby oubli[eé]|forgotten hobby|hobby|sujet|topic)\b/i.test(text);
}

function buildGenericFakeScene(
	prompt: string,
	scene: PlannedScene,
	style: string,
): FakeSceneContent {
	const baseSubject = getPromptSubject(prompt);

	return {
		narration:
			scene.order === 1
				? `${baseSubject} doit être compris immédiatement. La première scène pose l'idée principale sans détour.`
				: scene.goal.toLowerCase().includes("conclusion")
					? `Au final, ${baseSubject} se résout en une conclusion courte, claire et mémorable.`
					: `${baseSubject} avance ici avec un nouveau beat concret, lisible et facile à suivre.`,
		imagePrompt: `Over-the-shoulder shot illustrating ${baseSubject} through a dramatic frozen moment, clear foreground subject, layered background details, cinematic tension, ${style}`,
		videoPrompt:
			scene.order === 1
				? "Slow push in toward the subject as the central stakes become clear"
				: "Slow dolly back revealing the broader context around the subject",
	};
}

function buildStyleFallbackScene(
	prompt: string,
	scene: PlannedScene,
	style: string,
	visualStyle: CanonicalVisualStyle,
): FakeSceneContent {
	const subject = getPromptSubject(prompt);

	switch (visualStyle) {
		case "historical":
			return {
				narration:
					scene.order === 1
						? `Tout part d'un fait précis. ${subject} commence avec un acteur, un lieu ou une décision qui change vraiment le cours de l'histoire.`
						: scene.intent === "payoff"
							? `Au final, ${subject} se comprend par une chaîne claire de causes, d'acteurs et de conséquences concrètes.`
							: `${subject} progresse ici par un nouveau mécanisme historique, avec un acteur identifiable et une conséquence visible.`,
				imagePrompt: `Documentary-style historical scene showing ${subject} through one concrete actor, one specific environment, and one decisive visible consequence, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Slow push in revealing the key historical actor and stakes"
						: "Documentary reveal move showing the next concrete historical consequence",
			};
		case "science":
			return {
				narration:
					scene.order === 1
						? isGenericSubject(subject)
							? "On voit d'abord un phénomène concret. Quelque chose réagit, change, ou se dérègle sous nos yeux."
							: `${subject} commence par un symptôme ou un fait visible. Le hook doit montrer tout de suite ce qui se passe réellement.`
						: scene.intent === "payoff"
							? isGenericSubject(subject)
								? "À la fin, on comprend le mécanisme grâce à une cause claire et un effet visible."
								: `Au final, ${subject} s'explique par un mécanisme clair, avec des effets concrets et visibles.`
							: isGenericSubject(subject)
								? "Le mécanisme se précise avec une nouvelle réaction visible et facile à suivre."
								: `Cette scène montre une nouvelle étape du mécanisme derrière ${subject}, avec une cause et un effet lisibles.`,
				imagePrompt: `Clear science-explainer frame showing ${subject} through one visible bodily, physical, or technical mechanism, grounded details, and clean educational readability, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Clean explanatory reveal move making the mechanism obvious immediately"
						: "Slow explanatory move revealing the next visible cause and effect",
			};
		case "documentary":
			return {
				narration:
					scene.order === 1
						? isGenericSubject(subject)
							? "Au premier regard, ce hobby semble étrange. Puis un geste, un objet ou une matière le rend tout de suite concret."
							: `Le sujet est concret dès le départ. ${subject} s'ouvre sur une preuve, un lieu ou une situation réelle immédiatement lisible.`
						: scene.intent === "payoff"
							? isGenericSubject(subject)
								? "À la fin, ce n'est plus juste une curiosité: on comprend ce qui attire vraiment les gens vers ce hobby."
								: `Au final, ${subject} tient par des faits, un process clair et une conséquence qu'on peut vraiment montrer.`
							: isGenericSubject(subject)
								? "Un nouveau détail concret montre comment ce hobby fonctionne vraiment, dans la matière et dans le geste."
								: `Cette scène apporte une nouvelle preuve visuelle ou une nouvelle étape réelle dans ${subject}.`,
				imagePrompt: `Grounded documentary scene showing ${subject} with believable real-world detail, one clear proof or process beat, and an observational frame, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Observational push in revealing the real-world situation clearly"
						: "Documentary camera move revealing the next concrete proof or process beat",
			};
		case "construction":
			return {
				narration:
					scene.order === 1
						? `Le point de départ est lisible immédiatement. ${subject} commence par un lieu brut, mesuré, tracé, prêt à changer physiquement.`
						: scene.intent === "payoff"
							? `Au final, ${subject} devient une transformation complète, du terrain brut jusqu'au résultat fini et parfaitement lisible.`
							: `Cette étape fait avancer ${subject} par une vraie progression de chantier, avec matériaux, structure ou finitions visibles.`,
				imagePrompt: `Grounded construction scene showing ${subject} through one visible chantier stage, clear materials, tools, spatial continuity, and a readable physical transformation beat, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Grounded chantier push in revealing the marked site and project footprint"
						: "Construction reveal move showing the next clear physical build stage",
			};
		case "before_after":
			return {
				narration:
					scene.order === 1
						? `${subject} commence par un état initial très clair. On doit comprendre immédiatement ce qui va être transformé.`
						: scene.intent === "payoff"
							? `Le payoff final de ${subject} repose sur un contraste net entre l'avant et l'après, visible en une seconde.`
							: `${subject} avance ici par une transformation lisible, avec un changement visuel clair entre l'état initial et l'état amélioré.`,
				imagePrompt: `Transformation-focused frame showing ${subject} with a strong before-versus-after logic, clear identity of the space or object, and one satisfying upgrade beat, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Quick reveal establishing the initial state before transformation"
						: "Satisfying transformation move revealing the next visible upgrade",
			};
		case "restoration":
			return {
				narration:
					scene.order === 1
						? `${subject} s'ouvre sur l'usure, le dommage ou la casse. Le point de départ doit être tactile et évident.`
						: scene.intent === "payoff"
							? `Le payoff final de ${subject} vient du contraste entre l'objet abîmé et son état restauré.`
							: `${subject} progresse ici par une réparation concrète, une matière sauvée ou un détail remis en état.`,
				imagePrompt: `Tactile restoration frame showing ${subject} with aged materials, visible repair work, clear craft detail, and a readable renewal beat, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Slow push in on the worn damaged object before restoration begins"
						: "Detail-focused repair move revealing the next tactile restoration step",
			};
		case "makeover":
			return {
				narration:
					scene.order === 1
						? `${subject} commence dans un état banal ou daté. Le hook doit rendre l'upgrade final désirable immédiatement.`
						: scene.intent === "payoff"
							? `Le reveal final de ${subject} doit être propre, premium et instantanément satisfaisant.`
							: `${subject} monte ici en gamme avec une amélioration visuelle nette et de plus en plus premium.`,
				imagePrompt: `Premium makeover frame showing ${subject} with a clean aspirational upgrade, readable styling changes, and strong final-reveal energy, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Reveal move establishing the plain starting state before the upgrade"
						: "Polished reveal move showing the next premium makeover beat",
			};
		case "what_if":
			return {
				narration:
					scene.order === 1
						? `Et si ${subject} changeait totalement de logique ? La première scène doit rendre l'hypothèse évidente immédiatement.`
						: scene.intent === "payoff"
							? `Au final, ${subject} tient par un contraste fort entre notre monde et cette nouvelle logique impossible.`
							: `${subject} développe ici une nouvelle conséquence visible de cette réalité modifiée.`,
				imagePrompt: `Alternate-reality frame showing ${subject} with one immediate impossible divergence, strong visual contrast, and a clear viral hook, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Fast reveal move making the alternate reality obvious instantly"
						: "Sharp reveal move escalating the visible consequence of the altered world",
			};
		case "mashup":
			return {
				narration:
					scene.order === 1
						? `${subject} doit frapper tout de suite. La collision entre deux univers doit être lisible dès la première seconde.`
						: scene.intent === "payoff"
							? `Au final, ${subject} fonctionne si le crossover reste absurde mais limpide et visuellement mémorable.`
							: `${subject} pousse ici plus loin le choc entre deux mondes, avec un nouveau détail impossible mais très clair.`,
				imagePrompt: `Impossible crossover frame showing ${subject} through one strong collision of worlds, eras, or symbols, instantly readable on mobile, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Fast reveal move exposing the impossible crossover immediately"
						: "Sharp camera move escalating the world collision with one clear absurd beat",
			};
		case "absurd":
			return {
				narration:
					scene.order === 1
						? `${subject} doit être absurde immédiatement, mais compréhensible sans explication longue.`
						: scene.intent === "payoff"
							? `Le payoff final de ${subject} repose sur une escalade courte et un dernier twist visuel très lisible.`
							: `${subject} ajoute ici une nouvelle absurdité concrète, visuelle et facile à comprendre.`,
				imagePrompt: `Visually absurd frame showing ${subject} with one ridiculous but immediately understandable premise, strong contrast, and clear mobile readability, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Punchy reveal move making the absurd premise obvious instantly"
						: "Quick comedic move escalating the absurdity with one readable action",
			};
		case "body":
			return {
				narration:
					scene.order === 1
						? `${subject} commence dans le corps. Le hook doit montrer un symptôme ou une faiblesse physique immédiatement visible.`
						: scene.intent === "payoff"
							? `Au final, ${subject} se comprend par une accumulation de signaux physiques concrets, pas par une formule vague.`
							: `${subject} avance ici par un nouveau symptôme corporel, une perte d'énergie, une douleur ou un signal visible.`,
				imagePrompt: `Embodied frame showing ${subject} through one visible physical symptom, bodily stress signal, or survival effect, grounded and emotionally direct, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Immersive push in on the first visible bodily symptom"
						: "Direct visceral move revealing the next physical symptom or bodily consequence",
			};
		case "mental":
			return {
				narration:
					scene.order === 1
						? `${subject} doit se sentir immédiatement. La première scène doit installer une perception altérée ou une tension mentale claire.`
						: scene.intent === "payoff"
							? `Au final, ${subject} fonctionne si l'état intérieur devient visiblement cohérent et de plus en plus fort.`
							: `${subject} approfondit ici un nouvel effet mental, une dérive de perception ou un isolement plus intense.`,
				imagePrompt: `Subjective inner-state frame showing ${subject} through altered perception, isolation, or emotional tension made visually coherent, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Subjective reveal move dropping the viewer into the altered mental state"
						: "Immersive drift revealing the next perception shift or emotional escalation",
			};
		case "pov":
			return {
				narration:
					scene.order === 1
						? `${subject} doit donner l'impression d'être vécu directement. Le hook doit être immédiat, sensoriel et présent.`
						: scene.intent === "payoff"
							? `Au final, ${subject} marche si chaque scène ressemble à une expérience vécue plutôt qu'à une explication distante.`
							: `${subject} progresse ici par une nouvelle sensation directe, un détail vécu ou une étape immersive.`,
				imagePrompt: `First-person-feeling frame showing ${subject} through direct sensory cues, immediate presence, and strong experiential readability, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Immediate immersive reveal move placing the viewer inside the POV"
						: "Direct experiential move revealing the next sensory beat from inside the POV",
			};
		case "dreamcore":
			return {
				narration:
					scene.order === 1
						? `${subject} commence comme un souvenir flou. La première scène doit installer tout de suite une douceur étrange et nostalgique.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit laisser une impression suspendue, mélancolique, presque irréelle.`
							: `${subject} glisse ici vers une nouvelle image nostalgique, vide, douce et légèrement irréelle.`,
				imagePrompt: `Dreamcore frame showing ${subject} through soft nostalgic emptiness, washed light, unreal stillness, and one emotionally loaded visual beat, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Slow dreamy reveal move introducing the nostalgic unreal space"
						: "Soft drifting move deepening the dreamlike nostalgic atmosphere",
			};
		case "liminal":
			return {
				narration:
					scene.order === 1
						? `${subject} doit sembler familier et pourtant faux. Le hook doit poser un lieu vide, silencieux, immédiatement inconfortable.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit laisser une impression de vide suspendu et de familiarité troublante.`
							: `${subject} pousse ici plus loin le silence, l'architecture de transition et l'étrangeté du lieu vide.`,
				imagePrompt: `Liminal frame showing ${subject} through empty transitional architecture, flat light, silence, and eerie familiar discomfort, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Slow uneasy reveal move establishing the empty liminal space"
						: "Quiet glide move deepening the spatial unease of the empty place",
			};
		case "weirdcore":
			return {
				narration:
					scene.order === 1
						? `${subject} doit être bizarre immédiatement, mais pas illisible. Le hook doit montrer un monde cassé en une image claire.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit ressembler à une logique brisée devenue totalement normale à l'écran.`
							: `${subject} ajoute ici un nouveau détail faux, absurde ou symbolique dans un monde encore plus étrange.`,
				imagePrompt: `Weirdcore frame showing ${subject} through broken logic, odd signage, childlike unease, and one coherent surreal contradiction, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Abrupt uncanny reveal move making the broken world obvious instantly"
						: "Unstable drift revealing the next coherent weirdcore contradiction",
			};
		case "analog_horror":
			return {
				narration:
					scene.order === 1
						? `${subject} doit sembler être une preuve. La première scène doit ressembler à un document sale, crédible et inquiétant.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit laisser une menace implicite, comme une archive qu'on n'aurait jamais dû revoir.`
							: `${subject} dévoile ici un nouveau signe anormal, une preuve ou une présence presque visible.`,
				imagePrompt: `Analog-horror frame showing ${subject} through degraded evidence, surveillance realism, implied threat, and archival unease, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Surveillance-style reveal move introducing the disturbing evidence"
						: "Archival drift revealing the next almost-visible threat or clue",
			};
		case "archive_vhs":
			return {
				narration:
					scene.order === 1
						? `${subject} doit ressembler à une archive retrouvée. Le hook doit faire croire à un vrai document récupéré.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit tenir comme un document troublant, usé, mais crédible jusqu'au bout.`
							: `${subject} continue ici comme un nouvel extrait d'archive, avec un détail de plus en plus étrange ou révélateur.`,
				imagePrompt: `Recovered-VHS frame showing ${subject} through documentary wear, found-footage credibility, dated media texture, and one clear reveal, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Recovered-tape reveal move introducing the archived footage"
						: "Documentary tape move revealing the next clue or archived moment",
			};
		case "ps2":
			return {
				narration:
					scene.order === 1
						? `${subject} doit ressembler à un niveau oublié. La première scène doit ouvrir un espace vide, brumeux et immédiatement nostalgique.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit donner l'impression d'un vieux monde jouable abandonné depuis des années.`
							: `${subject} avance ici vers une nouvelle zone vide, bizarre et légèrement inquiétante, comme un jeu oublié.`,
				imagePrompt: `PS2-nostalgia frame showing ${subject} through foggy retro geometry, low-poly emptiness, and eerie game-space exploration, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Old-game reveal move opening the foggy forgotten level"
						: "Retro drift move revealing the next empty unsettling game-space beat",
			};
		case "disposable_film":
			return {
				narration:
					scene.order === 1
						? `${subject} doit sembler saisi sur le vif. Le hook doit ressembler à un vrai souvenir capturé trop vite.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit laisser une sensation de mémoire brute, imparfaite, mais très vivante.`
							: `${subject} continue ici comme un nouveau souvenir flash, spontané, nocturne et très vécu.`,
				imagePrompt: `Disposable-film frame showing ${subject} through candid flash realism, grain, imperfect memory texture, and lived-in spontaneity, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Quick candid reveal move like a flash-captured memory"
						: "Loose handheld memory move revealing the next lived-in moment",
			};
		case "editorial":
			return {
				narration:
					scene.order === 1
						? `${subject} doit paraître intentionnel dès la première image. Le hook doit donner une silhouette, une lumière et une attitude premium.`
						: scene.intent === "payoff"
							? `Au final, ${subject} doit ressembler à une image de campagne très travaillée, nette et mémorable.`
							: `${subject} monte ici en tension visuelle, avec plus de style, de texture et de contrôle dans le cadre.`,
				imagePrompt: `Editorial frame showing ${subject} through sculpted light, premium control, strong silhouette, and magazine-grade image-making, ${style}`,
				videoPrompt:
					scene.order === 1
						? "Controlled reveal move introducing the premium editorial subject"
						: "Polished camera move deepening the styling and visual control",
			};
		default:
			return buildGenericFakeScene(prompt, scene, style);
	}
}

export function buildFallbackSceneContent(
	prompt: string,
	scene: PlannedScene,
	style: string,
	visualStyle: CanonicalVisualStyle,
): FakeSceneContent {
	return buildStyleFallbackScene(prompt, scene, style, visualStyle);
}

export function buildFakeDecomposition(params: {
	prompt: string;
	style: string;
	plannedScenes: PlannedScene[];
	visualStyle: CanonicalVisualStyle;
}): DecomposedScene[] {
	const { prompt, style, plannedScenes, visualStyle } = params;

	return plannedScenes.map((scene) => {
		const content = buildFallbackSceneContent(
			prompt,
			scene,
			style,
			visualStyle,
		);

		return {
			id: randomUUID(),
			order: scene.order,
			narration: content.narration,
			imagePrompt: content.imagePrompt,
			videoPrompt: content.videoPrompt,
			duration: scene.duration,
		};
	});
}

export function isFakeMode(fakeData: string | undefined): boolean {
	return fakeData === "true";
}
