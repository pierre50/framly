function extractJsonBlock(raw: string): string {
	const trimmed = raw.trim();
	const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	if (fencedMatch?.[1]) {
		return fencedMatch[1].trim();
	}

	const firstBrace = trimmed.indexOf("{");
	const lastBrace = trimmed.lastIndexOf("}");
	if (firstBrace >= 0 && lastBrace > firstBrace) {
		return trimmed.slice(firstBrace, lastBrace + 1);
	}

	return trimmed;
}

export function parseJson<T>(raw: string): T {
	return JSON.parse(extractJsonBlock(raw)) as T;
}

export function tryParseJson<T>(raw: string | null | undefined): T | null {
	if (!raw) return null;

	try {
		return parseJson<T>(raw);
	} catch {
		return null;
	}
}
