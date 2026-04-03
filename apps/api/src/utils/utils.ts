export function randomDelay(min: number, max: number): Promise<void> {
	const delay = Math.floor(Math.random() * (max - min + 1)) + min;
	return new Promise((resolve) => setTimeout(resolve, delay));
}

export function getErrorMessage(error: unknown): string {
	if (error instanceof Error) return error.message;
	return String(error);
}

export function getErrorStatusCode(error: unknown): number | undefined {
	if (error instanceof Error && "statusCode" in error)
		return (error as Error & { statusCode: number }).statusCode;
	return undefined;
}
