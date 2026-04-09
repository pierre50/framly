import type { ApiErrorCode } from "@framly/shared";

export class ApiRouteError extends Error {
	constructor(
		public readonly code: ApiErrorCode,
		public readonly statusCode?: number,
		message?: string,
	) {
		super(message ?? code);
		this.name = "ApiRouteError";
	}
}

export function isApiRouteError(error: unknown): error is ApiRouteError {
	return error instanceof ApiRouteError;
}
