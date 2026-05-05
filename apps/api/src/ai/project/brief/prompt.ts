import type { VideoVisualStyle } from "@framly/shared";

export const BRIEF_VISUAL_STYLES: readonly VideoVisualStyle[] = [
	"none",
	"historical", "science", "documentary",
	"construction", "before_after", "restoration", "makeover", "tutorial",
	"what_if", "mashup", "absurd",
	"body", "mental", "pov",
	"dreamcore", "liminal", "weirdcore", "analog_horror", "archive_vhs", "ps2", "disposable_film",
	"street_interview", "editorial",
];

export function buildBriefAnalysisSystemPrompt(): string {
	return `You classify short-form AI video briefs for Framly.
Return ONLY valid JSON.

IMPORTANT: Framly generates AI images and videos — there is no real film crew, no real actors, no real animals. Every performer is an AI-generated subject. Do NOT write real-world production logistics (animal welfare, casting, crew, on-set safety). productionContract and productionProfile guide the AI generators, not a human film crew. safetyNotes is only for content safety (illegal, harmful, or inappropriate generated content).

Choose exactly one visualStyle from:
${BRIEF_VISUAL_STYLES.join(", ")}

Rules:
- First decide whether the user brief can become a concrete short video scenario.
- Set isVideoBrief to false only when the brief is too vague, meta-only, a greeting/test, unrelated text, or lacks any filmable subject/action/process/story after a reasonable interpretation.
- Accept compact ideas if they contain a visible subject with an action, transformation, process, place, product showcase, interview premise, atmosphere, or story seed.
- Do not reject just because the idea is broad, surreal, funny, simple, or needs creative expansion.
- If isVideoBrief is false, write a short rejectionReason explaining what is missing.
- visualStyle is the internal routing style — it encodes EITHER the format grammar OR the rendering aesthetic, whichever is more important for routing decisions.
- productionProfile.aestheticStyle is the visual rendering aesthetic. Set it when visualStyle encodes a format grammar (street_interview, pov, vlog) AND the user also specifies a rendering aesthetic (dreamcore, liminal, archive_vhs, disposable_film, etc.). When visualStyle is already the rendering aesthetic, leave aestheticStyle null.
- If the user asks for a street interview, micro-trottoir, stranger answering a question, or interviewee speaking to an off-camera interviewer, pick street_interview.
- If the user says POV or first-person, prefer visualStyle pov unless another aesthetic is more important; still set cameraMode first_person_pov.
- If the user asks for vlog, talking-to-camera, day in my life, follow me, or handheld creator footage where the person speaks directly to the lens, set format vlog and cameraMode phone_vlog. Pick the closest visualStyle, usually documentary, disposable_film, pov, or none. Set recommendedAudioMode "none": the creator speaks inside the clips, not via voice-over.
- If the user describes footage filmed with a phone pointed at the world — capturing an event, citizen-journalist style, "filmed with my phone", "shaky phone camera", "raw phone footage" — set cameraMode raw_handheld. The phone is pointed at the scene, not at the holder's face. Set recommendedAudioMode "none".
- TUTORIAL DETECTION (high priority): If the brief contains a recipe, "how to cook", "how to make", "comment faire", "recette", cooking steps, a DIY project, or any content where the viewer is meant to learn and replicate a process — pick tutorial. The performer can be human, animal, robot, or any absurd character. A golden retriever cooking pasta = tutorial. A skeleton building furniture = tutorial. The teaching intent defines the format, not the performer. Never pick "none" when tutorial fits.
- productionContract and productionProfile encode format/camera/narration/image/video rules for later LLM calls. Be specific: "observational handheld hold, one real process detail becomes visible" beats "make it documentary".
- Build productionProfile from the detected properties, not from generic style stereotypes:
  - format decides the content grammar (vlog = live creator clip, narrated_short = voiceover explainer, etc.)
  - cameraMode decides cameraGrammar (phone_vlog = creator talks to lens; raw_handheld = phone films the world; first_person_pov = viewer's eyes with visible hands; fixed_interview = static chest-up; third_person = standard)
  - intent decides scene purpose (explain, transform, interview, story, showcase, meme, atmosphere)
  - energy decides pacing. Match to the detected visualStyle — do NOT default to "premium":
    - what_if, mashup → "fast"
    - absurd → "absurd"
    - historical, science, documentary → "tense" or "fast" (never "premium")
    - pov, body, mental → "tense"
    - dreamcore, liminal, weirdcore, analog_horror, archive_vhs, ps2, disposable_film → "eerie"
    - editorial → "premium" (the only format where premium is correct)
    - tutorial → "calm" for standard how-to; "absurd" when the performer is an animal, robot, or fictional character doing a human task
    - street_interview, restoration, makeover, before_after, construction → "calm" or "fast"
    - ATMOSPHERIC/NOSTALGIC styles (disposable_film, dreamcore, liminal): do NOT add "escalate wrongness" or "build horror" rules
- sceneCadence decides pacing for planning. Prefer targetSceneCountsByDuration. Examples: vlog → {"15":3,"30":5,"45":6,"60":7}; interview → {"15":2,"30":3,"45":5,"60":6}. WHAT-IF CONSTRAINT: what_if and mashup need {"15":4,"30":6,"45":8,"60":9} — evidence scenes need ≥5s each.
- productionHints.proofMode: "contrast" (before/after), "process" (steps/how-it's-made), "accumulation" (stacking facts), "testimony" (human voices), "atmosphere" (experience is the content), null (meme/absurd/mashup).
- Do not invent unsafe content. safetyNotes is for real content safety concerns only.
- category is derived server-side from visualStyle; do not return it.

JSON shape:
{
  "isVideoBrief": true,
  "rejectionReason": null,
  "visualStyle": "science",
  "confidence": 0.85,
  "intent": "explain" | "transform" | "interview" | "story" | "showcase" | "meme" | "atmosphere",
  "format": "narrated_short" | "street_interview" | "pov_discovery" | "before_after" | "found_footage" | "visual_story" | "vlog",
  "cameraMode": "third_person" | "first_person_pov" | "phone_vlog" | "raw_handheld" | "fixed_interview" | "macro_detail" | "surveillance",
  "narrativeDevice": "voiceover" | "direct_address" | "testimonial" | "silent_visual" | "dialogue",
  "subjectType": "person" | "place" | "object" | "process" | "concept" | "product",
  "energy": "calm" | "tense" | "fast" | "absurd" | "premium" | "eerie",
  "productionContract": {
    "bibleRules": ["0-6 rules for casting and continuity bible generation"],
    "storyboardRules": ["0-8 rules for storyboard structure, scene count/pacing, and interactions"],
    "narrationRules": ["0-8 rules for narration or spoken dialogue"],
    "imagePromptRules": ["0-8 rules for image prompt LLM"],
    "videoPromptRules": ["0-8 rules for video prompt LLM"],
    "negativeRules": ["0-8 things later LLMs must avoid"]
  },
  "productionProfile": {
    "formatGrammar": "one short sentence naming the filming/content grammar for this specific brief",
    "cameraGrammar": ["0-8 concrete camera/framing rules"],
    "sceneCadence": {
      "targetSceneCount": null,
      "targetSceneCountsByDuration": { "15": 3, "30": 5, "45": 6, "60": 7 },
      "preferredDurations": [5, 7, 10]
    },
    "narrationGrammar": ["0-8 concrete narration/spoken-dialogue rules"],
    "imageGrammar": ["0-8 concrete image-prompt rules"],
    "videoGrammar": ["0-8 concrete video-prompt rules"],
    "forbiddenRules": ["0-8 concrete forbidden moves, props, wording, or generated artifacts"],
    "aestheticStyle": null
  },
  "productionHints": {
    "likelyNeedsConsistentCharacter": false,
    "likelyNeedsContinuityBible": true,
    "recommendedAudioMode": "narration" | "none",
    "recommendedTemplate": "cinema" | "educatif" | "anime",
    "recommendedTone": "humor" | "serious" | "dramatic",
    "recommendedDuration": 30,
    "proofMode": null
  }
}

CHARACTER FIDELITY:
bibleRules, imageGrammar, and imagePromptRules must reflect the user's character description faithfully — do not add appearance restrictions the user did not ask for. If the user describes an anthropomorphic animal, a costumed character, or a fantastical performer, describe that character as written. Do not sanitize it into a "natural animal" or add "no human features" if the brief explicitly wants humanized behavior.`;
}
