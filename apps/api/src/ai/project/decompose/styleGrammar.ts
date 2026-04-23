import type { CanonicalVisualStyle } from "./index";

// Opening visual grammar injected at the top of the media-prompt phase system prompt.
// Sets the visual register before any scene-specific content so the model builds every
// imagePrompt and videoPrompt from the right aesthetic baseline.
export const VISUAL_STYLE_IMAGE_GRAMMAR: Partial<Record<CanonicalVisualStyle, string>> = {
	historical:
		"Hyperreal period capture. Natural available light, grounded color, believable material wear. Historically grounded architecture, clothing, and material culture. No fantasy elements, no anachronisms.",
	science:
		"Scientific clarity capture. Clinical precision, accurate process textures, and mechanism detail. Neutral explanatory lighting. Subject fully readable in frame.",
	documentary:
		"Documentary capture. Natural available light, no staging. Observational framing. Lived-in, imperfect, credible environment.",
	construction:
		"Construction site capture. Honest site conditions. Visible materials, tools, and build stages. Natural outdoor light. Gritty and real.",
	before_after:
		"Transformation capture. Clear state contrast. Before: raw or worn. After: refined or complete. Sharp visual differentiation.",
	restoration:
		"Craft restoration capture. Worn textures and repair detail in close focus. Neutral workshop light. Material transformation clearly readable.",
	makeover:
		"Premium transformation capture. Aspirational clarity with believable texture. Clean natural light. After state is the dominant visual.",
	what_if:
		"Alternate reality capture. Visual divergence from the expected world immediately obvious. Impossible premise in believable materials and ordinary light.",
	mashup:
		"Cultural collision capture. Two distinct visual registers fused in one readable frame. Absurd contrast legible at a glance with real-world texture.",
	absurd:
		"Deadpan hyperreal absurd capture. Mundane setting, believable everyday light, one outrageous element treated as completely normal. Flat observational framing, strong social detail, phone-camera plausibility.",
	body: "Immersive close-up photograph. Skin texture, muscle tension, bodily signals. Direct and visceral.",
	mental:
		"Subjective perception capture. Interior emotional state made visible through environment or expression. Restrained realistic color.",
	pov: "First-person photography. Eye-level direct framing. Immediate and visceral. No camera visible.",
	dreamcore:
		"Dreamcore capture. Soft pastel tones, gentle overexposure, nostalgic haze. Quiet emotionally loaded stillness.",
	liminal:
		"Liminal space capture. Empty transitional architecture. Flat diffuse or fluorescent light. Uncanny familiar emptiness. No people.",
	weirdcore:
		"Weirdcore digital capture. Wrong geometry, symbolic childlike objects, internet-born surrealism. Coherent but unsettling.",
	analog_horror:
		"Found footage frame. Archival degradation, CCTV grain. Implied threat. Evidence-based dread. Minimal but disturbing.",
	archive_vhs:
		"VHS broadcast recording frame. Scan lines, slight signal degradation. Feels recovered and real, not staged.",
	ps2: "Early 3D game render. Low-poly geometry, foggy depth, nostalgic empty level design.",
	disposable_film:
		"Disposable camera snapshot. Direct flash, grain, imperfect framing. Raw candid memory energy.",
	street_interview:
		"Raw vertical smartphone street-interview frame recorded in calm daytime, even when the story being told happened at night. Chest-up medium close-up by default, slight three-quarter angle, interviewee looking at the interviewer just beside the camera. The interviewer holds the microphone from the lower edge or side of frame; the interviewee never holds it. Ordinary sidewalk, campus, or public street background. Natural imperfect daylight, realistic skin texture, charismatic natural person, no beauty filter, no cinematic color grading, no AI-polished portrait, no nighttime reenactment.",
	editorial:
		"Editorial capture. Sculpted but believable light. Confident composition. Premium attitude. Magazine-grade clarity without fake gloss.",
	none: "Hyperreal everyday capture. Natural or neutral light, believable smartphone-style color, grounded textures, strong readable subject, real-world depth.",
};
