"use client";

import {
	createContext,
	type ReactNode,
	useContext,
} from "react";
import { useVideoWizardController } from "./useVideoWizardController";

type VideoWizardController = ReturnType<typeof useVideoWizardController>;

const VideoWizardContext = createContext<VideoWizardController | null>(null);

export function VideoWizardProvider({
	videoId,
	children,
}: {
	videoId: string;
	children: ReactNode;
}) {
	const controller = useVideoWizardController(videoId);

	return (
		<VideoWizardContext.Provider value={controller}>
			{children}
		</VideoWizardContext.Provider>
	);
}

export function useVideoWizardContext() {
	const context = useContext(VideoWizardContext);
	if (!context) {
		throw new Error("useVideoWizardContext must be used within VideoWizardProvider");
	}
	return context;
}
