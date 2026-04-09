"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Typography } from "@/components/ui/Typography";
import { FinalVideoVersionsList } from "@/components/videos/FinalVideoVersionsList";
import { useLanguage } from "@/context/LanguageContext";
import { useVideoPolling } from "@/hooks/useVideoPolling";

export default function VideoProjectHistoryPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const { copy } = useLanguage();
	const { video, error } = useVideoPolling(id);

	if (error) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h3">{copy.videos.detail.history.title}</Typography>
				<Typography color="muted">{error}</Typography>
			</div>
		);
	}

	if (!video) {
		return (
			<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
				<Typography variant="h3">{copy.videos.detail.history.title}</Typography>
				<Typography color="muted">{copy.videos.list.loading}</Typography>
			</div>
		);
	}

	return (
		<div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-2">
					<Typography variant="h2">
						{copy.videos.detail.history.title}
					</Typography>
					<Typography color="muted">
						{copy.videos.detail.history.subtitle}
					</Typography>
				</div>
				<Link href={`/videos/${id}`}>
					<Button variant="outline" leftIcon={ArrowLeft}>
						{copy.videos.detail.history.backToCreate}
					</Button>
				</Link>
			</div>

			{video.finalVideoVersions.length > 0 ? (
				<FinalVideoVersionsList video={video} showTitle={false} />
			) : (
				<Card>
					<CardContent>
						<Typography color="muted">
							{copy.videos.detail.history.empty}
						</Typography>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
