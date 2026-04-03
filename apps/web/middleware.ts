import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function middleware(request: NextRequest) {
	const isMaintenance = process.env.NEXT_PUBLIC_MAINTENANCE_MODE === "true";
	const pathname = request.nextUrl.pathname;

	if (isMaintenance && pathname !== "/maintenance") {
		return NextResponse.redirect(new URL("/maintenance", request.url));
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/((?!_next|favicon.ico|api).*)"],
};
