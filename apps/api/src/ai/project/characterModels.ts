import type { VideoCharacter } from "@framly/shared";

type CharacterLora = {
	path: string;
	scale: number;
};

type SupportedCharacter = Exclude<VideoCharacter, "none">;

const DEFAULT_TEST_LORA: CharacterLora = {
	path: "https://huggingface.co/XLabs-AI/flux-RealismLora/resolve/main/lora.safetensors",
	scale: 0.8,
};

// Structure prévue pour brancher un vrai LoRA par personnage.
// Pour l'instant, on garde un LoRA de test identique afin de valider le flow
// sans bloquer les personnages qui n'ont pas encore leur modèle final.
const CHARACTER_LORAS: Partial<Record<SupportedCharacter, CharacterLora[]>> = {
	everyman: [DEFAULT_TEST_LORA],
	skeleton: [DEFAULT_TEST_LORA],
	napoleon: [DEFAULT_TEST_LORA],
	samurai: [DEFAULT_TEST_LORA],
	scientist: [DEFAULT_TEST_LORA],
	astronaut: [DEFAULT_TEST_LORA],
	knight: [DEFAULT_TEST_LORA],
};

export function getCharacterLoras(
	character: VideoCharacter | null | undefined,
): CharacterLora[] {
	if (!character || character === "none") {
		return [];
	}

	return CHARACTER_LORAS[character] ?? [];
}

