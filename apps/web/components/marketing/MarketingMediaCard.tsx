"use client";

import { Play } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface MarketingMediaCardProps {
	title: string;
	subtitle: string;
	tag: string;
	metaLeft: string;
	metaRight: string;
	videoUrl: string;
	className?: string;
	animationDelay?: string;
}

export function MarketingMediaCard({
	title,
	subtitle,
	tag,
	metaLeft,
	metaRight,
	videoUrl,
	className,
	animationDelay,
}: MarketingMediaCardProps) {
	return (
		<div
			className={cn("marketing-video-card marketing-float-slow relative", className)}
			style={animationDelay ? { animationDelay } : undefined}
		>
			<div className="absolute inset-x-[18%] top-8 h-16 rounded-full bg-primary/14 blur-3xl" />
			<div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/28 shadow-[0_32px_80px_-38px_rgba(0,0,0,0.94)]">
				<div className="relative aspect-[9/16] overflow-hidden">
					<video
						className="h-full w-full object-cover"
						src={videoUrl}
						autoPlay
						loop
						muted
						playsInline
						preload="metadata"
						aria-label={title}
					/>
					<div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0)_24%,rgba(6,8,18,0.22)_52%,rgba(6,8,18,0.94)_100%)]" />
					<div className="absolute inset-x-4 top-4 flex items-center justify-between">
						<Badge variant="outline" className="rounded-full border-white/12 bg-black/24 text-white/76">
							{tag}
						</Badge>
						<div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/14 bg-black/30 text-white">
							<Play className="ml-0.5 h-4 w-4 fill-current" />
						</div>
					</div>
					<div className="absolute inset-x-4 bottom-4 space-y-3">
						<div className="rounded-[1.2rem] border border-white/10 bg-black/30 p-4 backdrop-blur-md">
							<Typography variant="p" className="font-semibold text-white">
								{title}
							</Typography>
							<Typography variant="sm" className="mt-2 text-white/68">
								{subtitle}
							</Typography>
						</div>
						<div className="flex items-center justify-between rounded-full border border-white/10 bg-black/24 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-white/56">
							<span>{metaLeft}</span>
							<span>{metaRight}</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
