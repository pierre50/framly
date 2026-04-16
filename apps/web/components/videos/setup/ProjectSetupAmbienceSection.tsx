"use client";

import type { VideoUiCopy } from "@framly/shared";
import { Pause, Play } from "lucide-react";
import type { MutableRefObject } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FormField } from "@/components/ui/FormField";
import { SearchInput } from "@/components/ui/SearchInput";
import { ToggleButton } from "@/components/ui/ToggleButton";
import { Typography } from "@/components/ui/Typography";
import { cn } from "@/lib/utils";

interface AmbienceTrackOption {
	id: string;
	label: string;
	description: string;
	tags: readonly string[];
	url: string;
}

interface ProjectSetupAmbienceSectionProps {
	copy: VideoUiCopy;
	ambienceTrackId: string | null;
	showAllAmbienceTracks: boolean;
	ambienceSearchTerm: string;
	isReadOnly: boolean;
	playingTrackId: string | null;
	suggestedAmbienceTrackIds: Set<string>;
	filteredAmbienceTracks: AmbienceTrackOption[];
	collapsedAmbienceTracks: AmbienceTrackOption[];
	audioRefs: MutableRefObject<Record<string, HTMLAudioElement | null>>;
	onToggleLibrary: () => void;
	onSearchTermChange: (value: string) => void;
	onClearSearch: () => void;
	onSelectTrack: (trackId: string | null) => void;
	onToggleTrackPreview: (trackId: string) => void | Promise<void>;
	onTrackEnded: (trackId: string) => void;
}

export function ProjectSetupAmbienceSection({
	copy,
	ambienceTrackId,
	showAllAmbienceTracks,
	ambienceSearchTerm,
	isReadOnly,
	playingTrackId,
	suggestedAmbienceTrackIds,
	filteredAmbienceTracks,
	collapsedAmbienceTracks,
	audioRefs,
	onToggleLibrary,
	onSearchTermChange,
	onClearSearch,
	onSelectTrack,
	onToggleTrackPreview,
	onTrackEnded,
}: ProjectSetupAmbienceSectionProps) {
	const visibleTracks = showAllAmbienceTracks
		? filteredAmbienceTracks
		: collapsedAmbienceTracks;

	return (
		<FormField
			id="ambience-track"
			label={copy.videoSetup.ambienceLabel}
			action={
				<Typography variant="sm" color="muted">
					{copy.videoSetup.ambienceOptional}
				</Typography>
			}
		>
			<div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[calc(var(--radius)+4px)] border border-dashed border-border/70 bg-muted/20 px-4 py-3">
				<Typography variant="sm" color="muted">
					{showAllAmbienceTracks
						? copy.videoSetup.ambienceLibraryHelperExpanded
						: copy.videoSetup.ambienceLibraryHelperCollapsed}
				</Typography>
				<Button type="button" variant="outline" size="sm" onClick={onToggleLibrary}>
					{showAllAmbienceTracks
						? copy.videoSetup.hideLibrary
						: copy.videoSetup.showAllAmbiences}
				</Button>
			</div>

			{showAllAmbienceTracks ? (
				<div className="mb-3">
					<SearchInput
						value={ambienceSearchTerm}
						onChange={(event) => onSearchTermChange(event.target.value)}
						onClear={onClearSearch}
						placeholder={copy.videoSetup.searchAmbience}
						disabled={isReadOnly}
					/>
				</div>
			) : null}

			<div className="grid gap-3 md:grid-cols-2">
				<ToggleButton
					selected={ambienceTrackId === null}
					disabled={isReadOnly}
					onClick={() => onSelectTrack(null)}
					className="flex min-h-28 flex-col items-start justify-between gap-4 p-4 text-left"
				>
					<div className="flex flex-col gap-1">
						<span className="text-sm font-semibold">
							{copy.videoSetup.noAmbienceTitle}
						</span>
						<span className="text-xs leading-snug text-muted-foreground">
							{copy.videoSetup.noAmbienceDescription}
						</span>
					</div>
					<div className="flex w-full items-center justify-between border-t border-border/60 pt-3">
						<span className="text-xs text-muted-foreground">
							{copy.videoSetup.noPlayer}
						</span>
						<span className="text-sm font-semibold">
							{ambienceTrackId === null
								? copy.videoSetup.selected
								: copy.videoSetup.choose}
						</span>
					</div>
				</ToggleButton>

				{visibleTracks.map((track) => {
					const isSelected = ambienceTrackId === track.id;
					const isPlaying = playingTrackId === track.id;
					const isSuggested = suggestedAmbienceTrackIds.has(track.id);

					return (
						<div
							key={track.id}
							className={cn(
								"border transition-all rounded-(--radius)",
								isSelected
									? "border-primary bg-primary/5 text-primary shadow-sm"
									: "border-border text-foreground",
								isReadOnly && "opacity-50",
							)}
						>
							{/* biome-ignore lint/a11y/useMediaCaption: preview-only instrumental ambience track */}
							<audio
								ref={(node) => {
									audioRefs.current[track.id] = node;
								}}
								src={track.url}
								preload="none"
								onEnded={() => onTrackEnded(track.id)}
							/>
							<div className="flex w-full items-start justify-between gap-3 p-4">
								<div className="flex flex-col gap-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="text-sm font-semibold">{track.label}</span>
										{isSuggested ? (
											<Badge variant="successGlass" size="xs">
												{copy.videoSetup.suggested}
											</Badge>
										) : null}
									</div>
									<span className="text-xs leading-snug text-muted-foreground">
										{copy.videoSetup.ambienceDescriptions[track.id] ??
											track.description}
									</span>
									<div className="flex flex-wrap gap-1 pt-1">
										{track.tags.slice(0, 4).map((tag) => (
											<Badge
												key={tag}
												variant="outline"
												size="xs"
												shape="pill"
											>
												#{tag}
											</Badge>
										))}
									</div>
								</div>
								<button
									type="button"
									className={cn(
										"relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border leading-none transition-colors [&_svg]:block",
										isPlaying
											? "border-success/50 bg-success/10 text-success"
											: "border-border bg-background text-foreground",
									)}
									onClick={(event) => {
										event.preventDefault();
										event.stopPropagation();
										void onToggleTrackPreview(track.id);
									}}
									aria-label={
										isPlaying
											? `${copy.sceneEditor.stopListening} ${track.label}`
											: `${copy.sceneEditor.listenVoice} ${track.label}`
									}
								>
									{isPlaying ? (
										<Pause className="h-4 w-4" />
									) : (
										<Play className="ml-0.5 h-4 w-4" />
									)}
								</button>
							</div>
							<ToggleButton
								selected={isSelected}
								disabled={isReadOnly}
								onClick={() => onSelectTrack(track.id)}
								className="flex w-full items-center justify-between rounded-t-none border-x-0 border-b-0 border-t border-border/60 px-4 py-3 text-left"
							>
								<span className="text-xs text-muted-foreground">
									{isPlaying
										? copy.videoSetup.listening
										: copy.videoSetup.preview}
								</span>
								<span className="text-sm font-semibold">
									{isSelected
										? copy.videoSetup.selected
										: copy.videoSetup.choose}
								</span>
							</ToggleButton>
						</div>
					);
				})}
			</div>

			{!showAllAmbienceTracks && collapsedAmbienceTracks.length === 0 ? (
				<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-border/70 bg-muted/20 p-3">
					<Typography variant="sm" color="muted">
						{copy.videoSetup.noRecommendation}
					</Typography>
				</div>
			) : null}

			{showAllAmbienceTracks && filteredAmbienceTracks.length === 0 ? (
				<div className="mt-3 rounded-[calc(var(--radius)+4px)] border border-border/70 bg-muted/20 p-3">
					<Typography variant="sm" color="muted">
						{copy.videoSetup.noSearchResultPrefix} "{ambienceSearchTerm}".
					</Typography>
				</div>
			) : null}
		</FormField>
	);
}
