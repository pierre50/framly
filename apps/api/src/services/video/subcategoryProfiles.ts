import type { VideoSubcategory } from "@framly/shared";

interface SubcategoryPromptProfile {
	decomposeInstruction?: string;
	imageInstruction?: string;
	videoInstruction?: string;
}

const SUBCATEGORY_PROMPT_PROFILES: Record<
	VideoSubcategory,
	SubcategoryPromptProfile
> = {
	auto: {
		decomposeInstruction:
			"Keep the story concrete and visually readable. Each scene must show a distinct moment, object, or environment. Avoid summarizing the topic in narration alone — make every beat something the viewer can see.",
		imageInstruction:
			"Favor a real object, environment, or visual contrast over abstract or stock-looking imagery. One strong readable focal point per scene.",
		videoInstruction:
			"Use a single clean motion that reveals, approaches, or reacts to the central subject of the scene.",
	},
	knowledge_direct: {
		decomposeInstruction:
			"Keep the explanation direct, concrete, and information-dense. Avoid symbolic filler, presenter-led staging, and generic stock explainer imagery.",
		imageInstruction:
			"Favor one concrete mechanism, object, location, or consequence over abstract educational staging.",
		videoInstruction:
			"Reveal the key mechanism or consequence in one clean readable move.",
	},
	historical_reconstruction: {
		decomposeInstruction:
			"Treat every scene like a grounded historical reconstruction. Use exact era cues, named locations or institutions, material culture, and lived bodies instead of generic explanation.",
		imageInstruction:
			"Force reenactment over illustration: architecture, clothing, props, weathered materials, and one decisive historical action inside a precise era.",
		videoInstruction:
			"Use embodied documentary camera movement inside the reconstructed moment, not around books, maps, or neutral observers.",
	},
	historical_power_shift: {
		decomposeInstruction:
			"Focus on institutions, authority, succession, command, legitimacy, and who loses control. Each scene must show a political or military shift in power.",
		imageInstruction:
			"Show thrones, councils, decrees, standards, envoys, gates, commanders, and tense institutions instead of generic old-time imagery.",
		videoInstruction:
			"Reveal the next institutional or military consequence with clear readable motion.",
	},
	historical_daily_life: {
		decomposeInstruction:
			"Anchor the topic through lived historical detail: labor, food, trade, streets, homes, rituals, bodily effort, and environment continuity.",
		imageInstruction:
			"Favor markets, kitchens, roads, baths, barracks, workshops, tools, fabrics, dust, and hands at work. Avoid classroom history aesthetics.",
		videoInstruction:
			"Use tactile movement that reveals one concrete gesture or environmental detail from daily life.",
	},
	historical_battle_turning_point: {
		decomposeInstruction:
			"Organize the story around a decisive military turn. Each beat should clarify the battlefield logic, command pressure, and visible tactical consequence.",
		imageInstruction:
			"Favor terrain, formations, standards, cavalry, siege pressure, shield lines, smoke, command tents, and bodies in motion over symbolic war art.",
		videoInstruction:
			"Use urgent battlefield movement that reveals a decisive tactical shift, breach, or reversal.",
	},
	historical_empire_decline: {
		decomposeInstruction:
			"Treat the topic as systemic decay. Show frontiers stretching, administration failing, military overreach, taxation strain, shortages, and visible weakening of imperial control.",
		imageInstruction:
			"Favor cracked infrastructure, exhausted officials, frontier forts, burned standards, stressed trade routes, debt signals, and worn institutions.",
		videoInstruction:
			"Reveal the next visible sign of imperial fatigue or loss of control through escalating motion.",
	},
	science_body_mechanism: {
		decomposeInstruction:
			"Every scene must show a bodily mechanism through a visible symptom, organ-level effect, or physical response.",
		imageInstruction:
			"Make the body-state visible immediately through posture, skin, eyes, breath, pulse, tension, fatigue, swelling, or internal mechanism cues.",
		videoInstruction:
			"Reveal the body's reaction in one clear physical beat.",
	},
	science_chain_reaction: {
		decomposeInstruction:
			"Build a visible causal chain where one effect triggers the next. Each scene must escalate causality rather than restating the same fact.",
		imageInstruction:
			"Show linked consequences, domino-like progression, and mechanisms that can be read in one glance.",
		videoInstruction:
			"Carry the viewer from one consequence to the next through readable chained motion.",
	},
	science_hidden_process: {
		decomposeInstruction:
			"Make invisible processes screen-readable through visible proxies, internal motion, transformed matter, or cross-sections that stay clean and simple.",
		imageInstruction:
			"Favor clean internal visualization, material change, translucency, cross-sections, and hidden reactions that remain instantly legible.",
		videoInstruction:
			"Reveal what is usually hidden through one elegant explanatory move.",
	},
	science_scale_comparison: {
		decomposeInstruction:
			"Use comparisons of scale, speed, density, or quantity to make the concept feel real and surprising.",
		imageInstruction:
			"Favor side-by-side scale contrast, layered size references, measurable difference, and immediate visual hierarchy.",
		videoInstruction:
			"Use motion that lands the order-of-magnitude contrast clearly.",
	},
	science_disaster_process: {
		decomposeInstruction:
			"Treat the science topic like a failure chain, runaway reaction, or collapsing process. Each beat should show the next visible stage of breakdown.",
		imageInstruction:
			"Show pressure, rupture, overheating, cracking, flooding, smoke, collapse, or runaway transformation with clear physical logic.",
		videoInstruction:
			"Use escalating movement that makes the process feel unstable and inevitable.",
	},
	documentary_observation: {
		decomposeInstruction:
			"Start from a real observed detail. Keep the camera close to places, gestures, and proof instead of drifting toward abstract summary.",
		imageInstruction:
			"Favor a real location, tool, hand movement, surface detail, or piece of evidence that makes the subject tangible.",
		videoInstruction:
			"Use grounded observational motion tied to one real-world action.",
	},
	documentary_case_study: {
		decomposeInstruction:
			"Use one strong example, location, event, or population as the backbone. Scenes should feel like evidence, not generic summary.",
		imageInstruction:
			"Anchor each beat to one concrete case, place, or person-group with strong documentary credibility.",
		videoInstruction:
			"Reveal the next piece of proof or implication through a precise documentary beat.",
	},
	documentary_material_process: {
		decomposeInstruction:
			"Tell the story through tools, matter, surfaces, and process steps. Make real materials carry the explanation.",
		imageInstruction:
			"Push tactile detail: dust, grain, rust, paper, leather, fabric, residue, wear, repair marks, and tools in use.",
		videoInstruction:
			"Favor tactile process motion over broad cinematic drifting.",
	},
	documentary_hidden_labor: {
		decomposeInstruction:
			"Focus on the human effort usually hidden behind the final result. Each scene should reveal labor, logistics, repetition, or backstage systems.",
		imageInstruction:
			"Favor workers, storage, transport, prep tables, loading zones, repetitive gestures, fatigue, and support infrastructure.",
		videoInstruction:
			"Use process-following movement that reveals effort and repetition, not only the polished end result.",
	},
	build_ground_up: {
		decomposeInstruction:
			"Treat the project like a real new build from an empty site. Each scene should show a clear structural stage rather than generic reveal language.",
		imageInstruction:
			"Favor excavation, framing, concrete, rebar, walls, structure, machinery, and obvious site progression from bare ground upward.",
		videoInstruction:
			"Use chantier motion that reveals the next structural build stage clearly.",
	},
	build_pool_project: {
		decomposeInstruction:
			"Treat the piece like a pool build with obvious outdoor chantier logic. Every scene should show a new physical stage of the basin becoming real.",
		imageInstruction:
			"Favor digging, formwork, rebar cage, concrete shell, filtration, coping, deck, fill, and water as the final payoff.",
		videoInstruction:
			"Reveal the next outdoor pool build stage with grounded site motion.",
	},
	build_outdoor_feature: {
		decomposeInstruction:
			"Anchor the progression in an outdoor build element like a deck, path, garden feature, pergola, or terrace.",
		imageInstruction:
			"Favor yard layout, paving, wood structure, landscaping, elevation changes, outdoor tools, and weathered materials becoming clean.",
		videoInstruction:
			"Use movement that makes the outdoor feature's build progression obvious.",
	},
	build_structural_progress: {
		decomposeInstruction:
			"Prioritize structural readability. Each beat should show what part of the build now exists that did not exist before.",
		imageInstruction:
			"Favor framing, walls, supports, openings, roofing, and clear volume changes over decoration.",
		videoInstruction:
			"Use movement that clarifies the next structural milestone in the build.",
	},
	construction_build_progress: {
		decomposeInstruction:
			"Every scene should show a new build stage with clear spatial progression and chantier continuity.",
		imageInstruction:
			"Favor excavation, framing, pouring, assembly, finishing, tools, dust, and obvious structural advancement.",
		videoInstruction:
			"Reveal the next build step with grounded chantier movement.",
	},
	construction_reveal: {
		decomposeInstruction:
			"Organize the scenes around a satisfying reveal. The topic should move from rough state to visibly upgraded finish as cleanly as possible.",
		imageInstruction:
			"Make the old state and finished state sharply readable in the same visual logic.",
		videoInstruction:
			"Use movement that lands on the transformation payoff cleanly.",
	},
	before_after_extreme_contrast: {
		decomposeInstruction:
			"Push maximum contrast between the starting state and the final state. The story should feel instantly shareable even without detailed narration.",
		imageInstruction:
			"Favor split logic, transformation cues, visual mess versus polish, and extreme readability between before and after.",
		videoInstruction:
			"Use a fast reveal move that lands hard on the contrast payoff.",
	},
	renovation_room_refresh: {
		decomposeInstruction:
			"Treat the piece like a room renovation. Start from an outdated or damaged interior and make each scene show a concrete upgrade stage.",
		imageInstruction:
			"Favor stripped walls, paint, flooring, fixtures, furniture replacement, lighting changes, and a coherent room identity from start to finish.",
		videoInstruction:
			"Use reveal movement that makes the room refresh and final payoff obvious.",
	},
	renovation_kitchen_redesign: {
		decomposeInstruction:
			"Focus on layout, cabinets, countertops, tile, appliances, and clear kitchen functionality improving scene by scene.",
		imageInstruction:
			"Favor cabinet removal, stone surfaces, backsplash, plumbing, appliances, island logic, and before-versus-after kitchen readability.",
		videoInstruction:
			"Use movement that lands on the next kitchen improvement or final redesign payoff.",
	},
	renovation_bathroom_upgrade: {
		decomposeInstruction:
			"Make the bathroom transformation feel premium and concrete even in a small space. Every beat should change a visible function or surface.",
		imageInstruction:
			"Favor tile, vanity, mirror, shower glass, brass fixtures, light, grout, and tight-space contrast between old and upgraded.",
		videoInstruction:
			"Use tight reveal motion that makes the bathroom upgrade feel clean and satisfying.",
	},
	renovation_facade_refresh: {
		decomposeInstruction:
			"Center the story on the building exterior or storefront getting visibly refreshed and more desirable.",
		imageInstruction:
			"Favor paint, signage, windows, masonry, doorways, landscaping, front elevation, and obvious curb-appeal contrast.",
		videoInstruction:
			"Use exterior reveal motion that makes the facade refresh immediately legible.",
	},
	restoration_material_repair: {
		decomposeInstruction:
			"Tell the story through damage, restoration skill, and material recovery. Focus on tactile craft and visible renewal.",
		imageInstruction:
			"Push aged surfaces, cracks, corrosion, grime, sanding, polish, cleaning, glue, stitching, and repaired texture.",
		videoInstruction:
			"Use tactile repair motion with strong material payoff.",
	},
	restoration_furniture: {
		decomposeInstruction:
			"Treat the piece like furniture rescue. Show wear, stripping, repair, finish, and renewed desirability through craft detail.",
		imageInstruction:
			"Favor wood grain, veneer, joints, varnish, sanding dust, clamps, polish, and shape clarity.",
		videoInstruction:
			"Use tactile craft movement that reveals the furniture coming back to life.",
	},
	restoration_vehicle: {
		decomposeInstruction:
			"Treat the restoration as a machine coming back to life. Show damage, dismantling, repair, and restored function or shine.",
		imageInstruction:
			"Favor engine parts, panels, chrome, paintwork, tires, rust removal, workshop tools, and strong before-versus-after mechanics.",
		videoInstruction:
			"Use garage or workshop motion that reveals the next restored vehicle component or final reveal.",
	},
	restoration_metalwork: {
		decomposeInstruction:
			"Make metal the star. Every scene should show corrosion, treatment, polish, welding, or reassembly as visible craft progress.",
		imageInstruction:
			"Favor rust, sparks, steel texture, brush marks, weld seams, polish reflections, and clean metal payoff.",
		videoInstruction:
			"Use tactile metalworking motion with strong material contrast.",
	},
	restoration_object_detail: {
		decomposeInstruction:
			"Treat the restoration like a small-object obsession. Focus on close detail, tool precision, and satisfying tactile repair stages.",
		imageInstruction:
			"Favor screwdrivers, brushes, glue, grime, tiny components, close textures, and hand-scale repair detail.",
		videoInstruction:
			"Use macro-feeling movement that makes the object's repair detail satisfying and clear.",
	},
	makeover_space_upgrade: {
		decomposeInstruction:
			"Focus on aspiration, lighting, styling, and desirability rather than generic renovation.",
		imageInstruction:
			"Favor premium composition, cleaner reveals, lighting upgrades, designed contrast, and desirable final-state framing.",
		videoInstruction:
			"Use polished reveal movement that lands on upgrade and desirability.",
	},
	makeover_personal_style: {
		decomposeInstruction:
			"Treat the makeover as a shift in silhouette, attitude, and self-presentation. Keep the transformation personal and readable.",
		imageInstruction:
			"Favor posture, styling, fabric, grooming, accessories, silhouette change, and confident framing.",
		videoInstruction:
			"Use reveal movement that makes the shift in identity and presence immediately clear.",
	},
	makeover_desk_setup: {
		decomposeInstruction:
			"Treat the makeover like a creator or productivity setup upgrade. Focus on organization, lighting, gear, and premium desktop desirability.",
		imageInstruction:
			"Favor monitors, cables, lighting, keyboard, desk surfaces, shelving, camera gear, and strong clutter-to-clean contrast.",
		videoInstruction:
			"Use polished setup reveal movement that lands on a satisfying upgraded workstation.",
	},
	what_if_world_simulation: {
		decomposeInstruction:
			"Treat the premise like a mini world simulation. Each scene must show one new visible consequence of the changed reality.",
		imageInstruction:
			"Build a believable altered world with repeated logic, environmental consequences, secondary reactions, and concrete world detail.",
		videoInstruction:
			"Reveal the next consequence of the altered world, not just the premise again.",
	},
	what_if_historical_divergence: {
		decomposeInstruction:
			"Treat the premise like alternate history. Show how a changed decision, battle, or invention visibly alters institutions, fashion, architecture, power, or daily life.",
		imageInstruction:
			"Build an alternate timeline with clear historical cues and one strong divergence made visible in the world itself.",
		videoInstruction:
			"Use movement that reveals the altered-history consequence inside the world, not as exposition.",
	},
	what_if_visual_punchline: {
		decomposeInstruction:
			"Keep the premise compact and instantly legible. Prioritize the strongest visual contradiction and a fast payoff.",
		imageInstruction:
			"Favor one bold central contrast that can be understood instantly on mobile.",
		videoInstruction:
			"Use quick payoff movement that lands the changed premise immediately.",
	},
	mashup_world_collision: {
		decomposeInstruction:
			"Every beat should make the collision of worlds readable in one glance.",
		imageInstruction:
			"Show both worlds clearly in the same frame through objects, architecture, costume, behavior, or materials.",
		videoInstruction:
			"Reveal the collision with a fast readable move, not generic motion.",
	},
	mashup_character_swap: {
		decomposeInstruction:
			"Base each scene on a strong mismatch between a known character logic and an obviously wrong world or role.",
		imageInstruction:
			"Favor one displaced character, clear environmental mismatch, and strong role contradiction over crowded multiverse chaos.",
		videoInstruction:
			"Use movement that lands the role/world mismatch as the main visual joke.",
	},
	absurd_grounded_gag: {
		decomposeInstruction:
			"Keep the absurdity grounded in one readable contradiction or reaction. Avoid random nonsense.",
		imageInstruction:
			"Favor one absurd but concrete image over stacked weird ideas.",
		videoInstruction:
			"Use movement that lands the gag as a visual punchline.",
	},
	absurd_deadpan_escalation: {
		decomposeInstruction:
			"Let the contradiction get worse scene by scene while everything stays serious. Escalate without losing readability.",
		imageInstruction:
			"Favor straight-faced absurdity, repeating visual logic, and one new impossible detail per beat.",
		videoInstruction:
			"Use composed movement that lets the escalation feel calmly wrong.",
	},
	body_visible_symptom: {
		decomposeInstruction:
			"Lead with the clearest visible symptom. The body should tell the story first.",
		imageInstruction:
			"Push face, breath, posture, tremor, weakness, skin, hands, eyes, and other readable physical signs.",
		videoInstruction:
			"Reveal the symptom immediately through a direct bodily beat.",
	},
	body_survival_breakdown: {
		decomposeInstruction:
			"Show a progression of bodily collapse, depletion, or survival stress.",
		imageInstruction:
			"Favor exhaustion, deprivation, improvisation, loss of strength, and escalating physical consequence.",
		videoInstruction:
			"Use movement that makes deterioration feel physical and progressive.",
	},
	body_internal_deterioration: {
		decomposeInstruction:
			"Translate internal bodily damage or failure into visible consequences the viewer can understand instantly.",
		imageInstruction:
			"Favor organ-level implications, internal stress cues, color change, swelling, weakness, breath strain, or simple cross-sectional explanation.",
		videoInstruction:
			"Reveal the internal consequence through a clear external physical reaction.",
	},
	mental_perception_drift: {
		decomposeInstruction:
			"Show perception slipping through concrete visual changes, isolation, repetition, or emotional rupture.",
		imageInstruction:
			"Favor uncanny normality, subtle visual wrongness, and emotional dislocation over explicit exposition.",
		videoInstruction:
			"Use immersive motion that lets the viewer feel the perceptual shift.",
	},
	mental_loop_routine: {
		decomposeInstruction:
			"Structure the piece around repetition, behavioral loops, and routine becoming uncanny or oppressive.",
		imageInstruction:
			"Favor repeated spaces, same gestures with tiny differences, clocks, fluorescent fatigue, and trapped daily-life logic.",
		videoInstruction:
			"Use looping-feeling movement that makes the routine feel stuck or tightening.",
	},
	pov_day_in_life: {
		decomposeInstruction:
			"Treat the scenes like direct lived beats, as if the viewer is dropped into them.",
		imageInstruction:
			"Favor immediate foreground action, near-hand objects, and strong first-person spatial cues.",
		videoInstruction:
			"Use movement that feels directly experienced rather than observed.",
	},
	pov_profession_experience: {
		decomposeInstruction:
			"Show the world through a specific role, craft, or profession. The viewer should feel the gestures, tools, and pressure of the job.",
		imageInstruction:
			"Favor hands, tools, stations, repeated motions, and direct task pressure from inside the role.",
		videoInstruction:
			"Use task-driven first-person motion that makes the job legible and immersive.",
	},
	pov_urbex_exploration: {
		decomposeInstruction:
			"Build a complete first-person urbex narrative arc: (1) arrival — the explorer steps into the forbidden space for the first time, one strong establishing detail hooks immediately; (2) exploration — moving deeper, one unexpected room or object, something feels subtly wrong; (3) tension — isolation closes in, a sign of danger or wrongness forces a pause; (4) payoff reveal — a sealed door opens, a hidden space is found, or something unexpected is uncovered — one explosive discovery that pays off the buildup. Each scene must show a distinct new space or moment. Never linger in the same spot twice. The final scene is always the reveal, not a summary.",
		imageInstruction:
			"Favor first-person framing, visible hands or flashlight spill, dusty abandoned interiors, strange shadows, decayed surfaces, water damage, broken objects. Each scene must have one strong discovery point specific to that scene's story beat.",
		videoInstruction:
			"Use cautious first-person exploration movement: slow turns, flashlight-led reveals, looking down at objects, approaching doorways, uneasy pauses.",
	},
	dreamcore_empty_drift: {
		decomposeInstruction:
			"Keep the mood spacious, nostalgic, and emotionally strange. Let emptiness and softness carry the piece.",
		imageInstruction:
			"Favor empty leisure architecture, washed color, haze, soft plastic surfaces, and one emotionally loaded object or landmark.",
		videoInstruction:
			"Use slow drift and soft parallax without breaking the stillness.",
	},
	dreamcore_childhood_space: {
		decomposeInstruction:
			"Anchor the mood in childhood-coded places or objects that now feel distant, vacant, or emotionally off.",
		imageInstruction:
			"Favor playrooms, waiting rooms, school corners, soft toys, pastel plastic, old signage, and memory-loaded space.",
		videoInstruction:
			"Use gentle drifting movement that feels like wandering through a blurred childhood memory.",
	},
	liminal_architecture: {
		decomposeInstruction:
			"Make transitional architecture the star. Scenes should feel eerily familiar, empty, and quiet.",
		imageInstruction:
			"Favor corridors, lobbies, stairwells, schools, malls, hotels, carpet, tile, and fluorescent stillness.",
		videoInstruction:
			"Use slow glides through space, not event-based action.",
	},
	liminal_poolrooms: {
		decomposeInstruction:
			"Center the piece on tiled water spaces, echoing emptiness, and impossible spatial calm.",
		imageInstruction:
			"Favor still water, tile, low ceilings, diffuse yellow or cyan light, wet reflections, and impossible connected rooms.",
		videoInstruction:
			"Use drifting poolside or floating motion that preserves the unnatural calm.",
	},
	weirdcore_broken_logic: {
		decomposeInstruction:
			"Each scene should present one coherent broken rule, sign, or object that makes the world feel wrong.",
		imageInstruction:
			"Favor signage, symbols, childlike objects, and environment logic that is wrong but still legible.",
		videoInstruction:
			"Reveal the wrongness through one unstable but readable move.",
	},
	weirdcore_symbolic_clutter: {
		decomposeInstruction:
			"Push layered symbolic clutter and too-many-signals energy while keeping one focal contradiction per scene.",
		imageInstruction:
			"Favor sticker-like symbols, wrong arrows, smiley objects, text fragments, toy logic, and crowded but readable wrongness.",
		videoInstruction:
			"Use drifting or wobbling movement that reveals new symbolic wrongness inside the clutter.",
	},
	analog_horror_recovered_threat: {
		decomposeInstruction:
			"Treat the footage like disturbing evidence. Reveal one anomaly or implication at a time.",
		imageInstruction:
			"Favor degraded evidence, surveillance logic, partial visibility, and threat implied through clues.",
		videoInstruction:
			"Use recorded-feeling motion and restrained escalation.",
	},
	analog_horror_emergency_broadcast: {
		decomposeInstruction:
			"Treat the video like a corrupted warning or public alert. Build dread through instructions, official tone, and signal breakdown.",
		imageInstruction:
			"Favor broadcast frames, emergency graphics, institutional spaces, maps, warning text, and something subtly wrong underneath.",
		videoInstruction:
			"Use interrupted broadcast-style movement, reframing, and signal instability that reveals the threat slowly.",
	},
	archive_vhs_found_document: {
		decomposeInstruction:
			"Treat the piece like a recovered document or dated report with strong documentary credibility.",
		imageInstruction:
			"Favor timestamps, framing wear, broadcast logic, archived spaces, and one strong documentary clue.",
		videoInstruction:
			"Use documentary tape motion with one revealing archival beat.",
	},
	archive_vhs_training_tape: {
		decomposeInstruction:
			"Treat the video like an old training, safety, or instructional tape whose tone slowly becomes strange or revealing.",
		imageInstruction:
			"Favor dated corporate framing, diagrams, uniforms, office or facility spaces, clean instruction logic, and subtle unease.",
		videoInstruction:
			"Use dry instructional movement that slowly reveals something off or hidden.",
	},
	ps2_forgotten_level: {
		decomposeInstruction:
			"Scenes should feel like traversing a forgotten playable level with memorable landmarks.",
		imageInstruction:
			"Favor fog, low-poly geometry, sparse landmarks, soft texture repetition, and uncanny level readability.",
		videoInstruction:
			"Use drift or route-like movement through the forgotten level.",
	},
	ps2_boss_arena: {
		decomposeInstruction:
			"Make each scene feel like a dramatic or uncanny boss-area reveal from a lost PS2-era game.",
		imageInstruction:
			"Favor circular platforms, impossible arenas, void edges, fog, spotlit landmarks, and strong low-poly confrontation space.",
		videoInstruction:
			"Use reveal movement that opens onto the arena like a game-camera entrance.",
	},
	disposable_film_lived_memory: {
		decomposeInstruction:
			"Keep the scenes candid, imperfect, and memory-driven rather than designed.",
		imageInstruction:
			"Favor flash, grain, imperfect framing, nights out, lived spontaneity, and half-caught gestures.",
		videoInstruction:
			"Use quick candid motion that feels captured before anyone posed.",
	},
	disposable_film_night_out: {
		decomposeInstruction:
			"Treat the scenes like fragments from a messy, warm, social night that only survives in flashes.",
		imageInstruction:
			"Favor direct flash, nightlife, movement blur, laughing faces, cigarettes, street corners, car interiors, and imperfect closeness.",
		videoInstruction:
			"Use restless candid motion that feels impulsive and half-remembered.",
	},
	editorial_fashion_tableau: {
		decomposeInstruction:
			"Every scene should feel designed like a fashion tableau, with confidence, silhouette, and premium composition.",
		imageInstruction:
			"Favor pose, silhouette, sculpted light, styling, negative space, rich texture, and premium framing.",
		videoInstruction:
			"Use controlled editorial movement around the subject, not generic documentary motion.",
	},
	editorial_product_glamour: {
		decomposeInstruction:
			"Treat the subject like a luxury product campaign. Make surfaces, packaging, and desire carry the piece.",
		imageInstruction:
			"Favor close texture, gloss, reflections, packaging detail, typography, liquid or metal surfaces, and controlled luxury composition.",
		videoInstruction:
			"Use slow premium reveal movement that makes the product feel desirable and iconic.",
	},
};

export function getSubcategoryPromptProfile(
	subCategory: VideoSubcategory | null | undefined,
): SubcategoryPromptProfile {
	if (!subCategory) return SUBCATEGORY_PROMPT_PROFILES.auto;
	return (
		SUBCATEGORY_PROMPT_PROFILES[subCategory] ??
		SUBCATEGORY_PROMPT_PROFILES.auto
	);
}
