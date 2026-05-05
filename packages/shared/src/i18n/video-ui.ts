import type {
	SceneDurationOption,
	SceneStatus,
	TargetDurationOption,
	VideoAudioMode,
	VideoCategory,
	VideoCharacter,
	VideoTemplate,
	VideoVisualStyle,
} from "../types/video.js";
import type { AppLanguage } from "./web.js";

type OptionCopy = {
	label: string;
	description: string;
};

type TemplateCopy = OptionCopy & {
	example: string;
};

export type VideoUiCopy = {
	steps: readonly string[];
	page: {
		newProjectTitle: string;
		newProjectSubtitle: string;
		createDraft: string;
		creatingDraft: string;
		generateScenes: string;
		generatingScenes: string;
		productionSettingsTitle: string;
		productionSettingsSubtitle: string;
		productionSettingsReviewSubtitle: string;
		openProductionSettings: string;
		updateStoryboardFromSettings: string;
		updatingStoryboardFromSettings: string;
		saveProductionSettings: string;
		savingProductionSettings: string;
		editBriefTitle: string;
		editBriefReviewSubtitle: string;
		editBriefRegenerateSubtitle: string;
		regenerateScenes: string;
		regeneratingScenes: string;
		returnToCurrentStep: string;
		draftModeNotice: (stepTitle: string) => string;
		loadProjectError: string;
		cancellationPending: string;
		stepMeta: {
			scenesAndVoices: string;
			scenesOnly: string;
			scenesAndVoicesSubtitle: string;
			scenesOnlySubtitle: string;
			imagesReady: string;
			generatingImages: string;
			preparingImages: string;
			imagesGenerated: (ready: number, total: number) => string;
			videosReady: string;
			generatingVideos: string;
			videosGenerated: (ready: number, total: number) => string;
			assemblyDone: string;
			assemblyReady: string;
			assemblyInProgress: string;
			assemblyFailed: string;
			assemblyReadySubtitle: string;
			finalVideoAvailable: string;
			assemblingScenes: string;
			assemblyFailedSubtitle: string;
			videoReady: string;
		};
		toasts: {
			generateVoiceError: string;
			generateMissingVoicesError: string;
			decomposeError: string;
			generateMissingImagesError: string;
			cancelImagesSuccess: string;
			generateMissingVideosError: string;
			cancelVideosSuccess: string;
			cancelGenerationSuccess: string;
			cancelGenerationError: string;
			startAssemblyError: string;
			retryAssemblyError: string;
			saveScenesError: string;
		};
	};
	stepper: {
		completed: string;
		current: string;
		upcoming: string;
		unlockedAfterReturn: string;
	};
	favoriteButton: { add: string; remove: string };
	sceneStatus: Record<SceneStatus, string>;
	sceneItemHeader: { scenePrefix: string };
	scenePreview: {
		sceneLabelPrefix: string;
		viewVideo: string;
		viewImage: string;
		viewClip: string;
		previewTitlePrefix: string;
		mediaPreview: string;
	};
	sceneCard: {
		regenerateImageError: string;
		regenerateVideoError: string;
		regenerateImage: string;
		regenerateVideo: string;
		downloadImage: string;
		downloadVideo: string;
		downloadError: string;
	};
	sceneGenerationCard: {
		regenerateImage: string;
		generateImage: string;
		regenerateVideo: string;
		generateVideo: string;
		copyPrompt: string;
		copyPromptSuccess: string;
		copyPromptError: string;
		imageMissing: string;
		videoMissing: string;
		imageNeedsRefresh: string;
		videoNeedsRefresh: string;
		generateImageFirstError: string;
		refreshImageFirstError: string;
		imageGenerateError: string;
		videoGenerateError: string;
		imagePromptLabel: string;
		videoPromptLabel: string;
		imagePromptPlaceholder: string;
		videoPromptPlaceholder: string;
		moreActions: string;
		uploadImage: string;
		uploadVideo: string;
		uploadImageHint: string;
		uploadVideoHint: string;
		uploadImageError: string;
		uploadVideoError: string;
		downloadLastFrame: string;
		downloadLastFrameError: string;
		narrationLabel: string;
		downloadImage: string;
		downloadVideo: string;
	};
	sceneEditor: {
		scriptValidation: string;
		sceneReview: string;
		narrationPlaceholder: string;
		sceneDescriptionPlaceholder: string;
		noVoiceHelper: string;
		stopListening: string;
		listenVoice: string;
		generating: string;
		generateVoice: string;
		voiceNeedsRefresh: string;
		cancel: string;
		generatedVoiceHint: string;
		downloadAudio: string;
		narrationLimitHint: (
			maxCharacters: number,
			duration: SceneDurationOption,
		) => string;
		narrationCharactersRemaining: (
			remainingCharacters: number,
			maxCharacters: number,
		) => string;
		narrationTooLong: (characterCount: number, maxCharacters: number) => string;
	};
	storyboardStep: {
		title: string;
		subtitle: string;
		sceneLabel: (order: number) => string;
		briefLabel: string;
		briefPlaceholder: string;
		durationLabel: string;
		addScene: string;
		addSceneHint: string;
		removeScene: string;
		moveSceneUp: string;
		moveSceneDown: string;
		backToBrief: string;
		continue: string;
		totalDuration: (current: number, target: number) => string;
		durationOk: string;
		durationTooShort: (seconds: number) => string;
		durationTooLong: (seconds: number) => string;
		durationAdjustmentHint: (
			seconds: number,
			sceneNumber: number,
			direction: "add" | "remove",
		) => string;
		autoAdjustDuration: string;
		emptyScene: string;
		charactersTitle: string;
		charactersSubtitle: string;
		rolePrefix: string;
		referenceCount: (count: number, max: number) => string;
		uploadTitle: string;
		uploadDescription: string;
		noReferences: string;
		deleteReference: string;
		maxReached: string;
		uploadSuccess: string;
		uploadError: string;
		deleteSuccess: string;
		deleteError: string;
	};
	videoSetup: {
		categoryLabel: string;
		categoryHelp: string;
		typeLabel: string;
		typeHelp: string;
		typeHelperText: string;
		ideaLabel: string;
		copyPrompt: string;
		copyPromptSuccess: string;
		copyPromptError: string;
		sensitivePromptError: string;
		sensitivePromptHint: string;
		promptCharacterCount: (
			characterCount: number,
			maxCharacters: number,
		) => string;
		promptMinLength: (minCharacters: number) => string;
		promptCharactersRemaining: (remainingCharacters: number) => string;
		ambienceLabel: string;
		ambienceOptional: string;
		ambienceLibraryHelperCollapsed: string;
		ambienceLibraryHelperExpanded: string;
		hideLibrary: string;
		showAllAmbiences: string;
		searchAmbience: string;
		noAmbienceTitle: string;
		noAmbienceDescription: string;
		noPlayer: string;
		selected: string;
		choose: string;
		suggested: string;
		listening: string;
		preview: string;
		noRecommendation: string;
		noSearchResultPrefix: string;
		customTracksTitle: string;
		customTracksDescription: string;
		customTracksEmpty: string;
		customTracksManageCta: string;
		customTrackBadge: string;
		customTrackChoose: string;
		customTrackSelected: string;
		imageStyleLabel: string;
		imageStyleHelp: string;
		audioModeLabel: string;
		voiceGenderLabel: string;
		voiceGenderHelp: string;
		voiceGenderFemale: string;
		voiceGenderFemaleDescription: string;
		voiceGenderMale: string;
		voiceGenderMaleDescription: string;
		keepSourceAudioLabel: string;
		keepSourceAudioHelp: string;
		keepSourceAudioEnabled: string;
		keepSourceAudioEnabledDescription: string;
		keepSourceAudioDisabled: string;
		keepSourceAudioDisabledDescription: string;
		characterLabel: string;
		narrationSectionBadge: string;
		narrationSectionDescription: string;
		voiceLanguageLabel: string;
		outputLanguagesLabel: string;
		sourceLanguageHint: (language: string) => string;
		subtitlesLabel: string;
		subtitlesSaved: string;
		subtitlesEnabled: string;
		subtitlesEnabledDescription: string;
		subtitlesDisabled: string;
		subtitlesDisabledDescription: string;
		qualityLabel: string;
		qualityHelp: string;
		qualityLow: string;
		qualityLowDescription: string;
		qualityHigh: string;
		qualityHighDescription: string;
		targetDurationLabel: string;
		targetDurationHelp: string;
		recommendedDurationBadge: string;
		recommendedDurationLabel: (duration: TargetDurationOption) => string;
		recommendedDurationReasonQuick: string;
		recommendedDurationReasonBalanced: string;
		recommendedDurationReasonDense: string;
		recommendedDurationReasonVisual: string;
		recommendedDurationReasonAtmospheric: string;
		applyRecommendedDuration: string;
		creditLabel: string;
		promptPlaceholders: Record<
			Exclude<VideoVisualStyle, "readable" | "cinematic" | "dream" | "surreal">,
			string
		>;
		languageOptions: Record<"fr" | "en", string>;
		categories: Record<VideoCategory, OptionCopy>;
		visualStyles: Record<
			Exclude<VideoVisualStyle, "readable" | "cinematic" | "dream" | "surreal">,
			OptionCopy
		>;
		templates: Record<VideoTemplate, TemplateCopy>;
		audioModes: Record<VideoAudioMode, OptionCopy>;
		characters: Record<VideoCharacter, OptionCopy>;
		subcategories: Record<string, OptionCopy>;
		ambienceDescriptions: Record<string, string>;
	};
	videoStepFooter: { back: string };
	imagesStep: {
		generatePending: (count: number) => string;
		notice: string;
		staleNotice: (count: number) => string;
		progress: (ready: number, total: number, active: number) => string;
		readyNotice: string;
		errorNotice: (count: number) => string;
		resumeCurrentStep: string;
		cancel: string;
		continue: string;
	};
	videosStep: {
		generate: string;
		regenerate: string;
		generatePending: (count: number) => string;
		notice: string;
		staleNotice: (count: number) => string;
		progress: (ready: number, total: number, active: number) => string;
		readyNotice: string;
		resumeCurrentStep: string;
		cancel: string;
		continue: string;
	};
	voicesStep: {
		noNarrationNotice: string;
		noNarrationWithSubtitlesNotice: string;
		noNarrationPendingNotice: (count: number) => string;
		narrationTooLongNotice: (count: number) => string;
		generateMissing: (count: number) => string;
		waitingNotice: string;
		readyNotice: string;
		addScene: string;
		removeScene: string;
		minimumScenesNotice: string;
		resumeCurrentStep: string;
		cancel: string;
		continue: string;
	};
	assemblyStep: {
		readyTitle: string;
		readyDescription: string;
		readyWithExistingVideoDescription: string;
		inProgress: string;
		doneTitle: string;
		doneDescription: string;
		start: string;
		failedTitle: string;
		failedDescription: string;
		retry: string;
		retrying: string;
		debugRetry: string;
		openVideo: string;
	};
	finalVideoStep: {
		readyTitle: string;
		readySubtitle: string;
		newVideo: string;
		share: string;
		sharing: string;
		shareCopiedCountdown: (seconds: number) => string;
		shareCopied: string;
		shareUnavailable: string;
		shareTitle: string;
		shareDescription: string;
		youtubeDescriptionTitle: string;
		youtubeDescriptionSubtitle: string;
		copyYoutubeDescription: string;
		youtubeDescriptionCopied: string;
		youtubeDescriptionCopyError: string;
		hashtagsTitle: string;
		hashtagsSubtitle: string;
		copyHashtags: string;
		hashtagsCopied: string;
		hashtagsCopyError: string;
		download: string;
		regenerateVideo: string;
		assemblyFailed: string;
		assemblyFailedDescription: string;
		assembling: string;
		assemblyPreparing: string;
		assemblyPreparingDescription: string;
		retryAssembly: string;
		versionsTitle: string;
		latestVersion: string;
		versionLabel: (version: number) => string;
		draftWarning: string;
		draftWarningDescription: string;
		openHistory: string;
		assemblyStagePreparing: string;
		assemblyStageStitching: string;
		assemblyStageAudio: string;
		assemblyStageSubtitles: string;
	};
};

const fr: VideoUiCopy = {
	steps: ["Setup", "Storyboard", "Scènes", "Finale"],
	page: {
		newProjectTitle: "Nouveau projet",
		newProjectSubtitle:
			"Décris ton idée, Framly détecte automatiquement le format et la direction visuelle.",
		createDraft: "Continuer",
		creatingDraft: "Analyse du brief...",
		generateScenes: "Créer le storyboard",
		generatingScenes: "Création du storyboard...",
		productionSettingsTitle: "Réglages de production",
		productionSettingsSubtitle:
			"Affinons la narration, la durée et l'ambiance avant de générer le storyboard.",
		productionSettingsReviewSubtitle:
			"Modifie les réglages avancés de ce projet. Selon les champs changés, seules les étapes concernées devront être régénérées.",
		openProductionSettings: "Réglages de production",
		updateStoryboardFromSettings: "Mettre à jour le storyboard",
		updatingStoryboardFromSettings: "Mise à jour du storyboard...",
		saveProductionSettings: "Enregistrer les réglages",
		savingProductionSettings: "Enregistrement...",
		editBriefTitle: "Brief du projet",
		editBriefReviewSubtitle:
			"Voici le brief de départ de ce projet. Tu consultes le prompt initial sans changer l'étape en cours.",
		editBriefRegenerateSubtitle:
			"Régénère les scènes sur ce même projet, sans créer une nouvelle vidéo.",
		regenerateScenes: "Régénérer les scènes",
		regeneratingScenes: "Génération des scènes...",
		returnToCurrentStep: "Continuer",
		draftModeNotice: (stepTitle) =>
			`Modifications en brouillon. La prochaine étape à réappliquer est : ${stepTitle}.`,
		loadProjectError: "Impossible de charger le projet",
		cancellationPending:
			"Annulation en cours. On termine proprement ce qui est déjà parti.",
		stepMeta: {
			scenesAndVoices: "Scènes et voix",
			scenesOnly: "Scènes",
			scenesAndVoicesSubtitle:
				"Valide chaque scène avec sa voix avant de lancer les images.",
			scenesOnlySubtitle: "Relis les scènes puis lance directement les images.",
			imagesReady: "Images prêtes",
			generatingImages: "Génération des images...",
			preparingImages: "Préparation des images...",
			imagesGenerated: (ready, total) => `${ready}/${total} images générées`,
			videosReady: "Vidéos prêtes",
			generatingVideos: "Génération des vidéos...",
			videosGenerated: (ready, total) => `${ready}/${total} vidéos prêtes`,
			assemblyDone: "Assemblage terminé",
			assemblyReady: "Prêt pour l'assemblage",
			assemblyInProgress: "Assemblage en cours...",
			assemblyFailed: "Assemblage échoué",
			assemblyReadySubtitle:
				"Toutes les scènes vidéo sont prêtes. Lance l'assemblage final.",
			finalVideoAvailable: "La vidéo finale est disponible.",
			assemblingScenes: "On assemble tes scènes en une vidéo finale.",
			assemblyFailedSubtitle:
				"L'assemblage a échoué. Vérifie l'erreur et relance une tentative.",
			videoReady: "Vidéo prête",
		},
		toasts: {
			generateVoiceError: "Impossible de generer cette voix.",
			generateMissingVoicesError: "Impossible de generer les voix manquantes.",
			decomposeError:
				"Impossible de générer des scènes assez claires pour ce storyboard.",
			generateMissingImagesError:
				"Impossible de generer toutes les images manquantes.",
			cancelImagesSuccess:
				"Generation des images annulee apres la scene en cours.",
			generateMissingVideosError:
				"Impossible de generer toutes les videos manquantes.",
			cancelVideosSuccess:
				"Generation des videos annulee apres la scene en cours.",
			cancelGenerationSuccess:
				"Annulation demandee. On stoppe la generation proprement.",
			cancelGenerationError: "Impossible d'annuler la generation.",
			startAssemblyError: "Impossible de lancer l'assemblage.",
			retryAssemblyError: "Impossible de relancer l'assemblage.",
			saveScenesError: "Impossible de sauvegarder les scènes.",
		},
	},
	stepper: {
		completed: "Complété",
		current: "En cours",
		upcoming: "À venir",
		unlockedAfterReturn: "À reprendre",
	},
	favoriteButton: {
		add: "Ajouter aux favoris",
		remove: "Retirer des favoris",
	},
	sceneStatus: {
		pending: "En attente",
		generating_audio: "Voix en cours...",
		generating_image: "Image en cours...",
		generating_video: "Vidéo en cours...",
		done: "Prête",
		error: "Erreur",
	},
	sceneItemHeader: { scenePrefix: "Scène" },
	scenePreview: {
		sceneLabelPrefix: "Scène",
		viewVideo: "Voir la vidéo",
		viewImage: "Voir l'image",
		viewClip: "Voir le clip",
		previewTitlePrefix: "Aperçu :",
		mediaPreview: "Aperçu média",
	},
	sceneCard: {
		regenerateImageError: "Impossible de régénérer l'image.",
		regenerateVideoError: "Impossible de régénérer la vidéo.",
		regenerateImage: "Régénérer l'image",
		regenerateVideo: "Régénérer la vidéo",
		downloadImage: "Télécharger l'image",
		downloadVideo: "Télécharger la vidéo",
		downloadError: "Impossible de télécharger ce média.",
	},
	sceneGenerationCard: {
		regenerateImage: "Régénérer l'image",
		generateImage: "Générer l'image",
		regenerateVideo: "Régénérer la vidéo",
		generateVideo: "Générer la vidéo",
		copyPrompt: "Copier le prompt",
		copyPromptSuccess: "Prompt copié.",
		copyPromptError: "Impossible de copier le prompt.",
		imageMissing: "Image non générée",
		videoMissing: "Vidéo non générée",
		imageNeedsRefresh: "Image à mettre à jour",
		videoNeedsRefresh: "Vidéo à mettre à jour",
		generateImageFirstError: "Génère d'abord l'image de cette scène.",
		refreshImageFirstError:
			"Régénère d'abord une image à jour pour cette scène avant de lancer la vidéo.",
		imageGenerateError: "Impossible de générer cette image.",
		videoGenerateError: "Impossible de générer cette vidéo.",
		imagePromptLabel: "Prompt image",
		videoPromptLabel: "Prompt video",
		imagePromptPlaceholder: "Décris l'image à générer...",
		videoPromptPlaceholder: "Décris l'animation à générer...",
		moreActions: "Plus d'actions",
		uploadImage: "Importer une image",
		uploadVideo: "Importer une vidéo",
		uploadImageHint: "JPEG, PNG ou WebP. Le fichier sera stocké dans Supabase.",
		uploadVideoHint: "MP4, MOV ou WebM. Le fichier sera stocké dans Supabase.",
		uploadImageError: "Impossible d'importer cette image.",
		uploadVideoError: "Impossible d'importer cette vidéo.",
		downloadLastFrame: "Utiliser la dernière frame",
		downloadLastFrameError:
			"Impossible d'utiliser la dernière frame de la vidéo précédente.",
		narrationLabel: "Narration",
		downloadImage: "Télécharger l'image",
		downloadVideo: "Télécharger la vidéo",
	},
	sceneEditor: {
		scriptValidation: "Validation du script",
		sceneReview: "Relecture de la scène",
		narrationPlaceholder: "Texte de narration...",
		sceneDescriptionPlaceholder: "Description de la scène...",
		noVoiceHelper:
			"Cette scène n'aura pas de voix off. Tu peux ajuster le texte et la durée avant de lancer les images.",
		stopListening: "Arrêter l'écoute",
		listenVoice: "Écouter la voix",
		generating: "Génération...",
		generateVoice: "Générer la voix",
		voiceNeedsRefresh: "Narration à mettre à jour",
		cancel: "Annuler",
		generatedVoiceHint:
			"Clique sur le bouton audio à gauche pour écouter la voix générée.",
		downloadAudio: "Télécharger l'audio",
		narrationLimitHint: (maxCharacters, duration) =>
			`${maxCharacters} caractères max estimés pour ${duration}s.`,
		narrationCharactersRemaining: (remainingCharacters, maxCharacters) =>
			`${remainingCharacters} caractères restants sur ${maxCharacters}.`,
		narrationTooLong: (characterCount, maxCharacters) =>
			`Texte trop long: ${characterCount} caractères pour ${maxCharacters} max.`,
	},
	storyboardStep: {
		title: "Storyboard",
		subtitle:
			"Verrouille les beats avant de générer la narration, les images et les vidéos.",
		sceneLabel: (order) => `Scène ${order}`,
		briefLabel: "Beat de scène",
		briefPlaceholder:
			"Décris ce qu'on voit, ce qui change et l'émotion à préserver...",
		durationLabel: "Durée",
		addScene: "Ajouter une scène",
		addSceneHint: "Crée un nouveau beat et rééquilibre la durée si besoin.",
		removeScene: "Supprimer",
		moveSceneUp: "Monter la scène",
		moveSceneDown: "Descendre la scène",
		backToBrief: "Modifier le brief",
		continue: "Continuer",
		totalDuration: (current, target) => `${current}/${target}s`,
		durationOk: "Durée cohérente",
		durationTooShort: (seconds) => `Il manque ${seconds}s`,
		durationTooLong: (seconds) => `${seconds}s en trop`,
		durationAdjustmentHint: (seconds, sceneNumber, direction) =>
			direction === "add"
				? `Il manque ${seconds}s. Ajoute-les à la scène ${sceneNumber}, ou laisse Framly l'ajuster automatiquement.`
				: `Il y a ${seconds}s de trop. Retire-les de la scène ${sceneNumber}, ou laisse Framly l'ajuster automatiquement.`,
		autoAdjustDuration: "Auto-ajuster",
		emptyScene: "Chaque scène doit contenir un beat clair.",
		charactersTitle: "Personnages récurrents",
		charactersSubtitle:
			"Ajoute 1 à 3 photos de référence sur chaque personnage détecté pour garder une identité stable pendant la génération d'images.",
		rolePrefix: "Rôle",
		referenceCount: (count, max) =>
			`${count}/${max} référence${max > 1 ? "s" : ""}`,
		uploadTitle: "Ajouter une photo de référence",
		uploadDescription:
			"JPG, PNG ou WEBP. Portrait, selfie ou photo claire du personnage.",
		noReferences:
			"Aucune photo de référence pour l'instant. Framly utilisera seulement la description détectée.",
		deleteReference: "Supprimer",
		maxReached: "Maximum atteint pour ce personnage.",
		uploadSuccess: "Photo de référence ajoutée.",
		uploadError: "Impossible d'ajouter cette photo de référence.",
		deleteSuccess: "Photo de référence supprimée.",
		deleteError: "Impossible de supprimer cette photo de référence.",
	},
	videoSetup: {
		categoryLabel: "Catégorie",
		categoryHelp: "Choisis la famille éditoriale de la vidéo.",
		typeLabel: "Type",
		typeHelp:
			"Choisis le traitement principal à l'intérieur de cette catégorie.",
		typeHelperText:
			"Choisis d'abord une catégorie puis un type pour afficher la suite des réglages.",
		ideaLabel: "Ton idée",
		copyPrompt: "Copier le brief",
		copyPromptSuccess: "Brief copié.",
		copyPromptError: "Impossible de copier le brief.",
		sensitivePromptError:
			"Ce brief contient du contenu sensible que Framly ne peut pas générer.",
		sensitivePromptHint:
			"Retire les demandes sexuelles explicites, la violence graphique, l'automutilation ou tout contenu sexuel impliquant des mineurs.",
		promptCharacterCount: (characterCount, maxCharacters) =>
			`${characterCount}/${maxCharacters}`,
		promptMinLength: (minCharacters) =>
			`Ajoute un peu de matière: au moins ${minCharacters} caractères pour lancer la génération.`,
		promptCharactersRemaining: (remainingCharacters) =>
			`Encore ${remainingCharacters} caractère${remainingCharacters > 1 ? "s" : ""} pour débloquer la génération.`,
		ambienceLabel: "Ambiance musicale",
		ambienceOptional:
			"Optionnelle, choisie avant génération puis réutilisée à l'assemblage",
		ambienceLibraryHelperCollapsed:
			"On affiche d'abord les recommandations les plus proches du type choisi.",
		ambienceLibraryHelperExpanded:
			"Explore toute la bibliothèque ou filtre par humeur, tag ou nom.",
		hideLibrary: "Masquer la bibliothèque",
		showAllAmbiences: "Voir toutes les ambiances",
		searchAmbience: "Rechercher une ambiance, un tag, une humeur...",
		noAmbienceTitle: "Aucune ambiance",
		noAmbienceDescription: "Vidéo sans musique pour garder un rendu plus sec.",
		noPlayer: "Aucun aperçu",
		selected: "Sélectionné",
		choose: "Choisir",
		suggested: "Suggéré",
		listening: "Lecture...",
		preview: "Aperçu",
		noRecommendation:
			"Aucune recommandation claire pour l'instant. Ouvre la bibliothèque pour parcourir toutes les ambiances.",
		noSearchResultPrefix: "Aucune ambiance ne correspond à",
		customTracksTitle: "Mes musiques",
		customTracksDescription:
			"Choisis une musique uploadée depuis les paramètres du compte.",
		customTracksEmpty: "Aucune musique perso disponible pour le moment.",
		customTracksManageCta: "Gérer mes musiques",
		customTrackBadge: "Perso",
		customTrackChoose: "Choisir cette musique",
		customTrackSelected: "Musique perso sélectionnée",
		imageStyleLabel: "Style d'image",
		imageStyleHelp: "Change uniquement le rendu visuel global de l'image.",
		audioModeLabel: "Mode audio",
		voiceGenderLabel: "Voix",
		voiceGenderHelp: "Choisis le timbre principal de la voix off générée.",
		voiceGenderFemale: "Féminine",
		voiceGenderFemaleDescription:
			"Utilise une voix plus féminine sur les providers audio compatibles.",
		voiceGenderMale: "Masculine",
		voiceGenderMaleDescription:
			"Utilise une voix plus masculine sur les providers audio compatibles.",
		keepSourceAudioLabel: "Son du clip",
		keepSourceAudioHelp: "Sans narration. Garde le son du clip s'il existe.",
		keepSourceAudioEnabled: "Conserver si disponible",
		keepSourceAudioEnabledDescription:
			"Garde le son natif des clips quand il existe. Sinon, l'ambiance reste utilisée comme fallback.",
		keepSourceAudioDisabled: "Toujours couper",
		keepSourceAudioDisabledDescription:
			"Ignore le son natif des clips et garde un rendu piloté seulement par l'ambiance.",
		characterLabel: "Personnage central",
		narrationSectionBadge: "Lié à la narration",
		narrationSectionDescription:
			"Ces champs apparaissent uniquement quand la narration est active.",
		voiceLanguageLabel: "Langue de la narration et des sous-titres",
		outputLanguagesLabel: "Langues des vidéos finales",
		sourceLanguageHint: (language) => `Narration source : ${language}`,
		subtitlesLabel: "Sous-titres",
		subtitlesSaved: "Option sauvegardée sur la vidéo",
		subtitlesEnabled: "Activés",
		subtitlesEnabledDescription:
			"Prépare des sous-titres synchronisés dans le pipeline.",
		subtitlesDisabled: "Désactivés",
		subtitlesDisabledDescription: "Génère la vidéo sans couche de sous-titres.",
		qualityLabel: "Qualité de génération",
		qualityHelp: "Low quality est le mode par défaut pour itérer vite.",
		qualityLow: "Low quality",
		qualityLowDescription:
			"Moins coûteux et plus rapide pour tester une idée ou un storyboard.",
		qualityHigh: "High quality",
		qualityHighDescription:
			"Modèles plus qualitatifs pour un rendu final plus soigné.",
		targetDurationLabel: "Durée cible",
		targetDurationHelp: "· pense TikTok/Reels : 15 à 60 secondes",
		recommendedDurationBadge: "Recommandé",
		recommendedDurationLabel: (duration) => `Durée conseillée : ${duration}s`,
		recommendedDurationReasonQuick:
			"Concept direct et très hooké: un format court garde plus d'impact.",
		recommendedDurationReasonBalanced:
			"Bon format par défaut pour laisser respirer l'idée sans ralentir le rythme.",
		recommendedDurationReasonDense:
			"Le concept semble plus dense ou plus narratif: un format plus long aidera à mieux l'exploiter.",
		recommendedDurationReasonVisual:
			"Ce type fonctionne mieux avec une progression visuelle lisible et plusieurs beats de transformation.",
		recommendedDurationReasonAtmospheric:
			"Ce type gagne souvent à avoir un peu plus d'espace pour installer l'ambiance et la montée.",
		applyRecommendedDuration: "Appliquer",
		creditLabel: "5 crédits",
		promptPlaceholders: {
			none: "Ex : Explique pourquoi la chute de Rome a changé le monde en 60 secondes...",
			historical:
				"Ex : Explique-moi les raisons de la chute de l'Empire romain",
			science:
				"Ex : Explique ce qu'il se passe dans le corps après 48 h sans dormir",
			documentary: "Ex : Pourquoi certaines villes résistent mieux aux séismes",
			construction:
				"Ex : Construction d'une piscine enterrée à partir d'un terrain plat",
			before_after: "Ex : Avant / après rénovation complète d'un vieux salon",
			restoration: "Ex : Restauration d'une vieille voiture abandonnée",
			makeover:
				"Ex : Transformation d'une petite salle de bain en style luxe minimal",
			what_if: "Ex : Et si Paris était sous l'eau ?",
			mashup: "Ex : Un squelette débarque en Égypte antique avec un Glock",
			absurd: "Ex : Napoléon essaye de survivre dans un studio parisien",
			body: "Ex : Ce qu'on ressent quand on n'a pas mangé pendant 3 mois",
			mental: "Ex : La sensation d'être seul trop longtemps",
			pov: "Ex : POV tu te réveilles dans une école vide à 5 h du matin",
			dreamcore: "Ex : Piscine vide, escalier impossible",
			liminal: "Ex : Couloir d'hôtel sans fin",
			weirdcore: "Ex : Salle de classe avec panneaux absurdes",
			analog_horror: "Ex : Cassette VHS maudite retrouvée",
			archive_vhs: "Ex : Vidéo retrouvée dans un vieux centre commercial",
			ps2: "Ex : Niveau PS2 oublié dans le brouillard",
			disposable_film: "Ex : Photos flash d'une nuit étrange",
			street_interview: "Ex : Un inconnu raconte la leçon qui a changé sa vie",
			editorial: "Ex : Silhouette chic dans une station-service vide",
			tutorial: "Ex : Un golden retriever prépare des pâtes carbonara",
		},
		languageOptions: { fr: "Français", en: "English" },
		categories: {
			knowledge: {
				label: "Comprendre",
				description:
					"Histoire, science, documentaire, mécanismes et explications concrètes",
			},
			transformation: {
				label: "Transformation",
				description:
					"Build, rénovation, restauration, makeover, progression visuelle nette",
			},
			speculative: {
				label: "Réalité détournée",
				description:
					"What if, collision d'univers, contradiction absurde, monde dévié",
			},
			embodied: {
				label: "Immersion",
				description:
					"Corps, mental, POV, sensation vécue ou perception de l'intérieur",
			},
			atmospheric: {
				label: "Ambiance",
				description:
					"Dreamcore, liminal, analog horror, VHS, PS2, image d'atmosphère forte",
			},
			interview: {
				label: "Interview",
				description:
					"Témoignage, leçon de vie, micro-trottoir, voix native et image unique",
			},
		},
		visualStyles: {
			none: {
				label: "Explainer",
				description:
					"Base polyvalente, claire, utile quand le sujet prime sur l'esthétique",
			},
			historical: {
				label: "Historique",
				description:
					"Reconstitution, institutions, bataille, époque rendue concrète",
			},
			science: {
				label: "Science",
				description:
					"Mécanisme visible, chaîne de cause à effet, pédagogie forte",
			},
			documentary: {
				label: "Documentaire",
				description: "Réel, preuve, observation, geste, matière, cas concret",
			},
			construction: {
				label: "Construction",
				description: "Chantier, build, outils, progression spatiale lisible",
			},
			before_after: {
				label: "Rénovation",
				description:
					"Pièce, cuisine, salle de bain ou façade remise à neuf, avec payoff clair",
			},
			restoration: {
				label: "Restauration",
				description:
					"Réparation, usure, matière, détail tactile, remise en état",
			},
			makeover: {
				label: "Makeover",
				description: "Upgrade premium, stylisme, décor ou espace transformé",
			},
			what_if: {
				label: "What If",
				description: "Réalité divergente, monde alternatif, hook viral",
			},
			mashup: {
				label: "Mashup",
				description: "Collision lisible entre deux univers, codes ou époques",
			},
			absurd: {
				label: "Absurde",
				description: "Contradiction visuelle nette, gag deadpan, viral court",
			},
			body: {
				label: "Corps",
				description:
					"Symptôme, fatigue, survie, détérioration ou signal physique",
			},
			mental: {
				label: "Mental",
				description:
					"Perception, boucle mentale, glissement émotionnel ou cognitif",
			},
			pov: {
				label: "POV",
				description:
					"Expérience vécue, métier, routine ou situation en immersion directe",
			},
			dreamcore: {
				label: "Dreamcore",
				description:
					"Nostalgie douce, lieux d'enfance, vide étrange, flottement",
			},
			liminal: {
				label: "Liminal",
				description:
					"Architecture de transition, poolrooms, vide fluorescent, malaise calme",
			},
			weirdcore: {
				label: "Weirdcore",
				description:
					"Logique cassée, signalétique absurde, chaos symbolique lisible",
			},
			analog_horror: {
				label: "Analog Horror",
				description:
					"Menace retrouvée, emergency broadcast, preuve sale, tension",
			},
			archive_vhs: {
				label: "Archive / VHS",
				description:
					"Document retrouvé, training tape, reportage dégradé, preuve",
			},
			ps2: {
				label: "PS2",
				description:
					"Low-poly, niveau perdu, brouillard numérique, nostalgie jeu 2000s",
			},
			disposable_film: {
				label: "Disposable Film",
				description:
					"Flash brut, nuit vécue, grain, souvenir imparfait et spontané",
			},
			street_interview: {
				label: "Street interview",
				description:
					"Voix source, témoignage brut, sous-titres forts, image répétée",
			},
			editorial: {
				label: "Editorial",
				description:
					"Image de mode ou de produit très dirigée, pose nette, lumière sculptée",
			},
			tutorial: {
				label: "Tutoriel",
				description:
					"Recette, technique, DIY — caméra fixe sur l'espace de travail, étapes claires et apprentissage garanti",
			},
		},
		templates: {
			educatif: {
				label: "Animation 3D",
				description: "3D stylisee, formes lisibles, rendu propre et clair",
				example: "Explication visuelle, monde stylise, vulgarisation moderne",
			},
			cinema: {
				label: "Realiste",
				description: "Photorealiste, lumiere dramatique, rendu film",
				example: "Recit immersif, image credible, ambiance premium",
			},
			anime: {
				label: "Illustration 2D",
				description: "Illustration 2D dynamique, encrage net, rendu stylise",
				example: "Pop culture, action, affiche illustree, univers gaming",
			},
		},
		audioModes: {
			narration: {
				label: "Narration",
				description: "Voix off générée scène par scène",
			},
			none: {
				label: "Sans narration",
				description: "Pas de voix off, plus adapté aux vidéos visuelles",
			},
		},
		characters: {
			none: { label: "Aucun", description: "Visuel conceptuel" },
			everyman: { label: "Homme lambda", description: "Personnage moderne" },
			skeleton: { label: "Squelette", description: "Macabre & fun" },
			napoleon: { label: "Napoléon", description: "Historique" },
			samurai: { label: "Samouraï", description: "Action" },
			scientist: { label: "Scientifique", description: "Éducatif" },
			astronaut: { label: "Astronaute", description: "Futuriste" },
			knight: { label: "Chevalier", description: "Médiéval" },
		},
		subcategories: {
			auto: {
				label: "Auto",
				description: "Laisse Framly choisir le meilleur profil",
			},
			knowledge_direct: {
				label: "Explainer direct",
				description: "Explication claire, concrète, sans mise en scène lourde",
			},
			historical_reconstruction: {
				label: "Reconstitution",
				description:
					"Époque précise, scène incarnée, vraie sensation de reconstitution",
			},
			historical_power_shift: {
				label: "Pouvoir & bascule",
				description: "Institutions, chute, pouvoir, tournant historique",
			},
			historical_daily_life: {
				label: "Vie quotidienne",
				description: "Gestes, matières, corps, lieux et détails vécus",
			},
			historical_battle_turning_point: {
				label: "Bataille & tournant",
				description:
					"Choc militaire, commandement, rupture stratégique, conséquence visible",
			},
			historical_empire_decline: {
				label: "Déclin d'empire",
				description:
					"Frontières, institutions, fatigue du système, chute progressive",
			},
			science_body_mechanism: {
				label: "Mécanisme du corps",
				description: "Cause, réaction physique, effet visible à l'écran",
			},
			science_chain_reaction: {
				label: "Chaîne d'effets",
				description: "Une conséquence entraîne la suivante, beat après beat",
			},
			science_hidden_process: {
				label: "Processus invisible",
				description: "Rendre visible ce qui se passe hors-champ",
			},
			science_scale_comparison: {
				label: "Échelle & comparaison",
				description:
					"Comparer tailles, ordres de grandeur, vitesse ou intensité",
			},
			science_disaster_process: {
				label: "Processus catastrophe",
				description:
					"Chaîne de rupture, emballement, accident ou effondrement physique",
			},
			documentary_observation: {
				label: "Observation réelle",
				description: "Lieu, geste, preuve, détail concret, sans sur-style",
			},
			documentary_case_study: {
				label: "Cas concret",
				description: "Un exemple fort pour raconter le sujet",
			},
			documentary_material_process: {
				label: "Processus matière",
				description: "Outils, matière, étapes, transformation lisible",
			},
			documentary_hidden_labor: {
				label: "Travail invisible",
				description:
					"Main-d'œuvre, logistique, backstage, effort réel souvent caché",
			},
			build_ground_up: {
				label: "Construction neuve",
				description: "Partir du sol nu jusqu'à une vraie structure lisible",
			},
			build_pool_project: {
				label: "Projet piscine",
				description:
					"Terrassement, bassin, margelles, eau, reveal chantier très concret",
			},
			build_outdoor_feature: {
				label: "Aménagement extérieur",
				description:
					"Deck, terrasse, allée, jardin ou élément outdoor en progression",
			},
			build_structural_progress: {
				label: "Progression structurelle",
				description: "Murs, ossature, volumes, étapes de build très lisibles",
			},
			construction_build_progress: {
				label: "Progression chantier",
				description: "Étapes de build, matériaux, changement spatial clair",
			},
			construction_reveal: {
				label: "Reveal transformation",
				description: "Contraste fort entre état initial et résultat",
			},
			before_after_extreme_contrast: {
				label: "Avant / après extrême",
				description:
					"Écart visuel maximal entre le début et la fin, très shareable",
			},
			renovation_room_refresh: {
				label: "Rénovation pièce",
				description: "Une pièce passe d'usée ou datée à nette et cohérente",
			},
			renovation_kitchen_redesign: {
				label: "Rénovation cuisine",
				description:
					"Cuisine refaite avec matériaux, implantation et payoff très clairs",
			},
			renovation_bathroom_upgrade: {
				label: "Upgrade salle de bain",
				description:
					"Petite ou vieille salle de bain transformée en upgrade propre et lisible",
			},
			renovation_facade_refresh: {
				label: "Rafraîchissement façade",
				description:
					"Extérieur, façade ou devanture remis à niveau avec contraste fort",
			},
			restoration_material_repair: {
				label: "Réparation matière",
				description: "Usure, geste technique, détail tactile, remise en état",
			},
			restoration_furniture: {
				label: "Restauration meuble",
				description:
					"Bois, vernis, assemblage, meuble sauvé avec détail matière",
			},
			restoration_vehicle: {
				label: "Restauration véhicule",
				description: "Auto, moto, vélo ou pièce mécanique remise en état",
			},
			restoration_metalwork: {
				label: "Restauration métal",
				description:
					"Rouille, polissage, soudure, métal rendu de nouveau désirable",
			},
			restoration_object_detail: {
				label: "Restauration objet",
				description:
					"Petit objet, outil ou pièce avec progression tactile très lisible",
			},
			makeover_space_upgrade: {
				label: "Upgrade espace",
				description: "Transformation premium d'un lieu ou d'un sujet",
			},
			makeover_personal_style: {
				label: "Upgrade silhouette",
				description:
					"Style, attitude, image de soi, reveal personnel plus mode",
			},
			makeover_desk_setup: {
				label: "Setup upgrade",
				description:
					"Desk, studio, gaming ou workspace passé au niveau supérieur",
			},
			what_if_world_simulation: {
				label: "Monde alternatif",
				description: "Explorer les conséquences d'un monde changé",
			},
			what_if_historical_divergence: {
				label: "Divergence historique",
				description: "Et si un tournant du passé basculait autrement ?",
			},
			what_if_visual_punchline: {
				label: "Punchline visuelle",
				description: "Hook immédiat, payoff rapide, idée lisible d'un coup",
			},
			mashup_world_collision: {
				label: "Collision d'univers",
				description: "Deux mondes se télescopent dans la même image",
			},
			mashup_character_swap: {
				label: "Swap personnage",
				description:
					"Un personnage iconique déplacé dans le mauvais monde ou rôle",
			},
			absurd_grounded_gag: {
				label: "Gag absurde ancré",
				description:
					"Absurde compact, lisible, basé sur une vraie contradiction",
			},
			absurd_deadpan_escalation: {
				label: "Escalade deadpan",
				description:
					"Le non-sens s'aggrave scène après scène sans perdre son sérieux",
			},
			body_visible_symptom: {
				label: "Symptôme visible",
				description: "Le corps montre tout de suite ce qui ne va pas",
			},
			body_survival_breakdown: {
				label: "Dégradation survie",
				description: "Fatigue, faim, manque, perte de contrôle progressive",
			},
			body_internal_deterioration: {
				label: "Dégradation interne",
				description:
					"Mécanisme interne, organes, détérioration peu visible rendue claire",
			},
			mental_perception_drift: {
				label: "Dérive mentale",
				description: "Perception, isolement, glissement émotionnel ou cognitif",
			},
			mental_loop_routine: {
				label: "Boucle mentale",
				description:
					"Routine répétée, enfermement perceptif, spirale comportementale",
			},
			pov_day_in_life: {
				label: "POV immersif",
				description: "Une expérience vécue en première personne, très directe",
			},
			pov_profession_experience: {
				label: "POV métier",
				description:
					"Voir une situation depuis le corps et les gestes d'un rôle précis",
			},
			pov_urbex_exploration: {
				label: "POV urbex",
				description:
					"Explorer un lieu abandonné en première personne, avec tension et découverte",
			},
			dreamcore_empty_drift: {
				label: "Dérive vide",
				description: "Espace vide, douceur étrange, montée nostalgique lente",
			},
			dreamcore_childhood_space: {
				label: "Enfance perdue",
				description:
					"Aire de jeu, salle d'attente, lieu enfantin devenu étrange",
			},
			liminal_architecture: {
				label: "Architecture liminale",
				description: "Couloirs, halls, escaliers, lieux de transition vides",
			},
			liminal_poolrooms: {
				label: "Poolrooms",
				description:
					"Eau calme, carrelage, vide fluorescent, espace impossible",
			},
			weirdcore_broken_logic: {
				label: "Logique cassée",
				description: "Objets, signes et règles faux mais cohérents",
			},
			weirdcore_symbolic_clutter: {
				label: "Clutter symbolique",
				description:
					"Accumulation d'objets, signes, formes enfantines et incohérences",
			},
			analog_horror_recovered_threat: {
				label: "Menace retrouvée",
				description: "Indice enregistré, anomalie, peur implicite, preuve sale",
			},
			analog_horror_emergency_broadcast: {
				label: "Emergency broadcast",
				description:
					"Alerte TV, consigne publique, bascule inquiétante et institutionnelle",
			},
			archive_vhs_found_document: {
				label: "Document retrouvé",
				description:
					"Archive, bande, preuve visuelle, crédibilité documentaire",
			},
			archive_vhs_training_tape: {
				label: "Training tape",
				description:
					"Vidéo d'instruction datée, corporate, éducative, un peu étrange",
			},
			ps2_forgotten_level: {
				label: "Niveau oublié",
				description: "Landmark low-poly, brouillard, sensation de level perdu",
			},
			ps2_boss_arena: {
				label: "Arène PS2",
				description:
					"Boss room, espace low-poly héroïque ou inquiétant, très jeu vidéo",
			},
			disposable_film_lived_memory: {
				label: "Souvenir vécu",
				description: "Moment brut, flash, vie réelle, mémoire imparfaite",
			},
			disposable_film_night_out: {
				label: "Nuit vécue",
				description: "Sortie, flash, mouvement, chaleur sociale, souvenir brut",
			},
			editorial_fashion_tableau: {
				label: "Tableau fashion",
				description: "Silhouette, lumière, pose, texture, image premium posée",
			},
			editorial_product_glamour: {
				label: "Glamour produit",
				description:
					"Objet, packaging, texture, désirabilité, campagne premium",
			},
		},
		ambienceDescriptions: {
			"limanal-voicemod": "Ambiance étrange, lente, presque vide",
			"bleach-slowed": "Triste, étiré, mélancolique",
			"swimming-flawed-mangoes": "Doux, introspectif, nocturne",
			"where-is-my-mind-slowed": "Planant, nostalgique, un peu flou",
			"idea-22": "Neutre, minimal, facile à poser en fond",
			"dramamine-flawed-mangoes": "Indie lent, flottant, sensible",
			"dont-stop-slowed": "Rythme doux, un peu rétro, plus vivant",
			"backrooms-lovely-bastards": "Bizarre, memecore, internet-core",
			"warm-nights-xori": "Lofi chaud, détendu, soir d'été",
			"temporex-numbers": "Intro loop propre, tension douce",
			"burning-memory": "Vintage, fragile, nostalgie lourde",
			"aquatic-ambience": "Sous-marin, calme, espace liquide",
			"7-weeks-3-days": "Intro lente, émotive, accroche rapide",
			babydoll: "Pop suave, séduisante, un peu nocturne",
			"happy-birthday-grimace":
				"Meme absurde, enfantin, volontairement bizarre",
			"hall-of-the-mountain-king":
				"Classique, montée en tension, très théâtral",
			"just-the-way-you-are": "Doux, romantique, avec une légère nostalgie pop",
			matadora: "Latino dramatique, nerveux, énergique",
			"montagem-supersonic": "Phonk ralenti, sombre, puissant",
			"lucifers-waltz": "Piano et violon sombres, menace élégante",
			"scheming-weasel": "Comique, malicieux, parfait pour un ton léger",
			schizophrenia: "Troublant, instable, très psychologique",
			"spongebob-background":
				"Cartoon léger, goofy, immédiatement reconnaissable",
			assumptions: "Cinématique, tendu, moderne, avec une montée nette",
			"rock-your-body": "Pop dansante, rétro, légère, feel-good",
			"stranger-things-kids": "Synth nostalgique, aventure ado, tension douce",
			"tiki-tiki": "Tropical ralenti, bizarre, dansant, un peu meme",
			"hi-temporex": "Intro moderne, tendue, propre, très trailer/edit",
			"still-life": "Calme, contemplatif, minimal, légèrement mélancolique",
			"experience-ludovico-einaudi":
				"Piano cinématique, émotif, montée progressive",
		},
	},
	videoStepFooter: { back: "Retour" },
	imagesStep: {
		generatePending: (count) =>
			`Générer les ${count} image${count > 1 ? "s" : ""} manquante${count > 1 ? "s" : ""} ou obsolète${count > 1 ? "s" : ""}`,
		notice:
			"Lance en un clic toutes les scènes encore manquantes ou obsolètes.",
		staleNotice: (count) =>
			`${count} image${count > 1 ? "s sont" : " est"} obsolète${count > 1 ? "s" : ""}. Regénère seulement ce qui doit être mis à jour.`,
		progress: (ready, total, active) =>
			`${ready} / ${total} images prêtes${active > 0 ? ` · ${active} en cours` : ""}`,
		readyNotice:
			"Regenerer seulement les images a corriger puis lance les videos.",
		errorNotice: (count) =>
			count === 1
				? "1 scène a échoué. Corrige son prompt puis relance-la."
				: `${count} scènes ont échoué. Corrige leurs prompts puis relance-les scène par scène.`,
		resumeCurrentStep: "Revenir à l'étape active",
		cancel: "Annuler",
		continue: "Continuer",
	},
	videosStep: {
		generate: "Générer la vidéo",
		regenerate: "Régénérer la vidéo",
		generatePending: (count) =>
			`Générer les ${count} vidéo${count > 1 ? "s" : ""} manquante${count > 1 ? "s" : ""} ou obsolète${count > 1 ? "s" : ""}`,
		notice:
			"Lance en un clic tous les clips encore manquants ou obsolètes avant la vidéo finale.",
		staleNotice: (count) =>
			`${count} vidéo${count > 1 ? "s sont" : " est"} obsolète${count > 1 ? "s" : ""}. Relance seulement les clips concernés avant l'assemblage.`,
		progress: (ready, total, active) =>
			`${ready} / ${total} vidéos prêtes${active > 0 ? ` · ${active} en cours` : ""}`,
		readyNotice: "Prévisualise les clips avant de lancer l'assemblage.",
		resumeCurrentStep: "Revenir à l'étape active",
		cancel: "Annuler",
		continue: "Continuer",
	},
	voicesStep: {
		noNarrationNotice:
			"Ce projet est en mode sans narration. Vérifie les scènes, puis passe directement aux images.",
		noNarrationWithSubtitlesNotice:
			"Ce projet est en mode sans narration, mais les sous-titres restent actifs. Vérifie le texte des scènes qui servira aux sous-titres, puis passe aux images.",
		noNarrationPendingNotice: (count) =>
			`${count} scene${count > 1 ? "s" : ""} doi${count > 1 ? "vent" : "t"} encore etre validee${count > 1 ? "s" : ""} avant de passer aux images.`,
		narrationTooLongNotice: (count) =>
			`${count} scène${count > 1 ? "s dépassent" : " dépasse"} la limite estimée pour leur durée.`,
		generateMissing: (count) => `Générer les ${count} voix manquantes`,
		waitingNotice:
			"La suite reste manuelle : on attend que toutes les voix soient prêtes avant de lancer les images.",
		readyNotice:
			"Toutes les voix sont valides. Tu peux lancer les images quand tu veux.",
		addScene: "Ajouter une scène",
		removeScene: "Supprimer la scène",
		minimumScenesNotice:
			"Garde au moins 2 scènes pour conserver un rythme cohérent.",
		resumeCurrentStep: "Revenir à l'étape active",
		cancel: "Annuler",
		continue: "Continuer",
	},
	assemblyStep: {
		readyTitle: "Prêt pour l'assemblage",
		readyDescription:
			"Toutes les vidéos de scène sont prêtes. Tu peux lancer l'assemblage final.",
		readyWithExistingVideoDescription:
			"Une ancienne version finale existe déjà. Relance l'assemblage pour y appliquer tes dernières modifications.",
		inProgress: "L'assemblage est en cours.",
		doneTitle: "Assemblage terminé",
		doneDescription:
			"La vidéo finale est prête, tu peux revenir dessus quand tu veux.",
		start: "Lancer l'assemblage",
		failedTitle: "Assemblage échoué",
		failedDescription:
			"L'assemblage a plante. Tu peux le relancer directement ici pour debloquer le debug.",
		retry: "Recommencer l'assemblage",
		retrying: "Nouvelle tentative d'assemblage...",
		debugRetry: "Relancer l'assemblage",
		openVideo: "Voir la vidéo",
	},
	finalVideoStep: {
		readyTitle: "Vidéo prête !",
		readySubtitle:
			"Télécharge ou partage directement sur TikTok, Reels ou Shorts.",
		newVideo: "Nouvelle vidéo",
		share: "Partager",
		sharing: "Partage...",
		shareCopiedCountdown: (seconds) =>
			`Lien copié. Confirmation visible encore ${seconds}s.`,
		shareCopied: "Lien copié. Tu peux le coller dans TikTok, Reels ou Shorts.",
		shareUnavailable:
			"Le partage direct n'est pas disponible ici. Tu peux télécharger la vidéo ou copier le lien depuis un navigateur compatible.",
		shareTitle: "Vidéo Framly prête à partager",
		shareDescription: "Partage cette video sur TikTok, Reels ou Shorts.",
		youtubeDescriptionTitle: "Description YouTube",
		youtubeDescriptionSubtitle: "À copier-coller dans la description YouTube.",
		copyYoutubeDescription: "Copier la description YouTube",
		youtubeDescriptionCopied: "Description YouTube copiée.",
		youtubeDescriptionCopyError: "Impossible de copier la description YouTube.",
		hashtagsTitle: "Hashtags",
		hashtagsSubtitle: "À copier-coller dans la description de publication.",
		copyHashtags: "Copier les hashtags",
		hashtagsCopied: "Hashtags copiés.",
		hashtagsCopyError: "Impossible de copier les hashtags.",
		download: "Télécharger",
		regenerateVideo: "Régénérer la vidéo",
		assemblyFailed: "Assemblage échoué",
		assemblyFailedDescription:
			"Les scènes sont générées mais la vidéo finale n'a pas pu être assemblée.",
		assembling: "Assemblage...",
		assemblyPreparing: "Préparation de l'assemblage...",
		assemblyPreparingDescription:
			"On vérifie les clips et on lance l'assemblage final en arrière-plan.",
		retryAssembly: "Réessayer l'assemblage",
		versionsTitle: "Historique des rendus",
		latestVersion: "Dernière version",
		versionLabel: (version) => `Version ${version}`,
		draftWarning: "Des modifications ne sont pas encore réassemblées",
		draftWarningDescription:
			"Une ancienne version finale existe encore. On met à jour le rendu avec tes dernières modifications.",
		openHistory: "Voir l'historique complet",
		assemblyStagePreparing: "Préparation des clips...",
		assemblyStageStitching: "Assemblage des scènes...",
		assemblyStageAudio: "Mixage audio en cours...",
		assemblyStageSubtitles: "Application des sous-titres...",
	},
};

const en: VideoUiCopy = {
	...fr,
	steps: ["Setup", "Storyboard", "Scenes", "Final"],
	page: {
		newProjectTitle: "New project",
		newProjectSubtitle:
			"Describe your idea, Framly automatically detects the format and visual direction.",
		createDraft: "Continue",
		creatingDraft: "Analyzing brief...",
		generateScenes: "Create storyboard",
		generatingScenes: "Creating storyboard...",
		productionSettingsTitle: "Production settings",
		productionSettingsSubtitle:
			"Refine narration, duration, and ambience before generating the storyboard.",
		productionSettingsReviewSubtitle:
			"Edit this project's advanced settings. Depending on what changes, only the impacted downstream steps will need to be regenerated.",
		openProductionSettings: "Production settings",
		updateStoryboardFromSettings: "Update storyboard",
		updatingStoryboardFromSettings: "Updating storyboard...",
		saveProductionSettings: "Save settings",
		savingProductionSettings: "Saving...",
		editBriefTitle: "Project brief",
		editBriefReviewSubtitle:
			"Here is the starting brief for this project. You are viewing the initial prompt without changing the current step.",
		editBriefRegenerateSubtitle:
			"Regenerate scenes on this same project without creating a new video.",
		regenerateScenes: "Regenerate scenes",
		regeneratingScenes: "Generating scenes...",
		returnToCurrentStep: "Continue",
		draftModeNotice: (stepTitle) =>
			`Draft changes are pending. The next step to reapply is: ${stepTitle}.`,
		loadProjectError: "Unable to load the project",
		cancellationPending:
			"Cancellation in progress. We are cleanly finishing what already started.",
		stepMeta: {
			scenesAndVoices: "Scenes and voice",
			scenesOnly: "Scenes",
			scenesAndVoicesSubtitle:
				"Validate each scene with its voice before generating images.",
			scenesOnlySubtitle: "Review the scenes, then go straight to images.",
			imagesReady: "Images ready",
			generatingImages: "Generating images...",
			preparingImages: "Preparing images...",
			imagesGenerated: (ready, total) => `${ready}/${total} images generated`,
			videosReady: "Videos ready",
			generatingVideos: "Generating videos...",
			videosGenerated: (ready, total) => `${ready}/${total} videos ready`,
			assemblyDone: "Assembly complete",
			assemblyReady: "Ready for assembly",
			assemblyInProgress: "Assembly in progress...",
			assemblyFailed: "Assembly failed",
			assemblyReadySubtitle:
				"All scene videos are ready. Start the final assembly when you are ready.",
			finalVideoAvailable: "The final video is available.",
			assemblingScenes: "We are assembling your scenes into a final video.",
			assemblyFailedSubtitle:
				"Assembly failed. Review the error and retry when you're ready.",
			videoReady: "Project ready",
		},
		toasts: {
			generateVoiceError: "Unable to generate this voice.",
			generateMissingVoicesError: "Unable to generate the missing voices.",
			decomposeError:
				"Unable to generate scenes that are clear enough for this storyboard.",
			generateMissingImagesError: "Unable to generate all missing images.",
			cancelImagesSuccess:
				"Image generation cancelled after the current scene.",
			generateMissingVideosError: "Unable to generate all missing videos.",
			cancelVideosSuccess:
				"Project generation cancelled after the current scene.",
			cancelGenerationSuccess:
				"Cancellation requested. We are stopping the generation cleanly.",
			cancelGenerationError: "Unable to cancel generation.",
			startAssemblyError: "Unable to start assembly.",
			retryAssemblyError: "Unable to retry assembly.",
			saveScenesError: "Unable to save scenes.",
		},
	},
	stepper: {
		completed: "Completed",
		current: "In progress",
		upcoming: "Upcoming",
		unlockedAfterReturn: "To revisit",
	},
	favoriteButton: { add: "Add to favorites", remove: "Remove from favorites" },
	sceneStatus: {
		pending: "Pending",
		generating_audio: "Generating voice...",
		generating_image: "Generating image...",
		generating_video: "Generating video...",
		done: "Ready",
		error: "Error",
	},
	scenePreview: {
		sceneLabelPrefix: "Scene",
		viewVideo: "View video",
		viewImage: "View image",
		viewClip: "View clip",
		previewTitlePrefix: "Preview:",
		mediaPreview: "Media preview",
	},
	sceneCard: {
		regenerateImageError: "Unable to regenerate this image.",
		regenerateVideoError: "Unable to regenerate this video.",
		regenerateImage: "Regenerate image",
		regenerateVideo: "Regenerate video",
		downloadImage: "Download image",
		downloadVideo: "Download video",
		downloadError: "Unable to download this media.",
	},
	sceneGenerationCard: {
		regenerateImage: "Regenerate image",
		generateImage: "Generate image",
		regenerateVideo: "Regenerate video",
		generateVideo: "Generate video",
		copyPrompt: "Copy prompt",
		copyPromptSuccess: "Prompt copied.",
		copyPromptError: "Unable to copy the prompt.",
		imageMissing: "Image not generated",
		videoMissing: "Video not generated",
		imageNeedsRefresh: "Image needs refresh",
		videoNeedsRefresh: "Project needs refresh",
		generateImageFirstError: "Generate this scene image first.",
		refreshImageFirstError:
			"Refresh this scene image before generating the video.",
		imageGenerateError: "Unable to generate this image.",
		videoGenerateError: "Unable to generate this video.",
		imagePromptLabel: "Image prompt",
		videoPromptLabel: "Project prompt",
		imagePromptPlaceholder: "Describe the image to generate...",
		videoPromptPlaceholder: "Describe the animation to generate...",
		moreActions: "More actions",
		uploadImage: "Upload image",
		uploadVideo: "Upload video",
		uploadImageHint: "JPEG, PNG, or WebP. The file will be stored in Supabase.",
		uploadVideoHint: "MP4, MOV, or WebM. The file will be stored in Supabase.",
		uploadImageError: "Unable to upload this image.",
		uploadVideoError: "Unable to upload this video.",
		downloadLastFrame: "Use last frame",
		downloadLastFrameError:
			"Unable to use the last frame from the previous video.",
		narrationLabel: "Narration",
		downloadImage: "Download image",
		downloadVideo: "Download video",
	},
	sceneEditor: {
		scriptValidation: "Script review",
		sceneReview: "Scene review",
		narrationPlaceholder: "Narration text...",
		sceneDescriptionPlaceholder: "Scene description...",
		noVoiceHelper:
			"This scene will not have a voice-over. You can adjust the text and duration before generating images.",
		stopListening: "Stop playback",
		listenVoice: "Listen to voice",
		generating: "Generating...",
		generateVoice: "Generate voice",
		voiceNeedsRefresh: "Narration needs refresh",
		cancel: "Cancel",
		generatedVoiceHint:
			"Click the audio button on the left to listen to the generated voice.",
		downloadAudio: "Download audio",
		narrationLimitHint: (maxCharacters, duration) =>
			`Estimated max ${maxCharacters} characters for ${duration}s.`,
		narrationCharactersRemaining: (remainingCharacters, maxCharacters) =>
			`${remainingCharacters} characters left out of ${maxCharacters}.`,
		narrationTooLong: (characterCount, maxCharacters) =>
			`Text too long: ${characterCount} characters for ${maxCharacters} max.`,
	},
	storyboardStep: {
		title: "Storyboard",
		subtitle: "Lock the beats before generating narration, images, and videos.",
		sceneLabel: (order) => `Scene ${order}`,
		briefLabel: "Scene beat",
		briefPlaceholder:
			"Describe what viewers see, what changes, and the emotion to preserve...",
		durationLabel: "Duration",
		addScene: "Add scene",
		addSceneHint:
			"Create a new beat and rebalance the total duration if needed.",
		removeScene: "Remove",
		moveSceneUp: "Move scene up",
		moveSceneDown: "Move scene down",
		backToBrief: "Edit brief",
		continue: "Continue",
		totalDuration: (current, target) => `${current}/${target}s`,
		durationOk: "Duration looks good",
		durationTooShort: (seconds) => `${seconds}s missing`,
		durationTooLong: (seconds) => `${seconds}s too long`,
		durationAdjustmentHint: (seconds, sceneNumber, direction) =>
			direction === "add"
				? `${seconds}s are missing. Add them to scene ${sceneNumber}, or let Framly auto-adjust it.`
				: `${seconds}s need to be removed. Remove them from scene ${sceneNumber}, or let Framly auto-adjust it.`,
		autoAdjustDuration: "Auto-adjust",
		emptyScene: "Every scene needs a clear beat.",
		charactersTitle: "Recurring characters",
		charactersSubtitle:
			"Add 1 to 3 reference photos on each detected character to keep identity stable during image generation.",
		rolePrefix: "Role",
		referenceCount: (count, max) =>
			`${count}/${max} reference${max > 1 ? "s" : ""}`,
		uploadTitle: "Add reference photo",
		uploadDescription:
			"JPG, PNG, or WEBP. Use a clear portrait, selfie, or clean photo of the character.",
		noReferences:
			"No reference photos yet. Framly will rely only on the detected description.",
		deleteReference: "Delete",
		maxReached: "Maximum reached for this character.",
		uploadSuccess: "Reference photo added.",
		uploadError: "Unable to add this reference photo.",
		deleteSuccess: "Reference photo deleted.",
		deleteError: "Unable to delete this reference photo.",
	},
	videoSetup: {
		...fr.videoSetup,
		categoryLabel: "Category",
		categoryHelp: "Choose the editorial family of the video.",
		typeLabel: "Type",
		typeHelp: "Choose the main treatment inside that category.",
		typeHelperText:
			"Choose a category, then a type, to reveal the rest of the settings.",
		ideaLabel: "Your idea",
		copyPrompt: "Copy brief",
		copyPromptSuccess: "Brief copied.",
		copyPromptError: "Unable to copy the brief.",
		sensitivePromptError:
			"This brief contains sensitive content that Framly cannot generate.",
		sensitivePromptHint:
			"Remove explicit sexual requests, graphic violence, self-harm, or any sexual content involving minors.",
		promptCharacterCount: (characterCount, maxCharacters) =>
			`${characterCount}/${maxCharacters}`,
		promptMinLength: (minCharacters) =>
			`Add a bit more detail: at least ${minCharacters} characters are required to generate.`,
		promptCharactersRemaining: (remainingCharacters) =>
			`${remainingCharacters} more character${remainingCharacters > 1 ? "s" : ""} to unlock generation.`,
		ambienceLabel: "Background track",
		ambienceOptional: "Optional, chosen before final generation",
		ambienceLibraryHelperCollapsed:
			"We first show the recommendations closest to your selected type.",
		ambienceLibraryHelperExpanded:
			"Explore the full library or filter by mood, tag, or name.",
		hideLibrary: "Hide library",
		showAllAmbiences: "See all tracks",
		searchAmbience: "Search for a track, tag, or mood...",
		noAmbienceTitle: "No track selected",
		noAmbienceDescription:
			"Project without background music for a drier, more minimal result.",
		noPlayer: "No preview",
		selected: "Selected",
		choose: "Choose",
		suggested: "Suggested",
		listening: "Playing...",
		preview: "Preview",
		noRecommendation:
			"No clear recommendation yet. Open the library to browse all tracks.",
		noSearchResultPrefix: "No track matches",
		customTracksTitle: "My tracks",
		customTracksDescription:
			"Choose a track uploaded from your account settings.",
		customTracksEmpty: "No personal track available yet.",
		customTracksManageCta: "Manage my tracks",
		customTrackBadge: "Custom",
		customTrackChoose: "Choose this track",
		customTrackSelected: "Custom track selected",
		imageStyleLabel: "Image style",
		imageStyleHelp: "Only changes the overall visual rendering of the image.",
		audioModeLabel: "Audio mode",
		voiceGenderLabel: "Voice",
		voiceGenderHelp: "Choose the main voice timbre for generated narration.",
		voiceGenderFemale: "Female",
		voiceGenderFemaleDescription:
			"Uses a more feminine voice on compatible audio providers.",
		voiceGenderMale: "Male",
		voiceGenderMaleDescription:
			"Uses a more masculine voice on compatible audio providers.",
		keepSourceAudioLabel: "Clip sound",
		keepSourceAudioHelp:
			"Only without narration. Keep the clip sound when available.",
		keepSourceAudioEnabled: "Keep when available",
		keepSourceAudioEnabledDescription:
			"Preserve the clip's native sound when it exists. Otherwise the background track stays the fallback.",
		keepSourceAudioDisabled: "Always mute",
		keepSourceAudioDisabledDescription:
			"Ignore native clip sound and keep a render driven only by the background track.",
		characterLabel: "Main character",
		narrationSectionBadge: "Linked to narration",
		narrationSectionDescription:
			"These fields only appear when narration is enabled.",
		voiceLanguageLabel: "Narration and subtitle language",
		outputLanguagesLabel: "Final video languages",
		sourceLanguageHint: (language) => `Source narration: ${language}`,
		subtitlesLabel: "Subtitles",
		subtitlesSaved: "Option saved on the video",
		subtitlesEnabled: "Enabled",
		subtitlesEnabledDescription:
			"Prepare synchronized subtitles inside the pipeline.",
		subtitlesDisabled: "Disabled",
		subtitlesDisabledDescription:
			"Generate the video without a subtitle layer.",
		qualityLabel: "Generation quality",
		qualityHelp: "Low quality is the default mode for fast iteration.",
		qualityLow: "Low quality",
		qualityLowDescription:
			"Lower cost and faster for testing an idea or storyboard.",
		qualityHigh: "High quality",
		qualityHighDescription: "Richer models for a more polished final render.",
		targetDurationLabel: "Target duration",
		targetDurationHelp: "· think TikTok/Reels: 15 to 60 seconds",
		recommendedDurationBadge: "Recommended",
		recommendedDurationLabel: (duration) =>
			`Recommended duration: ${duration}s`,
		recommendedDurationReasonQuick:
			"Direct, hook-first concept: a shorter format usually lands harder.",
		recommendedDurationReasonBalanced:
			"Good default format to let the idea breathe without slowing the pace.",
		recommendedDurationReasonDense:
			"The concept feels denser or more narrative-driven: a longer format should exploit it better.",
		recommendedDurationReasonVisual:
			"This type works better with a visible progression and several transformation beats.",
		recommendedDurationReasonAtmospheric:
			"This type often benefits from a bit more room to install atmosphere and escalation.",
		applyRecommendedDuration: "Apply",
		languageOptions: { fr: "French", en: "English" },
		promptPlaceholders: {
			none: "Ex: Explain why the fall of Rome changed the world in 60 seconds...",
			historical: "Ex: Explain the reasons behind the fall of the Roman Empire",
			science: "Ex: Explain what happens in the body after 48h without sleep",
			documentary: "Ex: Why some cities resist earthquakes better than others",
			construction:
				"Ex: Construction of an in-ground pool starting from a flat yard",
			before_after: "Ex: Before / after renovation of an old living room",
			restoration: "Ex: Full restoration of an abandoned classic car",
			makeover: "Ex: Turn a tiny bathroom into a minimal luxury makeover",
			what_if: "Ex: What if Paris was underwater?",
			mashup: "Ex: A skeleton arrives in ancient Egypt with a Glock",
			absurd: "Ex: Napoleon trying to survive in a tiny Paris studio",
			body: "Ex: What it feels like when you have not eaten for 3 months",
			mental: "Ex: The feeling of being alone for far too long",
			pov: "Ex: POV you wake up inside an empty school at 5 AM",
			dreamcore: "Ex: Empty pool, impossible staircase",
			liminal: "Ex: Endless hotel corridor",
			weirdcore: "Ex: Classroom with absurd signs",
			analog_horror: "Ex: Cursed VHS tape found again",
			archive_vhs: "Ex: Project found in an old mall",
			ps2: "Ex: Forgotten PS2 level in the fog",
			disposable_film: "Ex: Flash photos from a strange night",
			street_interview:
				"Ex: A stranger shares the lesson that changed their life",
			editorial: "Ex: Chic silhouette in an empty gas station",
			tutorial: "Ex: A golden retriever puppy cooking carbonara pasta",
		},
		categories: {
			knowledge: {
				label: "Understand",
				description:
					"History, science, documentary, mechanisms, and concrete explanations",
			},
			transformation: {
				label: "Transformation",
				description:
					"Build, renovation, restoration, makeover, clear visual progression",
			},
			speculative: {
				label: "Bent reality",
				description:
					"What if, world collision, absurd contradiction, altered reality",
			},
			embodied: {
				label: "Immersion",
				description:
					"Body, mind, POV, lived sensation, or perception from the inside",
			},
			atmospheric: {
				label: "Atmosphere",
				description:
					"Dreamcore, liminal, analog horror, VHS, PS2, strong mood-driven imagery",
			},
			interview: {
				label: "Interview",
				description:
					"Testimony, life lesson, street interview, native voice and one image",
			},
		},
		visualStyles: {
			none: {
				label: "Explainer",
				description:
					"Versatile clear base when the subject matters more than the aesthetic",
			},
			historical: {
				label: "Historical",
				description:
					"Reenactment, institutions, battles, and eras made concrete",
			},
			science: {
				label: "Science",
				description: "Visible mechanisms, cause and effect, premium explainers",
			},
			documentary: {
				label: "Documentary",
				description:
					"Reality, evidence, observation, gesture, matter, case study",
			},
			construction: {
				label: "Construction",
				description:
					"Build stages, tools, materials, readable spatial progress",
			},
			before_after: {
				label: "Renovation",
				description:
					"Room, kitchen, bathroom, or facade refreshed with a clear payoff",
			},
			restoration: {
				label: "Restoration",
				description: "Repair, wear, materials, tactile detail, visible renewal",
			},
			makeover: {
				label: "Makeover",
				description:
					"Premium upgrade, styling, space or subject transformation",
			},
			what_if: {
				label: "What If",
				description: "Divergent reality, alternate world, viral hook",
			},
			mashup: {
				label: "Mashup",
				description: "Readable collision between worlds, codes, or eras",
			},
			absurd: {
				label: "Absurd",
				description:
					"Strong visual contradiction, deadpan gag, short-form viral energy",
			},
			body: {
				label: "Body",
				description:
					"Symptoms, fatigue, survival, deterioration, physical signals",
			},
			mental: {
				label: "Mental",
				description:
					"Perception, routine loops, emotional or cognitive slipping",
			},
			pov: {
				label: "POV",
				description:
					"A lived routine, profession, or situation from the inside",
			},
			dreamcore: {
				label: "Dreamcore",
				description:
					"Soft nostalgia, childhood spaces, empty drift, strange comfort",
			},
			liminal: {
				label: "Liminal",
				description:
					"Transition architecture, poolrooms, fluorescent emptiness, calm dread",
			},
			weirdcore: {
				label: "Weirdcore",
				description:
					"Broken logic, strange signage, symbolic clutter, legible wrongness",
			},
			analog_horror: {
				label: "Analog Horror",
				description:
					"Recovered threat, emergency broadcast, dirty evidence, dread",
			},
			archive_vhs: {
				label: "Archive / VHS",
				description:
					"Found document, training tape, degraded reportage, visual proof",
			},
			ps2: {
				label: "PS2",
				description:
					"Low-poly landmarks, lost level, digital fog, 2000s game nostalgia",
			},
			disposable_film: {
				label: "Disposable Film",
				description: "Raw flash, night out, grain, imperfect lived memory",
			},
			street_interview: {
				label: "Street interview",
				description:
					"Source voice, raw testimony, strong subtitles, repeated image",
			},
			editorial: {
				label: "Editorial",
				description:
					"Strongly directed fashion or product image-making with pose and sculpted light",
			},
			tutorial: {
				label: "Tutorial",
				description:
					"Recipe, technique, DIY — fixed camera on the workspace, clear steps, guaranteed learning",
			},
		},
		templates: {
			educatif: {
				label: "3D Animation",
				description: "Stylized 3D, readable shapes, clean and clear rendering",
				example: "Visual explainer, stylized world, modern education",
			},
			cinema: {
				label: "Realistic",
				description: "Photorealistic, dramatic lighting, film-like rendering",
				example: "Immersive story, believable image, premium atmosphere",
			},
			anime: {
				label: "2D Illustration",
				description: "Dynamic 2D illustration, crisp ink, stylized rendering",
				example: "Pop culture, action, illustrated poster, gaming world",
			},
		},
		audioModes: {
			narration: {
				label: "Narration",
				description: "Voice-over generated scene by scene",
			},
			none: {
				label: "No narration",
				description: "No voice-over, better suited to visual videos",
			},
		},
		characters: {
			none: { label: "None", description: "Conceptual visual" },
			everyman: { label: "Everyman", description: "Modern character" },
			skeleton: { label: "Skeleton", description: "Macabre & fun" },
			napoleon: { label: "Napoleon", description: "Historical" },
			samurai: { label: "Samurai", description: "Action" },
			scientist: { label: "Scientist", description: "Educational" },
			astronaut: { label: "Astronaut", description: "Futuristic" },
			knight: { label: "Knight", description: "Medieval" },
		},
		subcategories: {
			auto: {
				label: "Auto",
				description: "Let Framly choose the best profile",
			},
			knowledge_direct: {
				label: "Direct explainer",
				description: "Clear and concrete explanation without heavy staging",
			},
			historical_reconstruction: {
				label: "Reconstruction",
				description: "Precise era, embodied scene, strong reenactment feel",
			},
			historical_power_shift: {
				label: "Power shift",
				description: "Institutions, collapse, power, historical turning point",
			},
			historical_daily_life: {
				label: "Daily life",
				description: "Gestures, materials, bodies, places, lived details",
			},
			historical_battle_turning_point: {
				label: "Battle turning point",
				description:
					"Military shock, command, strategic rupture, visible consequence",
			},
			historical_empire_decline: {
				label: "Empire decline",
				description:
					"Frontiers, institutions, system fatigue, gradual collapse",
			},
			science_body_mechanism: {
				label: "Body mechanism",
				description: "Cause, physical reaction, visible on-screen effect",
			},
			science_chain_reaction: {
				label: "Chain reaction",
				description: "One consequence triggers the next beat after beat",
			},
			science_hidden_process: {
				label: "Hidden process",
				description: "Make off-screen processes visible and readable",
			},
			science_scale_comparison: {
				label: "Scale comparison",
				description: "Compare sizes, orders of magnitude, speed, or intensity",
			},
			science_disaster_process: {
				label: "Disaster process",
				description:
					"Failure chain, runaway process, accident, or physical collapse",
			},
			documentary_observation: {
				label: "Real observation",
				description: "Place, gesture, proof, concrete detail, no over-styling",
			},
			documentary_case_study: {
				label: "Case study",
				description: "A strong example to carry the topic",
			},
			documentary_material_process: {
				label: "Material process",
				description: "Tools, matter, steps, readable transformation",
			},
			documentary_hidden_labor: {
				label: "Hidden labor",
				description: "Workers, logistics, backstage effort, real unseen work",
			},
			build_ground_up: {
				label: "Ground-up build",
				description:
					"Start from bare ground and build a clear structure step by step",
			},
			build_pool_project: {
				label: "Pool project",
				description:
					"Excavation, basin, coping, water, and a very tangible chantier reveal",
			},
			build_outdoor_feature: {
				label: "Outdoor build",
				description:
					"Deck, patio, path, garden, or other outdoor feature in visible progress",
			},
			build_structural_progress: {
				label: "Structural progress",
				description:
					"Walls, framing, volumes, and build stages made very legible",
			},
			construction_build_progress: {
				label: "Build progression",
				description: "Build stages, materials, clear spatial change",
			},
			construction_reveal: {
				label: "Transformation reveal",
				description: "Strong contrast between the starting state and result",
			},
			before_after_extreme_contrast: {
				label: "Extreme before/after",
				description:
					"Maximum visual contrast between start and finish, highly shareable",
			},
			renovation_room_refresh: {
				label: "Room renovation",
				description:
					"A worn or dated room becomes clean, coherent, and visibly upgraded",
			},
			renovation_kitchen_redesign: {
				label: "Kitchen redesign",
				description:
					"Kitchen refresh with materials, layout, and payoff that read instantly",
			},
			renovation_bathroom_upgrade: {
				label: "Bathroom upgrade",
				description:
					"A small or tired bathroom turned into a clear premium upgrade",
			},
			renovation_facade_refresh: {
				label: "Facade refresh",
				description:
					"Exterior or storefront renewed with strong old-versus-new contrast",
			},
			restoration_material_repair: {
				label: "Material repair",
				description: "Wear, technique, tactile detail, restoration",
			},
			restoration_furniture: {
				label: "Furniture restoration",
				description:
					"Wood, varnish, joinery, and a piece of furniture saved through craft detail",
			},
			restoration_vehicle: {
				label: "Vehicle restoration",
				description:
					"Car, bike, motorcycle, or mechanical build brought back to life",
			},
			restoration_metalwork: {
				label: "Metal restoration",
				description: "Rust, polish, welding, and metal made desirable again",
			},
			restoration_object_detail: {
				label: "Object restoration",
				description:
					"Small object, tool, or component with very tactile readable progress",
			},
			makeover_space_upgrade: {
				label: "Space upgrade",
				description: "Premium transformation of a place or subject",
			},
			makeover_personal_style: {
				label: "Style upgrade",
				description:
					"Fashion, posture, self-image, more personal reveal energy",
			},
			makeover_desk_setup: {
				label: "Setup upgrade",
				description:
					"Desk, studio, gaming, or workspace taken to the next level",
			},
			what_if_world_simulation: {
				label: "World simulation",
				description: "Explore the consequences of a changed world",
			},
			what_if_historical_divergence: {
				label: "Historical divergence",
				description: "What if a key moment in history unfolded differently?",
			},
			what_if_visual_punchline: {
				label: "Visual punchline",
				description: "Immediate hook, quick payoff, instantly readable idea",
			},
			mashup_world_collision: {
				label: "World collision",
				description: "Two worlds crash into the same frame",
			},
			mashup_character_swap: {
				label: "Character swap",
				description: "An iconic character dropped into the wrong world or role",
			},
			absurd_grounded_gag: {
				label: "Grounded absurd gag",
				description: "Compact absurdity built on a clear contradiction",
			},
			absurd_deadpan_escalation: {
				label: "Deadpan escalation",
				description:
					"The nonsense escalates scene by scene without breaking seriousness",
			},
			body_visible_symptom: {
				label: "Visible symptom",
				description: "The body immediately shows what is going wrong",
			},
			body_survival_breakdown: {
				label: "Survival breakdown",
				description: "Fatigue, hunger, deprivation, gradual loss of control",
			},
			body_internal_deterioration: {
				label: "Internal deterioration",
				description:
					"Internal mechanism, organs, invisible damage made screen-readable",
			},
			mental_perception_drift: {
				label: "Perception drift",
				description: "Perception, isolation, emotional or cognitive slipping",
			},
			mental_loop_routine: {
				label: "Mental loop",
				description: "Repeated routine, trapped perception, behavioral spiral",
			},
			pov_day_in_life: {
				label: "Immersive POV",
				description: "A direct first-person lived experience",
			},
			pov_profession_experience: {
				label: "POV profession",
				description:
					"See a situation through the body and gestures of a specific role",
			},
			pov_urbex_exploration: {
				label: "POV urbex",
				description:
					"Explore an abandoned place in first person with tension and discovery",
			},
			dreamcore_empty_drift: {
				label: "Empty drift",
				description: "Empty space, strange softness, slow nostalgic rise",
			},
			dreamcore_childhood_space: {
				label: "Lost childhood space",
				description:
					"Playrooms, waiting rooms, childhood places turned uncanny",
			},
			liminal_architecture: {
				label: "Liminal architecture",
				description: "Corridors, halls, stairwells, empty transition spaces",
			},
			liminal_poolrooms: {
				label: "Poolrooms",
				description:
					"Still water, tiles, fluorescent emptiness, impossible space",
			},
			weirdcore_broken_logic: {
				label: "Broken logic",
				description: "Objects, signs, and rules that feel wrong but coherent",
			},
			weirdcore_symbolic_clutter: {
				label: "Symbolic clutter",
				description:
					"Accumulated objects, signs, childish shapes, and wrongness",
			},
			analog_horror_recovered_threat: {
				label: "Recovered threat",
				description: "Recorded clue, anomaly, implied fear, dirty evidence",
			},
			analog_horror_emergency_broadcast: {
				label: "Emergency broadcast",
				description:
					"TV warning, public instruction, institutional dread, bad signal",
			},
			archive_vhs_found_document: {
				label: "Found document",
				description: "Archive, tape, visual proof, documentary credibility",
			},
			archive_vhs_training_tape: {
				label: "Training tape",
				description:
					"Dated corporate or educational instruction video with strange undertones",
			},
			ps2_forgotten_level: {
				label: "Forgotten level",
				description: "Low-poly landmark, fog, lost-level feeling",
			},
			ps2_boss_arena: {
				label: "PS2 boss arena",
				description:
					"Boss room, low-poly arena, dramatic or uncanny game-space",
			},
			disposable_film_lived_memory: {
				label: "Lived memory",
				description: "Raw moment, flash, real life, imperfect memory",
			},
			disposable_film_night_out: {
				label: "Night out memory",
				description:
					"Going out, flash, movement, warmth, messy but alive memory",
			},
			editorial_fashion_tableau: {
				label: "Fashion tableau",
				description: "Silhouette, light, pose, texture, premium staged image",
			},
			editorial_product_glamour: {
				label: "Product glamour",
				description:
					"Object, packaging, texture, desirability, premium campaign energy",
			},
		},
		ambienceDescriptions: {
			"limanal-voicemod": "Strange, slow, almost empty atmosphere",
			"bleach-slowed": "Sad, stretched, melancholic",
			"swimming-flawed-mangoes": "Soft, introspective, nocturnal",
			"where-is-my-mind-slowed": "Floating, nostalgic, slightly blurry",
			"idea-22": "Neutral, minimal, easy to place in the background",
			"dramamine-flawed-mangoes": "Slow indie, floating, sensitive",
			"dont-stop-slowed": "Soft rhythm, slightly retro, more alive",
			"backrooms-lovely-bastards": "Weird, memecore, internet-core",
			"warm-nights-xori": "Warm lofi, relaxed, summer evening",
			"temporex-numbers": "Clean intro loop, gentle tension",
			"burning-memory": "Vintage, fragile, heavy nostalgia",
			"aquatic-ambience": "Underwater, calm, liquid space",
			"7-weeks-3-days": "Slow intro, emotive, quick hook",
			babydoll: "Smooth pop, seductive, slightly nocturnal",
			"happy-birthday-grimace":
				"Absurd meme energy, childish, intentionally weird",
			"hall-of-the-mountain-king":
				"Classical, steadily building tension, theatrical",
			"just-the-way-you-are": "Soft, romantic, lightly nostalgic pop",
			matadora: "Dramatic Latin energy, tense and lively",
			"montagem-supersonic": "Slowed phonk, dark, powerful",
			"lucifers-waltz": "Dark piano and violin, elegant menace",
			"scheming-weasel": "Comic, sneaky, perfect for a lighter tone",
			schizophrenia: "Disturbing, unstable, strongly psychological",
			"spongebob-background":
				"Light cartoon feel, goofy, instantly recognizable",
			assumptions: "Cinematic, tense, modern, with a clean rise",
			"rock-your-body": "Dance-pop, retro, light, feel-good",
			"stranger-things-kids": "Nostalgic synth, teen adventure, soft tension",
			"tiki-tiki": "Slowed tropical groove, odd, danceable, slightly meme",
			"hi-temporex": "Modern, tense, clean intro with a trailer/edit feel",
			"still-life": "Calm, contemplative, minimal, slightly melancholic",
			"experience-ludovico-einaudi":
				"Cinematic, emotive piano with a progressive build",
		},
	},
	videoStepFooter: { back: "Back" },
	imagesStep: {
		generatePending: (count) =>
			`Generate ${count} missing or outdated image${count > 1 ? "s" : ""}`,
		notice: "Generate every missing or outdated image in one click.",
		staleNotice: (count) =>
			`${count} image${count > 1 ? "s are" : " is"} outdated. Regenerate only what needs to be refreshed.`,
		progress: (ready, total, active) =>
			`${ready} / ${total} images ready${active > 0 ? ` · ${active} running` : ""}`,
		readyNotice:
			"Only regenerate the images that need fixes, then start videos.",
		errorNotice: (count) =>
			count === 1
				? "1 scene failed. Fix its prompt and relaunch it."
				: `${count} scenes failed. Fix their prompts and relaunch them scene by scene.`,
		resumeCurrentStep: "Return to active step",
		cancel: "Cancel",
		continue: "Continue",
	},
	videosStep: {
		generate: "Generate video",
		regenerate: "Regenerate video",
		generatePending: (count) =>
			`Generate ${count} missing or outdated video${count > 1 ? "s" : ""}`,
		notice:
			"Generate every missing or outdated clip before the final video in one click.",
		staleNotice: (count) =>
			`${count} video${count > 1 ? "s are" : " is"} outdated. Relaunch only the affected clips before assembly.`,
		progress: (ready, total, active) =>
			`${ready} / ${total} videos ready${active > 0 ? ` · ${active} running` : ""}`,
		readyNotice: "Preview the clips before launching assembly.",
		resumeCurrentStep: "Return to active step",
		cancel: "Cancel",
		continue: "Continue",
	},
	voicesStep: {
		noNarrationNotice:
			"This project is in no-narration mode. Review the scenes, then go straight to images.",
		noNarrationWithSubtitlesNotice:
			"This project has no narration, but subtitles are still enabled. Review the scene text that will feed the subtitles, then move on to images.",
		noNarrationPendingNotice: (count) =>
			`${count} scene${count > 1 ? "s still need" : " still needs"} validation before moving on to images.`,
		narrationTooLongNotice: (count) =>
			`${count} scene${count > 1 ? "s exceed" : " exceeds"} the estimated limit for its duration.`,
		generateMissing: (count) => `Generate ${count} missing voices`,
		waitingNotice:
			"The rest stays manual: we wait until every voice is ready before starting images.",
		readyNotice:
			"All voices are valid. You can start generating images whenever you want.",
		addScene: "Add scene",
		removeScene: "Remove scene",
		minimumScenesNotice: "Keep at least 2 scenes to preserve a clear pacing.",
		resumeCurrentStep: "Return to active step",
		cancel: "Cancel",
		continue: "Continue",
	},
	assemblyStep: {
		readyTitle: "Ready for assembly",
		readyDescription:
			"All scene videos are ready. You can start the final assembly now.",
		readyWithExistingVideoDescription:
			"An older final version already exists. Re-run assembly to apply your latest changes.",
		inProgress: "Assembly is in progress.",
		doneTitle: "Assembly complete",
		doneDescription:
			"The final video is ready. You can come back to it whenever you want.",
		start: "Start assembly",
		failedTitle: "Assembly failed",
		failedDescription:
			"Assembly crashed. You can restart it directly here to keep debugging.",
		retry: "Restart assembly",
		retrying: "Retrying assembly...",
		debugRetry: "Retry assembly",
		openVideo: "View video",
	},
	finalVideoStep: {
		readyTitle: "Project ready!",
		readySubtitle: "Download or share directly to TikTok, Reels, or Shorts.",
		newVideo: "New video",
		share: "Share",
		sharing: "Sharing...",
		shareCopiedCountdown: (seconds) =>
			`Link copied. Confirmation stays visible for ${seconds}s.`,
		shareCopied: "Link copied. You can paste it into TikTok, Reels, or Shorts.",
		shareUnavailable:
			"Direct sharing is not available here. You can download the video or copy the link from a compatible browser.",
		shareTitle: "Framly video ready to share",
		shareDescription: "Share this video to TikTok, Reels, or Shorts.",
		youtubeDescriptionTitle: "YouTube description",
		youtubeDescriptionSubtitle: "Ready to paste into the YouTube description.",
		copyYoutubeDescription: "Copy YouTube description",
		youtubeDescriptionCopied: "YouTube description copied.",
		youtubeDescriptionCopyError: "Unable to copy the YouTube description.",
		hashtagsTitle: "Hashtags",
		hashtagsSubtitle: "Ready to paste into the post description.",
		copyHashtags: "Copy hashtags",
		hashtagsCopied: "Hashtags copied.",
		hashtagsCopyError: "Unable to copy hashtags.",
		download: "Download",
		regenerateVideo: "Regenerate video",
		assemblyFailed: "Assembly failed",
		assemblyFailedDescription:
			"The scenes were generated but the final video could not be assembled.",
		assembling: "Assembling...",
		assemblyPreparing: "Preparing assembly...",
		assemblyPreparingDescription:
			"We are checking the clips and starting the final assembly in the background.",
		retryAssembly: "Retry assembly",
		versionsTitle: "Render history",
		latestVersion: "Latest version",
		versionLabel: (version) => `Version ${version}`,
		draftWarning: "Some changes have not been re-assembled yet",
		draftWarningDescription:
			"An older final version still exists. We are updating the render with your latest changes.",
		openHistory: "View full history",
		assemblyStagePreparing: "Preparing clips...",
		assemblyStageStitching: "Stitching scenes together...",
		assemblyStageAudio: "Mixing audio...",
		assemblyStageSubtitles: "Applying subtitles...",
	},
};

export function getVideoUiCopy(language: AppLanguage) {
	return language === "en" ? en : fr;
}
