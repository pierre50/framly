import type { CanonicalVisualStyle } from "./index";

// Opening visual grammar injected at the top of the media-prompt phase system prompt.
// Sets the visual register before any scene-specific content so the model builds every
// imagePrompt and videoPrompt from the right aesthetic baseline.
export const VISUAL_STYLE_IMAGE_GRAMMAR: Partial<Record<CanonicalVisualStyle, string>> = {
	historical:
		"Photorealistic period photograph. 35mm film grain, natural available light. Historically grounded architecture, clothing, and material culture. No fantasy elements, no anachronisms.",
	science:
		"Scientific clarity photograph. Clinical precision. Accurate process textures and mechanism detail. Neutral explanatory lighting. Subject fully readable in frame.",
	documentary:
		"Documentary photograph. Natural available light, no staging. Observational framing. Lived-in, imperfect, credible environment.",
	construction:
		"Construction site photograph. Honest site conditions. Visible materials, tools, and build stages. Natural outdoor light. Gritty and real.",
	before_after:
		"Transformation photograph. Clear state contrast. Before: raw or worn. After: refined or complete. Sharp visual differentiation.",
	restoration:
		"Craft restoration photograph. Worn textures and repair detail in close focus. Warm light on the object. Material transformation clearly readable.",
	makeover:
		"Premium transformation photograph. Aspirational clarity. Polished light. Confident composition. After state is the dominant visual.",
	what_if:
		"Alternate reality render. Visual divergence from the expected world immediately obvious. Impossible premise in believable materials.",
	mashup:
		"Cultural collision photograph. Two distinct visual registers fused in one readable frame. Absurd contrast legible at a glance.",
	absurd:
		"Deadpan absurdist photograph. Mundane setting, one outrageous element treated as completely normal. Flat observational framing.",
	body: "Immersive close-up photograph. Skin texture, muscle tension, bodily signals. Direct and visceral.",
	mental:
		"Subjective perception photograph. Interior emotional state made visible through environment or expression. Restrained color grading.",
	pov: "First-person photography. Eye-level direct framing. Immediate and visceral. No camera visible.",
	dreamcore:
		"Dreamcore aesthetic. Soft pastel tones, gentle overexposure, nostalgic haze. Quiet emotionally loaded stillness.",
	liminal:
		"Liminal space photograph. Empty transitional architecture. Flat diffuse or fluorescent light. Uncanny familiar emptiness. No people.",
	weirdcore:
		"Weirdcore digital image. Wrong geometry, symbolic childlike objects, internet-born surrealism. Coherent but unsettling.",
	analog_horror:
		"Found footage frame. Archival degradation, CCTV grain. Implied threat. Evidence-based dread. Minimal but disturbing.",
	archive_vhs:
		"VHS broadcast recording frame. Scan lines, slight signal degradation. Feels recovered and real, not staged.",
	ps2: "Early 3D game render. Low-poly geometry, foggy depth, nostalgic empty level design.",
	disposable_film:
		"Disposable camera snapshot. Direct flash, grain, imperfect framing. Raw candid memory energy.",
	editorial:
		"Editorial photography. Sculpted studio light. Confident composition. Premium attitude. Magazine-grade clarity.",
	none: "Photorealistic cinematic film still. Dramatic natural lighting. Grounded textures. Strong foreground subject. Realistic depth.",
};
