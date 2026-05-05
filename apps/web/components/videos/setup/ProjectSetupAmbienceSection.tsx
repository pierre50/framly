"use client";

import type { ProfileAudioTrack, VideoUiCopy } from "@framly/shared";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import type { MutableRefObject } from "react";
import { buttonVariants, Button } from "@/components/ui/Button";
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

function formatDuration(durationSeconds: number | null | undefined) {
	if (!durationSeconds || !Number.isFinite(durationSeconds)) return null;

	const roundedDuration = Math.max(0, Math.round(durationSeconds));
	const minutes = Math.floor(roundedDuration / 60);
	const seconds = roundedDuration % 60;

	return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

interface ProjectSetupAmbienceSectionProps {
	copy: VideoUiCopy;
	ambienceTrackId: string | null;
	customAmbienceTrackId: string | null;
	customTracks: ProfileAudioTrack[];
	showAllAmbienceTracks: boolean;
	ambienceSearchTerm: string;
	isReadOnly: boolean;
	playingTrackId: string | null;
	suggestedAmbienceTrackIds: Set<string>;
	filteredAmbienceTracks: AmbienceTrackOption[];
	collapsedAmbienceTracks: AmbienceTrackOption[];
	trackDurations: Record<string, number | null>;
	audioRefs: MutableRefObject<Record<string, HTMLAudioElement | null>>;
	onToggleLibrary: () => void;
	onSearchTermChange: (value: string) => void;
	onClearSearch: () => void;
	onSelectNoTrack: () => void;
	onSelectTrack: (trackId: string) => void;
	onSelectCustomTrack: (trackId: string) => void;
	onToggleTrackPreview: (trackId: string) => void | Promise<void>;
	onTrackEnded: (trackId: string) => void;
	onTrackMetadataLoaded: (trackId: string, durationSeconds: number | null) => void;
}

export function ProjectSetupAmbienceSection({
	copy,
	ambienceTrackId,
	customAmbienceTrackId,
	customTracks,
	showAllAmbienceTracks,
	ambienceSearchTerm,
	isReadOnly,
	playingTrackId,
	suggestedAmbienceTrackIds,
	filteredAmbienceTracks,
	collapsedAmbienceTracks,
	trackDurations,
	audioRefs,
	onToggleLibrary,
	onSearchTermChange,
	onClearSearch,
	onSelectNoTrack,
	onSelectTrack,
	onSelectCustomTrack,
	onToggleTrackPreview,
	onTrackEnded,
	onTrackMetadataLoaded,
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
					selected={ambienceTrackId === null && customAmbienceTrackId === null}
					disabled={isReadOnly}
					onClick={onSelectNoTrack}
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
							{ambienceTrackId === null && customAmbienceTrackId === null
								? copy.videoSetup.selected
								: copy.videoSetup.choose}
						</span>
					</div>
				</ToggleButton>

				<div className="rounded-(--radius) border border-border bg-surface/60 p-4">
					<div className="mb-3 flex items-start justify-between gap-3">
						<div className="space-y-1">
							<Typography bold>{copy.videoSetup.customTracksTitle}</Typography>
							<Typography variant="sm" color="muted">
								{copy.videoSetup.customTracksDescription}
							</Typography>
						</div>
						<Link
							href="/settings/audio"
							className={buttonVariants({ variant: "outline", size: "sm" })}
						>
							{copy.videoSetup.customTracksManageCta}
						</Link>
					</div>

					{customTracks.length === 0 ? (
						<Typography variant="sm" color="muted">
							{copy.videoSetup.customTracksEmpty}
						</Typography>
					) : (
						<div className="space-y-3">
							{customTracks.map((track) => {
								const isSelected = customAmbienceTrackId === track.id;
								const isPlaying = playingTrackId === track.id;
								const formattedDuration = formatDuration(track.durationSeconds);

								return (
									<div
										key={track.id}
										className={cn(
											"rounded-(--radius) border transition-all",
											isSelected
												? "border-primary bg-primary/5 text-primary shadow-sm"
												: "border-border text-foreground",
											isReadOnly && "opacity-50",
										)}
									>
										{/* biome-ignore lint/a11y/useMediaCaption: preview-only uploaded track */}
										<audio
											ref={(node) => {
												audioRefs.current[track.id] = node;
											}}
											src={track.previewUrl ?? undefined}
											preload="metadata"
											onEnded={() => onTrackEnded(track.id)}
											onLoadedMetadata={(event) =>
												onTrackMetadataLoaded(
													track.id,
													event.currentTarget.duration || null,
												)
											}
										/>
										<div className="flex w-full items-start justify-between gap-3 p-4">
											<div className="flex flex-col gap-1 min-w-0">
												<div className="flex flex-wrap items-center gap-2">
													<span className="text-sm font-semibold truncate">
														{track.label}
													</span>
													<Badge variant="outline" size="xs" shape="pill">
														{copy.videoSetup.customTrackBadge}
													</Badge>
													{formattedDuration ||
													formatDuration(trackDurations[track.id]) ? (
														<Badge variant="outline" size="xs" shape="pill">
															{formattedDuration ??
																formatDuration(trackDurations[track.id])}
														</Badge>
													) : null}
												</div>
												<span className="text-xs leading-snug text-muted-foreground truncate">
													{track.fileName}
												</span>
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
											onClick={() => onSelectCustomTrack(track.id)}
											className="flex w-full items-center justify-between rounded-t-none border-x-0 border-b-0 border-t border-border/60 px-4 py-3 text-left"
										>
											<span className="text-xs text-muted-foreground">
												{isPlaying
													? copy.videoSetup.listening
													: copy.videoSetup.preview}
											</span>
											<span className="text-sm font-semibold">
												{isSelected
													? copy.videoSetup.customTrackSelected
													: copy.videoSetup.customTrackChoose}
											</span>
										</ToggleButton>
									</div>
								);
							})}
						</div>
					)}
				</div>

				{visibleTracks.map((track) => {
					const isSelected = ambienceTrackId === track.id;
					const isPlaying = playingTrackId === track.id;
					const isSuggested = suggestedAmbienceTrackIds.has(track.id);
					const formattedDuration = formatDuration(trackDurations[track.id]);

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
								preload="metadata"
								onEnded={() => onTrackEnded(track.id)}
								onLoadedMetadata={(event) =>
									onTrackMetadataLoaded(
										track.id,
										event.currentTarget.duration || null,
									)
								}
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
										{formattedDuration ? (
											<Badge variant="outline" size="xs" shape="pill">
												{formattedDuration}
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
