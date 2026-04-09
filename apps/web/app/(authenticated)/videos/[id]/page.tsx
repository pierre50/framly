"use client";

import { use } from "react";
import { VideoWizardContent } from "@/components/videos/wizard/VideoWizardContent";
import { VideoWizardProvider } from "@/components/videos/wizard/VideoWizardProvider";

export default function VideoPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);

	return (
		<VideoWizardProvider videoId={id}>
			<VideoWizardContent />
		</VideoWizardProvider>
	);
}
