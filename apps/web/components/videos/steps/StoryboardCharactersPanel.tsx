"use client";

import type {
	ProjectCharacterProfile,
	ProjectCharacterReferenceImage,
	VideoUiCopy,
} from "@framly/shared";
import { Images, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Typography } from "@/components/ui/Typography";
import { UploadDropzone } from "@/components/ui/UploadDropZone";

interface StoryboardCharactersPanelProps {
	casting: ProjectCharacterProfile[];
	referenceImages: ProjectCharacterReferenceImage[];
	copy: VideoUiCopy;
	uploadingCharacterId: string | null;
	deletingReferenceImageId: string | null;
	onUploadReferenceImage: (characterId: string, file: File) => Promise<void>;
	onDeleteReferenceImage: (
		characterId: string,
		referenceImageId: string,
	) => Promise<void>;
}

function buildCharacterDescription(character: ProjectCharacterProfile) {
	const cues = [
		...character.renderIdentity,
		...character.mustKeep,
		...character.physicalTraits,
	]
		.map((value) => value.trim())
		.filter(Boolean);
	const uniqueCues = Array.from(new Set(cues)).slice(0, 4);
	return uniqueCues.join(" · ");
}

export function StoryboardCharactersPanel({
	casting,
	referenceImages,
	copy,
	uploadingCharacterId,
	deletingReferenceImageId,
	onUploadReferenceImage,
	onDeleteReferenceImage,
}: StoryboardCharactersPanelProps) {
	if (casting.length === 0) return null;

	return (
		<section className="flex flex-col gap-4 rounded-lg border border-border/60 bg-card/60 p-4">
			<div className="flex flex-col gap-1">
				<Typography variant="h3">
					{copy.storyboardStep.charactersTitle}
				</Typography>
				<Typography variant="sm" color="muted">
					{copy.storyboardStep.charactersSubtitle}
				</Typography>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				{casting.map((character) => {
					const characterImages = referenceImages.filter(
						(image) => image.characterId === character.id,
					);
					const isUploading = uploadingCharacterId === character.id;
					const canUploadMore = characterImages.length < 3;
					const description = buildCharacterDescription(character);

					return (
						<div
							key={character.id}
							className="flex flex-col gap-4 rounded-lg border border-border/70 bg-background/80 p-4"
						>
							<div className="flex items-start justify-between gap-3">
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2">
										<div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 bg-card text-muted-foreground">
											<UserRound className="h-4 w-4" />
										</div>
										<div className="min-w-0">
											<Typography bold className="truncate">
												{character.label}
											</Typography>
											<Typography variant="xs" color="muted">
												{copy.storyboardStep.rolePrefix}: {character.role}
											</Typography>
										</div>
									</div>
									{description ? (
										<Typography variant="sm" color="muted" className="mt-3">
											{description}
										</Typography>
									) : null}
								</div>

								<div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1 text-xs text-muted-foreground">
									<Images className="h-3.5 w-3.5" />
									<span>
										{copy.storyboardStep.referenceCount(
											characterImages.length,
											3,
										)}
									</span>
								</div>
							</div>

							{characterImages.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border/70 bg-card/50 px-4 py-5">
									<Typography variant="sm" color="muted">
										{copy.storyboardStep.noReferences}
									</Typography>
								</div>
							) : (
								<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
									{characterImages.map((image) => (
										<div
											key={image.id}
											className="flex flex-col gap-2 rounded-lg border border-border/70 bg-card/60 p-2"
										>
											<div className="aspect-[4/5] overflow-hidden rounded-md bg-surface-2">
												{image.previewUrl ? (
													<img
														src={image.previewUrl}
														alt={character.label}
														className="h-full w-full object-cover"
													/>
												) : (
													<div className="flex h-full items-center justify-center text-muted-foreground">
														<Images className="h-5 w-5" />
													</div>
												)}
											</div>
											<Button
												type="button"
												variant="outline"
												size="sm"
												leftIcon={Trash2}
												loading={deletingReferenceImageId === image.id}
												onClick={() =>
													void onDeleteReferenceImage(character.id, image.id)
												}
											>
												{copy.storyboardStep.deleteReference}
											</Button>
										</div>
									))}
								</div>
							)}

							{canUploadMore ? (
								<UploadDropzone
									onFiles={(files) => {
										const file = files.item(0);
										if (!file) return;
										void onUploadReferenceImage(character.id, file);
									}}
									accept="image/jpeg,image/png,image/webp"
									multiple={false}
									loading={isUploading}
									title={copy.storyboardStep.uploadTitle}
									description={copy.storyboardStep.uploadDescription}
								/>
							) : (
								<Typography variant="xs" color="muted">
									{copy.storyboardStep.maxReached}
								</Typography>
							)}
						</div>
					);
				})}
			</div>
		</section>
	);
}
