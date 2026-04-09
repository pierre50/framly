import type {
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
		newVideoTitle: string;
		newVideoSubtitle: string;
		generateScenes: string;
		generatingScenes: string;
		editBriefTitle: string;
		editBriefReviewSubtitle: string;
		editBriefRegenerateSubtitle: string;
		regenerateScenes: string;
		regeneratingScenes: string;
		returnToCurrentStep: string;
		draftModeNotice: (stepTitle: string) => string;
		loadVideoError: string;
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
	stepper: { completed: string; current: string; upcoming: string };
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
	};
	sceneGenerationCard: {
		regenerateImage: string;
		generateImage: string;
		regenerateVideo: string;
		generateVideo: string;
		videoNeedsRefresh: string;
		generateImageFirstError: string;
		imageGenerateError: string;
		videoGenerateError: string;
		imagePromptLabel: string;
		videoPromptLabel: string;
		imagePromptPlaceholder: string;
		videoPromptPlaceholder: string;
		narrationLabel: string;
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
		cancel: string;
		generatedVoiceHint: string;
		narrationLimitHint: (maxCharacters: number, duration: 5 | 7 | 10) => string;
		narrationCharactersRemaining: (
			remainingCharacters: number,
			maxCharacters: number,
		) => string;
		narrationTooLong: (
			characterCount: number,
			maxCharacters: number,
		) => string;
	};
	videoSetup: {
		categoryLabel: string;
		categoryHelp: string;
		typeLabel: string;
		typeHelp: string;
		typeHelperText: string;
		ideaLabel: string;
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
		imageStyleLabel: string;
		imageStyleHelp: string;
			audioModeLabel: string;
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
		subtitlesLabel: string;
		subtitlesSaved: string;
		subtitlesEnabled: string;
		subtitlesEnabledDescription: string;
			subtitlesDisabled: string;
			subtitlesDisabledDescription: string;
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
		ambienceDescriptions: Record<string, string>;
	};
	videoStepFooter: { back: string };
	imagesStep: {
		generateMissing: (count: number) => string;
		notice: string;
		staleNotice: (count: number) => string;
		readyNotice: string;
		errorNotice: string;
		resumeCurrentStep: string;
		cancel: string;
		continue: string;
	};
	videosStep: {
		generate: string;
		regenerate: string;
		generateMissing: (count: number) => string;
		notice: string;
		staleNotice: (count: number) => string;
		readyNotice: string;
		resumeCurrentStep: string;
		cancel: string;
		continue: string;
	};
	voicesStep: {
		noNarrationNotice: string;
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
		shareCopied: string;
		shareUnavailable: string;
		shareTitle: string;
		shareDescription: string;
		download: string;
		assemblyFailed: string;
		assemblyFailedDescription: string;
		assembling: string;
		retryAssembly: string;
		versionsTitle: string;
		latestVersion: string;
		versionLabel: (version: number) => string;
		draftWarning: string;
		draftWarningDescription: string;
		openHistory: string;
	};
};

const fr: VideoUiCopy = {
	steps: ["Prompt", "Scènes", "Images", "Vidéos", "Finale"],
	page: {
		newVideoTitle: "Nouvelle vidéo",
		newVideoSubtitle:
			"Choisis une direction forte pour guider le rendu et l'ambiance.",
		generateScenes: "Générer les scènes",
		generatingScenes: "Génération des scènes...",
		editBriefTitle: "Modifie ton brief",
		editBriefReviewSubtitle:
			"Voici le brief de départ de ce projet. Tu consultes le prompt initial sans changer l'étape en cours.",
		editBriefRegenerateSubtitle:
			"Régénère les scènes sur ce même projet, sans créer une nouvelle vidéo.",
		regenerateScenes: "Régénérer les scènes",
		regeneratingScenes: "Génération des scènes...",
		returnToCurrentStep: "Revenir à l'étape en cours",
		draftModeNotice: (stepTitle) =>
			`Modifications en brouillon. La prochaine étape à réappliquer est : ${stepTitle}.`,
		loadVideoError: "Impossible de charger la vidéo",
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
	stepper: { completed: "Complété", current: "En cours", upcoming: "À venir" },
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
	},
	sceneGenerationCard: {
		regenerateImage: "Régénérer l'image",
		generateImage: "Générer l'image",
		regenerateVideo: "Régénérer la vidéo",
		generateVideo: "Générer la vidéo",
		videoNeedsRefresh: "Vidéo à mettre à jour",
		generateImageFirstError: "Génère d'abord l'image de cette scène.",
		imageGenerateError: "Impossible de générer cette image.",
		videoGenerateError: "Impossible de générer cette vidéo.",
		imagePromptLabel: "Prompt image",
		videoPromptLabel: "Prompt video",
		imagePromptPlaceholder: "Décris l'image à générer...",
		videoPromptPlaceholder: "Décris l'animation à générer...",
		narrationLabel: "Narration",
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
		cancel: "Annuler",
		generatedVoiceHint:
			"Clique sur le bouton audio à gauche pour écouter la voix générée.",
		narrationLimitHint: (maxCharacters, duration) =>
			`${maxCharacters} caractères max estimés pour ${duration}s.`,
		narrationCharactersRemaining: (remainingCharacters, maxCharacters) =>
			`${remainingCharacters} caractères restants sur ${maxCharacters}.`,
		narrationTooLong: (characterCount, maxCharacters) =>
			`Texte trop long: ${characterCount} caractères pour ${maxCharacters} max.`,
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
		imageStyleLabel: "Style d'image",
			imageStyleHelp: "Change uniquement le rendu visuel global de l'image.",
			audioModeLabel: "Mode audio",
			keepSourceAudioLabel: "Son du clip",
			keepSourceAudioHelp:
				"Sans narration. Garde le son du clip s'il existe.",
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
		subtitlesLabel: "Sous-titres",
		subtitlesSaved: "Option sauvegardée sur la vidéo",
		subtitlesEnabled: "Activés",
		subtitlesEnabledDescription:
			"Prépare des sous-titres synchronisés dans le pipeline.",
			subtitlesDisabled: "Désactivés",
			subtitlesDisabledDescription: "Génère la vidéo sans couche de sous-titres.",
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
			editorial: "Ex : Silhouette chic dans une station-service vide",
		},
		languageOptions: { fr: "Français", en: "English" },
		categories: {
			explain: {
				label: "Expliquer",
				description: "Comprendre un sujet, une cause ou un mécanisme",
			},
			transform: {
				label: "Transformer",
				description: "Montrer une progression physique ou un avant / après",
			},
			atmosphere: {
				label: "Atmosphère",
				description: "Installer une ambiance, un lieu, une texture",
			},
			concept: {
				label: "Concept",
				description: "Idée virale, collision d'univers, hypothèse forte",
			},
			feel: {
				label: "Ressenti",
				description: "Faire vivre une sensation ou un état intérieur",
			},
		},
		visualStyles: {
			none: {
				label: "Général",
				description: "Explication claire sans traitement imposé trop fort",
			},
			historical: {
				label: "Historique",
				description: "Causes, dates, acteurs, mécanismes lisibles",
			},
			science: {
				label: "Science",
				description: "Vulgarisation claire, logique, pédagogique",
			},
			documentary: {
				label: "Documentaire",
				description: "Observation concrète, ton ancré dans le réel",
			},
			construction: {
				label: "Travaux",
				description: "Chantier, progression physique, etapes visibles",
			},
			before_after: {
				label: "Avant / Après",
				description: "Transformation lisible, contraste début / fin",
			},
			restoration: {
				label: "Restauration",
				description: "Réparation, remise en état, matières et détail",
			},
			makeover: {
				label: "Makeover",
				description: "Upgrade visuel, reveal premium, transformation propre",
			},
			what_if: {
				label: "What If",
				description: "Hypothèse virale, divergence claire, hook rapide",
			},
			mashup: {
				label: "Mashup",
				description: "Collision d'univers ou d'époques, contraste fort",
			},
			absurd: {
				label: "Absurd",
				description: "Premisse absurde, energie virale, surprise immediate",
			},
			body: {
				label: "Body",
				description: "Sensations physiques, effets sur le corps, immersion",
			},
			mental: {
				label: "Mental",
				description: "État intérieur, perception, spirale émotionnelle",
			},
			pov: {
				label: "POV",
				description: "Tu vis la scene de l'interieur, en experience directe",
			},
			dreamcore: {
				label: "Dreamcore",
				description: "Rêve nostalgique, lieux vides, douceur étrange",
			},
			liminal: {
				label: "Liminal",
				description: "Espaces de transition vides, silence, malaise calme",
			},
			weirdcore: {
				label: "Weirdcore",
				description: "Internet bizarre, signalétique absurde, logique cassée",
			},
			analog_horror: {
				label: "Analog Horror",
				description: "VHS, archive sale, menace implicite, tension",
			},
			archive_vhs: {
				label: "Archive / VHS",
				description: "Document retrouvé, bande usée, reportage, preuve",
			},
			ps2: {
				label: "PS2",
				description: "Nostalgie jeu 2000s, low-poly, brouillard numérique",
			},
			disposable_film: {
				label: "Disposable Film",
				description: "Flash brut, photo vécue, grain, souvenir imparfait",
			},
			editorial: {
				label: "Editorial",
				description: "Mode, lumière sculptée, image premium très composée",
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
		},
	},
	videoStepFooter: { back: "Retour" },
	imagesStep: {
		generateMissing: (count) => `Générer les ${count} images manquantes`,
		notice: "Lance en un clic toutes les scenes encore sans image.",
		staleNotice: (count) =>
			`${count} image${count > 1 ? "s sont" : " est"} obsolète${count > 1 ? "s" : ""}. Regénère seulement ce qui doit être mis à jour.`,
		readyNotice:
			"Regenerer seulement les images a corriger puis lance les videos.",
		errorNotice:
			"Toutes les scènes ont échoué. Corrige un prompt puis relance scène par scène.",
		resumeCurrentStep: "Revenir à l'étape en cours",
		cancel: "Annuler",
		continue: "Continuer",
	},
	videosStep: {
		generate: "Générer la vidéo",
		regenerate: "Régénérer la vidéo",
		generateMissing: (count) => `Générer les ${count} vidéos manquantes`,
		notice:
			"Lance en un clic tous les clips encore manquants ou obsolètes avant la vidéo finale.",
		staleNotice: (count) =>
			`${count} vidéo${count > 1 ? "s sont" : " est"} obsolète${count > 1 ? "s" : ""}. Relance seulement les clips concernés avant l'assemblage.`,
		readyNotice: "Prévisualise les clips avant de lancer l'assemblage.",
		resumeCurrentStep: "Revenir à l'étape en cours",
		cancel: "Annuler",
		continue: "Continuer",
	},
	voicesStep: {
		noNarrationNotice:
			"Ce projet est en mode sans narration. Vérifie les scènes, puis passe directement aux images.",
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
		resumeCurrentStep: "Revenir à l'étape en cours",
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
		shareCopied: "Lien copié. Tu peux le coller dans TikTok, Reels ou Shorts.",
		shareUnavailable:
			"Le partage direct n'est pas disponible ici. Tu peux télécharger la vidéo ou copier le lien depuis un navigateur compatible.",
		shareTitle: "Vidéo Framly prête à partager",
		shareDescription: "Partage cette video sur TikTok, Reels ou Shorts.",
		download: "Télécharger",
		assemblyFailed: "Assemblage échoué",
		assemblyFailedDescription:
			"Les scènes sont générées mais la vidéo finale n'a pas pu être assemblée.",
		assembling: "Assemblage...",
		retryAssembly: "Réessayer l'assemblage",
		versionsTitle: "Historique des rendus",
		latestVersion: "Dernière version",
		versionLabel: (version) => `Version ${version}`,
		draftWarning: "Des modifications ne sont pas encore réassemblées",
		draftWarningDescription:
			"Une ancienne version finale existe encore. On met à jour le rendu avec tes dernières modifications.",
		openHistory: "Voir l'historique complet",
	},
};

const en: VideoUiCopy = {
	...fr,
	steps: ["Prompt", "Scenes", "Images", "Videos", "Final"],
	page: {
		newVideoTitle: "New video",
		newVideoSubtitle:
			"Choose a strong direction to guide the final look and atmosphere.",
		generateScenes: "Generate scenes",
		generatingScenes: "Generating scenes...",
		editBriefTitle: "Edit your brief",
		editBriefReviewSubtitle:
			"Here is the starting brief for this project. You are viewing the initial prompt without changing the current step.",
		editBriefRegenerateSubtitle:
			"Regenerate scenes on this same project without creating a new video.",
		regenerateScenes: "Regenerate scenes",
		regeneratingScenes: "Generating scenes...",
		returnToCurrentStep: "Return to the current step",
		draftModeNotice: (stepTitle) =>
			`Draft changes are pending. The next step to reapply is: ${stepTitle}.`,
		loadVideoError: "Unable to load the video",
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
			videoReady: "Video ready",
		},
		toasts: {
			generateVoiceError: "Unable to generate this voice.",
			generateMissingVoicesError: "Unable to generate the missing voices.",
			generateMissingImagesError: "Unable to generate all missing images.",
			cancelImagesSuccess:
				"Image generation cancelled after the current scene.",
			generateMissingVideosError: "Unable to generate all missing videos.",
			cancelVideosSuccess:
				"Video generation cancelled after the current scene.",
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
	},
	sceneGenerationCard: {
		regenerateImage: "Regenerate image",
		generateImage: "Generate image",
		regenerateVideo: "Regenerate video",
		generateVideo: "Generate video",
		videoNeedsRefresh: "Video needs refresh",
		generateImageFirstError: "Generate this scene image first.",
		imageGenerateError: "Unable to generate this image.",
		videoGenerateError: "Unable to generate this video.",
		imagePromptLabel: "Image prompt",
		videoPromptLabel: "Video prompt",
		imagePromptPlaceholder: "Describe the image to generate...",
		videoPromptPlaceholder: "Describe the animation to generate...",
		narrationLabel: "Narration",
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
		cancel: "Cancel",
		generatedVoiceHint:
			"Click the audio button on the left to listen to the generated voice.",
		narrationLimitHint: (maxCharacters, duration) =>
			`Estimated max ${maxCharacters} characters for ${duration}s.`,
		narrationCharactersRemaining: (remainingCharacters, maxCharacters) =>
			`${remainingCharacters} characters left out of ${maxCharacters}.`,
		narrationTooLong: (characterCount, maxCharacters) =>
			`Text too long: ${characterCount} characters for ${maxCharacters} max.`,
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
			"Video without background music for a drier, more minimal result.",
		noPlayer: "No preview",
		selected: "Selected",
		choose: "Choose",
		suggested: "Suggested",
		listening: "Playing...",
		preview: "Preview",
		noRecommendation:
			"No clear recommendation yet. Open the library to browse all tracks.",
		noSearchResultPrefix: "No track matches",
		imageStyleLabel: "Image style",
			imageStyleHelp: "Only changes the overall visual rendering of the image.",
			audioModeLabel: "Audio mode",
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
		subtitlesLabel: "Subtitles",
		subtitlesSaved: "Option saved on the video",
		subtitlesEnabled: "Enabled",
		subtitlesEnabledDescription:
			"Prepare synchronized subtitles inside the pipeline.",
			subtitlesDisabled: "Disabled",
			subtitlesDisabledDescription:
				"Generate the video without a subtitle layer.",
			targetDurationLabel: "Target duration",
			targetDurationHelp: "· think TikTok/Reels: 15 to 60 seconds",
			recommendedDurationBadge: "Recommended",
			recommendedDurationLabel: (duration) => `Recommended duration: ${duration}s`,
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
			archive_vhs: "Ex: Video found in an old mall",
			ps2: "Ex: Forgotten PS2 level in the fog",
			disposable_film: "Ex: Flash photos from a strange night",
			editorial: "Ex: Chic silhouette in an empty gas station",
		},
		categories: {
			explain: {
				label: "Explain",
				description: "Understand a topic, a cause, or a mechanism",
			},
			transform: {
				label: "Transform",
				description: "Show physical progression or a before / after",
			},
			atmosphere: {
				label: "Atmosphere",
				description: "Build a mood, a place, a texture",
			},
			concept: {
				label: "Concept",
				description: "Viral idea, world collision, sharp hypothesis",
			},
			feel: {
				label: "Feel",
				description: "Make an inner state or sensation felt",
			},
		},
		visualStyles: {
			none: {
				label: "General",
				description: "Clear explanation without a heavy imposed treatment",
			},
			historical: {
				label: "Historical",
				description: "Dates, actors, causes, and concrete mechanisms",
			},
			science: {
				label: "Science",
				description: "Clear educational logic, readable mechanisms",
			},
			documentary: {
				label: "Documentary",
				description: "Observed reality, grounded evidence, real-world framing",
			},
			construction: {
				label: "Construction",
				description:
					"Visible build stages, chantier realism, physical progress",
			},
			before_after: {
				label: "Before / After",
				description: "Clear transformation between start and finish",
			},
			restoration: {
				label: "Restoration",
				description: "Repair, recovery, materials, tactile progression",
			},
			makeover: {
				label: "Makeover",
				description: "Polished upgrade, premium reveal, visual improvement",
			},
			what_if: {
				label: "What If",
				description: "Viral hypothesis, clear divergence, quick hook",
			},
			mashup: {
				label: "Mashup",
				description: "World or era collision, impossible contrast",
			},
			absurd: {
				label: "Absurd",
				description: "Wild premise, fast surprise, strong viral energy",
			},
			body: {
				label: "Body",
				description: "Physical sensation, body signals, immersive effects",
			},
			mental: {
				label: "Mental",
				description: "Inner state, perception shift, emotional spiral",
			},
			pov: {
				label: "POV",
				description: "First-person experience, direct subjective immersion",
			},
			dreamcore: {
				label: "Dreamcore",
				description: "Nostalgic dream, empty places, uncanny softness",
			},
			liminal: {
				label: "Liminal",
				description: "Empty transition spaces, silence, quiet discomfort",
			},
			weirdcore: {
				label: "Weirdcore",
				description: "Weird internet, absurd signage, broken logic",
			},
			analog_horror: {
				label: "Analog Horror",
				description: "VHS, dirty archive, implicit threat, tension",
			},
			archive_vhs: {
				label: "Archive / VHS",
				description: "Recovered document, worn tape, report, evidence",
			},
			ps2: {
				label: "PS2",
				description: "2000s game nostalgia, low-poly, digital fog",
			},
			disposable_film: {
				label: "Disposable Film",
				description: "Raw flash, lived-in photo, grain, imperfect memory",
			},
			editorial: {
				label: "Editorial",
				description: "Fashion, sculpted light, premium composed image",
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
		},
	},
	videoStepFooter: { back: "Back" },
	imagesStep: {
		generateMissing: (count) => `Generate ${count} missing images`,
		notice: "Generate every scene still missing an image in one click.",
		staleNotice: (count) =>
			`${count} image${count > 1 ? "s are" : " is"} outdated. Regenerate only what needs to be refreshed.`,
		readyNotice:
			"Only regenerate the images that need fixes, then start videos.",
		errorNotice:
			"All scenes failed. Fix one prompt and relaunch them scene by scene.",
		resumeCurrentStep: "Return to the current step",
		cancel: "Cancel",
		continue: "Continue",
	},
	videosStep: {
		generate: "Generate video",
		regenerate: "Regenerate video",
		generateMissing: (count) => `Generate ${count} missing videos`,
		notice:
			"Generate every missing or outdated clip before the final video in one click.",
		staleNotice: (count) =>
			`${count} video${count > 1 ? "s are" : " is"} outdated. Relaunch only the affected clips before assembly.`,
		readyNotice: "Preview the clips before launching assembly.",
		resumeCurrentStep: "Return to the current step",
		cancel: "Cancel",
		continue: "Continue",
	},
	voicesStep: {
		noNarrationNotice:
			"This project is in no-narration mode. Review the scenes, then go straight to images.",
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
		resumeCurrentStep: "Return to the current step",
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
		readyTitle: "Video ready!",
		readySubtitle: "Download or share directly to TikTok, Reels, or Shorts.",
		newVideo: "New video",
		share: "Share",
		sharing: "Sharing...",
		shareCopied: "Link copied. You can paste it into TikTok, Reels, or Shorts.",
		shareUnavailable:
			"Direct sharing is not available here. You can download the video or copy the link from a compatible browser.",
		shareTitle: "Framly video ready to share",
		shareDescription: "Share this video to TikTok, Reels, or Shorts.",
		download: "Download",
		assemblyFailed: "Assembly failed",
		assemblyFailedDescription:
			"The scenes were generated but the final video could not be assembled.",
		assembling: "Assembling...",
		retryAssembly: "Retry assembly",
		versionsTitle: "Render history",
		latestVersion: "Latest version",
		versionLabel: (version) => `Version ${version}`,
		draftWarning: "Some changes have not been re-assembled yet",
		draftWarningDescription:
			"An older final version still exists. We are updating the render with your latest changes.",
		openHistory: "View full history",
	},
};

export function getVideoUiCopy(language: AppLanguage) {
	return language === "en" ? en : fr;
}
