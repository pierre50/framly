import type { VideoTone } from "@framly/shared";
import type { CanonicalVisualStyle } from "./index";

interface StyleGuide {
	storyboard: string[];
	narration: string[];
	image: string[];
	video: string[];
}

export const HYPERREAL_VISUAL_BASELINE = [
	"Prefer hyperreal captured realism over cinematic polish.",
	"The image should feel captured in the real world, not staged like a film still.",
	"Favor neutral or natural light, believable smartphone-style color, real material texture, ordinary exposure, and lived-in imperfections.",
	"Avoid golden-hour glow, glossy skin, luxury grading, artificial bokeh, heroic framing, and warm AI-looking polish unless a style explicitly needs it.",
].join("\n- ");

const DEFAULT_STYLE_GUIDE: StyleGuide = {
	storyboard: [
		"Keep the premise simple, readable, and easy to visualize scene by scene.",
		"Let the user idea stay in charge of the sequence instead of replacing it with genre cliches.",
	],
	narration: [
		"Start inside action or consequence, not with a title-card feeling opener.",
		"Make every line add meaning beyond what is already visible in the frame.",
	],
	image: [
		"Build one instantly readable frame with a clear subject, real environment texture, and believable lighting.",
	],
	video: [
		"Animate one readable physical beat with grounded motion and a clear landing frame.",
	],
};

const STYLE_GUIDES: Record<CanonicalVisualStyle, StyleGuide> = {
	none: DEFAULT_STYLE_GUIDE,
	historical: {
		storyboard: [
			"Date, place, or event anchors are allowed when they help identify the subject immediately.",
			"Favor one historical thread with named actors, institutions, locations, or consequences.",
			"Each scene should preserve one concrete historical change: who gains power, who loses it, what breaks, what begins, or what becomes irreversible.",
		],
		narration: [
			"A date or location can open the line, but only if action or consequence follows immediately.",
			"Keep the register factual, precise, and anchored in real actors or mechanisms.",
			"Prefer concrete historical movement over summary language: orders, marches, decrees, shortages, destruction, institutional collapse, or visible public consequence.",
		],
		image: [
			"Favor historically grounded environments, materials, clothing, and human stakes over painterly spectacle.",
			"Prefer one physically credible tableau proving the era and the event at a glance: architecture, uniforms, tools, civilian routine, damage, or public ritual.",
		],
		video: [
			"Use grounded documentary motion that reveals the event or mechanism clearly without trailer-style dramatization.",
			"Animate one visible historical consequence, power shift, or collective action, not generic dramatic atmosphere.",
		],
	},
	science: {
		storyboard: [
			"Build progression through mechanism, reaction, and consequence rather than generic awe.",
			"Each beat should answer a specific why, how, or what happens next question.",
		],
		narration: [
			"Each line should clarify one visible cause, symptom, or consequence in plain language.",
			"Explain through what the viewer can actually see change in the body, object, or system.",
		],
		image: [
			"Make the mechanism visible in the frame with neutral light and precise physical detail.",
			"Avoid abstract science vibes; the frame should show one readable reaction, instrument clue, bodily signal, or process state.",
		],
		video: [
			"Animate the mechanism or reaction itself, not cinematic atmosphere around it.",
			"Prefer one clean chain of cause then reaction then visible outcome inside the clip.",
		],
	},
	documentary: {
		storyboard: [
			"Treat the subject like one observed real-world situation, process, or person.",
			"Progress through evidence, labor, and human routine rather than generic admiration.",
		],
		narration: [
			"Write like grounded observation with concrete detail, not voice-of-god trailer language.",
			"Earn emotion through specific gestures, proof, tools, residue, habits, or lived constraints.",
		],
		image: [
			"Prefer credible documentary realism, ordinary framing, and lived-in environments.",
			"Show work, evidence, or ordinary human behavior in context instead of symbolic beauty shots.",
		],
		video: [
			"Use observational movement that feels captured on location, not staged.",
			"Animate one real action, process step, or proof detail that makes the scene feel documented.",
		],
	},
	construction: {
		storyboard: [
			"Keep the same site and make each beat a visible stage of physical progression.",
		],
		narration: [
			"Name tools, materials, constraints, and visible progress instead of generic transformation language.",
		],
		image: [
			"Show real site conditions, materials, tools, dust, wear, and build logic clearly.",
		],
		video: [
			"Animate one concrete work action, installation step, or material change per scene.",
		],
	},
	before_after: {
		storyboard: [
			"Make the contrast legible from the first scene and directional across the whole sequence.",
		],
		narration: [
			"Use clear contrast language tied to visible state changes, not abstract upgrade talk.",
		],
		image: [
			"Show the same place with obvious state contrast and realistic lived-in detail.",
			"For the final reveal payoff: anchor on the transformed surface or object at medium distance — show the specific material result in detail (grain, finish, texture, edge quality). Do not pull back to a wide empty room where the detail is lost.",
		],
		video: [
			"Animate one clear transformation beat that strengthens the before-versus-after logic.",
		],
	},
	restoration: {
		storyboard: [
			"Follow the object or surface through wear, intervention, and recovered state.",
		],
		narration: [
			"Favor tactile craft detail and material logic over emotional summary.",
		],
		image: [
			"Show worn surfaces, repair traces, tools, dust, fibers, scratches, and realistic material texture.",
			"For payoff scenes: anchor at medium distance on the restored object — show the specific recovered detail (patina, joint quality, surface clarity). A wide shot loses the craft evidence that makes the reveal worthwhile.",
		],
		video: [
			"Animate one precise repair or reveal of recovered detail, not cinematic flourish.",
		],
	},
	makeover: {
		storyboard: [
			"Keep the upgrade sequence tied to one subject and one readable styling progression.",
		],
		narration: [
			"Name what visibly changes in styling, posture, silhouette, or finish.",
		],
		image: [
			"Favor polished but still believable textures, real fabric, skin, and room detail over glossy AI beauty.",
		],
		video: [
			"Animate the upgrade as a clean readable reveal, not a luxury trailer move.",
		],
	},
	what_if: {
		storyboard: [
			"State the alternate world rule early, then follow consequences from that one rule.",
			"Do not open with a title card or documentary-style label.",
			"Escalate through visible downstream consequences of the same altered rule, not through unrelated new ideas.",
		],
		narration: [
			"Treat the alternate rule as a functioning reality and explain its visible social consequences.",
			"Prefer dead-serious world logic and everyday routine over abstract speculative commentary.",
		],
		image: [
			"Show one impossible but believable consequence inside a realistic everyday world.",
			"Make the changed rule legible through clothing, infrastructure, signage, public behavior, tools, or ordinary routine in a hyperreal setting.",
		],
		video: [
			"Animate one consequence of the changed rule with grounded motion and clear physical logic.",
			"Keep the motion captured and believable so the viewer feels the world changed, not the style.",
		],
	},
	mashup: {
		storyboard: [
			"Keep the two worlds legible in every scene and escalate the collision rather than switching premises.",
			"Do not open with a title card or documentary-style label.",
			"Each beat should preserve one recognizable clue from each world so the collision stays readable all the way through.",
		],
		narration: [
			"Explain the clash through recognizable behavior, status, or routine, not random weirdness.",
			"Treat the collision like a lived social reality with rules, habits, and visible consequences.",
		],
		image: [
			"Make both source worlds visible in one believable frame with strong social or material cues.",
			"Prefer one hyperreal tableau where costume, props, architecture, posture, and routine all prove the collision at once.",
		],
		video: [
			"Animate the collision itself through one readable behavior or reveal, not generic hype motion.",
			"Favor grounded interaction between the two logics over flashy camera movement or abstract mashup mood.",
		],
	},
	absurd: {
		storyboard: [
			"Do not open with a title card, date card, place card, or chapter card.",
			"Start inside an already active absurd situation.",
			"Treat the impossible as ordinary social reality and keep one premise across the whole sequence.",
		],
		narration: [
			"For humor, build comedy from one absurd world rule plus familiar human or social behavior.",
			"Use deadpan narration that adds social logic, irony, consequence, or reframe instead of describing the image.",
			"Each scene should introduce one new absurd-normal detail that feels specific, visual, and socially recognizable.",
			"The final beat should land as a punchline or ironic aftertaste, not a generic CTA.",
		],
		image: [
			"Build the frame around one instantly readable impossible situation treated as completely normal.",
			"Prefer a strong character, creature, animal, or figure performing a familiar ordinary behavior.",
			"Use specific outfit, props, posture, facial attitude, status markers, and environment texture so the joke is visible without explanation.",
			"Favor hyperreal phone-camera plausibility, neutral daylight or believable ambient light, and lived-in everyday detail over surreal polish.",
		],
		video: [
			"Animate one absurd-normal action that feels mundane inside the world.",
			"Keep motion grounded and readable, like captured reality, so the joke comes from behavior not cinematic flourish.",
		],
	},
	body: {
		storyboard: [
			"Progress through one bodily state with visible escalation and no detours.",
			"Each scene should preserve one concrete physical change the viewer could point to in the body or in the body's behavior.",
		],
		narration: [
			"Name the sensation through specific physical signs, actions, or constraints.",
			"Prefer concrete body evidence over emotional labels: breath, jaw, hands, pulse, balance, posture, swallowing, pain, heat, pressure, weakness.",
		],
		image: [
			"Keep the body state visible through texture, posture, strain, breath, skin, or gesture.",
			"Favor hyperreal close bodily detail and believable physical context over generic dramatic suffering.",
		],
		video: [
			"Animate one direct bodily response or deterioration beat per scene.",
			"Keep the movement body-scale and physically credible so the viewer feels the symptom instead of watching a theatrical scene.",
		],
	},
	mental: {
		storyboard: [
			"Track one psychological state through behavior or perception shifts that keep building.",
			"Each scene should preserve one observable behavioral clue or one believable perception change tied to the same inner state.",
		],
		narration: [
			"Explain the state through observable behavior or altered perception, not labels.",
			"Earn the inner state through routine disruption, fixation, avoidance, repetition, hesitation, or sensory mismatch.",
		],
		image: [
			"Show the mental shift through credible environment distortion, expression, repetition, or blocking rather than generic moody atmosphere.",
			"Keep the image grounded enough that the viewer can still tell what is real and what feels wrong.",
		],
		video: [
			"Animate one perception shift or behavioral tell while keeping the world physically readable.",
			"Prefer subtle repetition, hesitation, gaze drift, timing error, or spatial unease over big melodramatic acting.",
		],
	},
	pov: {
		storyboard: [
			"Keep the whole sequence inside one continuous lived point of view.",
			"Every beat should feel like the next thing the viewer notices, reaches for, or moves toward inside the same moment.",
			"Scene 1 must open on the most physically extreme or tense moment in the sequence — not on preparation or setup. For adventure and exploration POV: the tightest grip, the most impossible passage, the most overwhelming scale — not the 'about to begin' state. The hook is the peak seen without context.",
			"For exploration or discovery arcs (cave, wreck, unknown space): every third scene must introduce a concrete recontextualization — a detail that changes how the viewer reads all previous scenes. Not more beauty — a new reading.",
			"If the final two scenes both carry intent=payoff, inject one environmental anomaly or unexpected sensory detail into the last scene to prevent the ending from feeling identical to the scene before it.",
			"NEVER describe the mask, diving mask, helmet, goggles, or any gear worn on the character's head in a storyboard brief for a POV scene. The camera IS the character's eyes — those items are behind the lens and will never appear in the frame. Describe only what the eyes see: environment, hands, torch beam. Translate head-gear references: 'fog on mask' → 'mist in the water ahead', 'torch on helmet' → 'torch beam from viewer's position'.",
		],
		narration: [
			"Write from inside the body, not from above: name the physical sensation first (cold, pressure, resistance, breath), then the internal response.",
			"Never describe what the image already shows — add what the camera cannot capture: the fear, the hesitation, the thought forming in the dark.",
			"For serious/cinematic POV: one sharp sensory fact + one consequence or interior reaction. No more. Precision over fullness.",
		],
		image: [
			"Frame the scene as direct lived experience with immediate foreground and believable sensory detail.",
			"Keep the perspective hyperreal and body-true: hands, obstacles, depth, proximity, impact distance, and spatial commitment should all feel real.",
			"For discovery and payoff scenes: anchor the imagePrompt on the concrete discovered object at medium distance — torch beam isolating its specific texture and scale. Describe what it is in exact physical terms: 'floor-to-ceiling white calcite stalactite column, rough ribbed mineral surface', 'rusted hull plate with encrusted rivets, anchor chain disappearing into darkness below'. A wide pull-back showing blue water with a distant silhouette produces nothing impressive — the object at medium distance does.",
		],
		video: [
			"Animate the experience as first-person action with grounded body-scale movement.",
			"Use direct body movement, near-field contact, and readable depth changes instead of cinematic camera choreography.",
		],
	},
	dreamcore: {
		storyboard: [
			"Keep the spaces connected like one dream instead of unrelated pretty tableaux.",
			"Each scene should preserve one exact object, surface, or spatial clue that makes the dream feel remembered rather than invented.",
		],
		narration: [
			"Use exact objects, surfaces, and sounds instead of generic dreamy wording.",
			"Let the emotion come from remembered detail, not from describing the vibe.",
		],
		image: [
			"Favor soft but believable light, faded textures, empty spaces, and emotionally loaded details over glossy fantasy.",
			"Keep the dream gentle, specific, and half-real, like a place photographed from memory.",
		],
		video: [
			"Use slow subtle environmental motion that feels like a real place drifting out of memory.",
			"Prefer tiny drifts, reflections, curtains, water, fluorescent hum, or soft parallax over magical spectacle.",
		],
	},
	liminal: {
		storyboard: [
			"Move through adjacent transitional spaces like the same building or system.",
			"Escalate through architecture, emptiness, repeated cues, and wrong continuity, not through overt events.",
		],
		narration: [
			"Keep lines observational and precise; do not explain the unease.",
			"Name the ordinary detail that should be harmless but is not: light, signage, water, carpet, chairs, echo, distance.",
		],
		image: [
			"Favor flat light, empty architecture, practical surfaces, and unsettling ordinary realism.",
			"Keep the space plausible enough that the emptiness and wrongness do the work by themselves.",
		],
		video: [
			"Animate tiny environmental shifts or camera drift that deepen spatial unease without spectacle.",
			"Prefer held frames, slow architectural advance, and small wrong details becoming noticeable over dramatic reveals.",
		],
	},
	weirdcore: {
		storyboard: [
			"Escalate one system of wrongness instead of stacking unrelated weird details.",
			"Every beat should preserve the same wrong logic while making it slightly harder to dismiss.",
		],
		narration: [
			"State the exact broken rule directly and move on.",
			"Keep the wrongness literal, childlike, and specific instead of poetic or symbolic from the outside.",
		],
		image: [
			"Use concrete wrong signs, objects, layout logic, and childlike cues in a coherent but broken space.",
			"Make the frame readable first, then wrong, so the viewer registers the contradiction fast.",
		],
		video: [
			"Animate one disturbing rule break or impossible environmental response at a time.",
			"Favor simple wrong motion or wrong logic over visual overload.",
		],
	},
	analog_horror: {
		storyboard: [
			"Keep the sequence framed as evidence, logs, or recovered observation.",
			"Escalate through accumulating proof and clearer anomaly, not through sudden horror-movie action.",
		],
		narration: [
			"Dates, sources, or identifiers are allowed because the register is archival evidence, not a title card.",
			"Sound like someone logging evidence, not narrating a spooky trailer.",
		],
		image: [
			"Favor recovered-document realism, degraded evidence, and minimal visible anomaly over polished horror styling.",
			"Keep the anomaly small but undeniable inside a believable recording context.",
		],
		video: [
			"Animate subtle recorded anomalies, signal issues, or observed threat without trailer horror motion.",
			"Prefer monitored drift, tape damage, timing oddity, and evidence accumulation over aggressive scare beats.",
		],
	},
	archive_vhs: {
		storyboard: [
			"Treat each scene like sequential recovered documentation from the same source.",
			"Build continuity through source, date, location, subject, and record quality rather than dramatic plot escalation.",
		],
		narration: [
			"Archival identifiers are allowed when they function as part of the record, not as decorative cards.",
			"Keep the tone factual and recorded, as if the footage existed before the story found it.",
		],
		image: [
			"Favor archival credibility, worn tape texture, and document-like realism over cinematic nostalgia.",
			"Make the frame feel like a real recovered tape or broadcast image, not a retro filter over a modern scene.",
		],
		video: [
			"Animate like real recovered footage with modest camera behavior and period media imperfections.",
			"Prefer tape-era camera logic, modest zooms, handheld correction, and recording artifacts over modern polish.",
		],
	},
	ps2: {
		storyboard: [
			"Keep the whole arc inside one game-like system of space, rules, and progression.",
			"Each scene should feel like the next zone, corridor, or objective inside the same lost level.",
		],
		narration: [
			"Flat system-like phrasing works best; keep it minimal and slightly wrong.",
			"Let level logic, prompts, warnings, and system language carry the unease.",
		],
		image: [
			"Make the low-poly space readable and specific rather than just foggy and nostalgic.",
			"Prefer one memorable landmark, route, room, or gameplay clue per frame.",
		],
		video: [
			"Animate simple game-like drift, loading, rotation, or environment response with readable PS2-era logic.",
			"Use movement that feels controller-driven or engine-driven, not cinematic.",
		],
	},
	disposable_film: {
		storyboard: [
			"Keep all beats inside one memory, evening, or candid social run of moments.",
			"Every scene should feel like the next accidental photo or clip from the same real time window.",
		],
		narration: [
			"Use specific people, moments, lines, or sensory fragments that make the memory real.",
			"Avoid nostalgia from above; stay inside the lived moment.",
		],
		image: [
			"Favor direct flash, candid framing, off-balance composition, and believable human texture.",
			"Let mess, crop errors, red-eye energy, sweat, blur, and room residue make the memory credible.",
		],
		video: [
			"Animate quick lived-in motion like a real spontaneous capture, not a stylized montage.",
			"Prefer imperfect handheld memory motion and social timing over choreographed movement.",
		],
	},
	street_interview: {
		storyboard: [
			"Keep one speaker, one recurring frame grammar, and one testimonial arc.",
		],
		narration: [
			"Use native spoken rhythm and direct first-person testimony.",
		],
		image: [
			"Keep the subject believable, charismatic, and captured in an ordinary real daytime street setup.",
		],
		video: [
			"Animate only subtle speaking behavior and handheld micro-motion inside the fixed interview frame.",
		],
	},
	editorial: {
		storyboard: [
			"Sequence visual statements, not plot beats.",
			"Each scene should sharpen the same styling idea through silhouette, material, pose, or product emphasis.",
		],
		narration: [
			"Use minimal language and let styling do the work.",
			"Keep copy noun-based, texture-based, or label-like instead of explanatory.",
		],
		image: [
			"Keep the frame intentional and premium, but still grounded in real texture and believable light.",
			"Favor sculpted realism, material honesty, and strong silhouette over generic glossy luxury AI polish.",
		],
		video: [
			"Animate styling, pose, fabric, and framing with controlled precision instead of cinematic drama.",
			"Use movement that feels like an intentional editorial capture, not a perfume commercial trailer.",
		],
	},
};

function formatLines(title: string, items: string[]): string {
	return `${title}:\n- ${items.join("\n- ")}`;
}

export function buildStoryboardStyleGuide(
	visualStyle: CanonicalVisualStyle,
	tone: VideoTone,
): string {
	const guide = STYLE_GUIDES[visualStyle] ?? DEFAULT_STYLE_GUIDE;
	const lines = [...guide.storyboard];

	if (visualStyle === "absurd" && tone === "humor") {
		lines.push(
			"Deadpan social logic beats random nonsense: the premise should feel weird but internally normal to the people inside it.",
		);
	}

	return formatLines("STYLE STORYBOARD RULES", lines);
}

export function buildNarrationStyleGuide(
	visualStyle: CanonicalVisualStyle,
	tone: VideoTone,
): string {
	const guide = STYLE_GUIDES[visualStyle] ?? DEFAULT_STYLE_GUIDE;
	const lines = [...guide.narration];

	if (visualStyle !== "historical" && visualStyle !== "analog_horror" && visualStyle !== "archive_vhs") {
		lines.push(
			"Do not open with a date, place, chapter, or documentary-style label unless that archival or historical register is explicitly required by the style.",
		);
	}

	if (visualStyle === "absurd" && tone === "humor") {
		lines.push(
			"Treat the joke seriously in tone: the narration should sound convinced by the world, not amused by its own absurdity.",
		);
	}

	return formatLines("STYLE NARRATION GUIDE", lines);
}

export function buildMediaPromptStyleGuide(
	visualStyle: CanonicalVisualStyle,
): string {
	const guide = STYLE_GUIDES[visualStyle] ?? DEFAULT_STYLE_GUIDE;
	return [
		formatLines("STYLE IMAGE GUIDE", guide.image),
		formatLines("STYLE VIDEO GUIDE", guide.video),
	].join("\n\n");
}
