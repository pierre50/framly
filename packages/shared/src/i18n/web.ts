const frCopy = {
	app: {
		metadata: {
			title: "Framly | Studio de vidéos courtes générées par IA",
			description:
				"Créez des vidéos courtes à partir d'un simple prompt. Framly génère les scènes, la voix off, les images, les clips et l'assemblage final.",
		},
		betaBanner: {
			message:
				"Framly est en phase beta. Les fonctionnalites et tarifs peuvent changer.",
			learnMore: "En savoir plus",
		},
		maintenance: {
			title: "Maintenance en cours",
			description:
				"Framly est temporairement indisponible pour des operations de maintenance. Nous faisons notre maximum pour retablir le service rapidement.",
			urgentQuestion: "Une question urgente ?",
		},
		publicLayout: {
			backToSite: "Retour au site",
		},
		ui: {
			secureMedia: {
				analyzing: "Analyse du media...",
				loadError: "Impossible de charger le media",
				alt: "Media securise",
			},
			uploadDropzone: {
				title: "Deposez des fichiers ici",
				loading: "Envoi en cours...",
			},
			searchInput: {
				clear: "Effacer la recherche",
			},
			dialog: {
				close: "Fermer",
			},
			passwordInput: {
				show: "Afficher le mot de passe",
				hide: "Masquer le mot de passe",
			},
			printLayout: {
				defaultFileName: "rapport-framly",
				defaultHeader: "Rapport d'expertise",
				generatedOn: "Généré le",
				footerNotice:
					"Framly © 2026 - Analyse de données certifiée. Ce document est une estimation basée sur une analyse IA.",
				downloadPdf: "Télécharger au format PDF",
			},
		},
		context: {
			videos: {
				deleteSuccess: "Projet vidéo supprimé",
				deleteError: "Echec de la suppression",
				favoriteUpdateError: "Impossible de mettre a jour le favori",
				archiveError: "Impossible d'archiver le projet",
				restoreError: "Impossible de restaurer le projet",
			},
			user: {
				providerError:
					"useUser doit etre utilise a l'interieur de UserProvider",
			},
			language: {
				providerError:
					"useLanguage doit etre utilise a l'interieur de LanguageProvider",
			},
		},
		hooks: {
			videoPolling: {
				networkError: "Erreur reseau",
			},
		},
		languageToggle: {
			label: "Langue",
			updateError: "Impossible de mettre a jour la langue.",
			options: {
				fr: "Français",
				en: "English",
			},
		},
	},
	auth: {
		loading: "Chargement...",
		loginPage: {
			signupIntro: "Creez votre compte expert en quelques secondes",
			loginIntro: "Heureux de vous revoir !",
			errors: {
				otpExpired:
					"Le lien de verification a expire. Demandez un nouveau lien.",
				otpInvalid: "Le lien de verification est invalide.",
				noCode: "Code d'authentification manquant.",
				fallbackPrefix: "Erreur d'authentification:",
			},
			requestNewLink: "Demander un nouveau lien",
		},
		authForm: {
			or: "Ou",
			noAccount: "Pas encore de compte ? Inscrivez-vous",
			hasAccount: "Deja un compte ? Connectez-vous",
		},
		guard: {
			checkingAccess: "Verification de l'acces...",
		},
		googleButton: {
			continueWithGoogle: "Continuer avec Google",
			or: "Ou",
		},
		identityFields: {
			firstName: "Prenom",
			lastName: "Nom",
		},
		loginForm: {
			email: "Email",
			password: "Mot de passe",
			enterEmail: "Veuillez entrer votre email.",
			invalidEmail: "Email invalide.",
			resetLinkSent: "Lien de reinitialisation envoye !",
			resetEmailError: "Erreur lors de l'envoi de l'email",
			missingCredentials: "Email ou mot de passe manquant.",
			invalidCredentials: "Email ou mot de passe incorrect",
			emailPlaceholder: "expert@framly.com",
			sending: "Envoi...",
			forgotPassword: "Mot de passe oublie ?",
			submit: "Se connecter",
		},
		passwordRequirements: {
			minLength: "Au moins 8 caracteres",
			uppercase: "Au moins 1 majuscule (A-Z)",
			lowercase: "Au moins 1 minuscule (a-z)",
			number: "Au moins 1 chiffre (0-9)",
		},
		validation: {
			password: {
				minLength: "Minimum 8 caracteres requis",
				regex: "Au moins 1 majuscule, 1 minuscule et 1 chiffre requis",
			},
			email: {
				invalid: "Email invalide",
				required: "Email requis",
				alias: "Les alias email (avec +) ne sont pas acceptes.",
			},
			firstName: {
				required: "Prenom requis",
			},
			lastName: {
				required: "Nom requis",
			},
		},
		signUpForm: {
			passwordRulesError: "Le mot de passe ne respecte pas tous les criteres",
			invalidForm: "Veuillez remplir correctement tous les champs.",
			signupError: "Erreur lors de l'inscription",
			email: "Email",
			invalidEmail: "Email invalide",
			password: "Mot de passe",
			passwordPlaceholder: "Au moins 8 caracteres",
			confirmPassword: "Confirmation",
			confirmPasswordPlaceholder: "Retapez votre mot de passe",
			passwordMismatch: "Les mots de passe ne correspondent pas",
			submit: "Créer mon compte",
		},
		verifyEmail: {
			title: "Verifiez vos emails",
			descriptionPrefix: "Un lien de confirmation a ete envoye a",
			accountActivated:
				"Votre compte sera active des que vous aurez clique sur le lien.",
			backToLogin: "Retour a la connexion",
		},
		session: {
			googleFailed: "Echec de la connexion avec Google",
			otpExpired: "Le lien a expire",
			otpInvalid: "Le lien est invalide",
			authFailed: "Erreur d'authentification",
			finalizing: "Finalisation en cours...",
		},
		resetPassword: {
			passwordRulesError: "Le mot de passe ne respecte pas tous les criteres",
			errorPrefix: "Erreur :",
			invalidLinkEmail:
				"Lien invalide. Assurez-vous d'avoir clique sur le lien recu par email.",
			invalidLinkExpired: "Lien invalide ou expire.",
			updateSuccessToast: "Mot de passe mis a jour avec succes !",
			updateErrorToast:
				"Erreur lors de la mise a jour. Le lien a peut-etre expire.",
			successTitle: "Mot de passe mis a jour !",
			successDescription:
				"Votre nouveau mot de passe est pret. Redirection vers la connexion...",
			invalidLinkTitle: "Lien invalide",
			backToLogin: "Retour a la connexion",
			title: "Nouveau mot de passe",
			description:
				"Choisissez un mot de passe securise pour votre compte Framly.",
			passwordLabel: "Nouveau mot de passe",
			passwordPlaceholder: "Au moins 8 caracteres",
			submit: "Mettre a jour le mot de passe",
		},
	},
	authenticatedLayout: {
		header: {
			title: "Tableau de bord",
			welcomePrefix: "Bienvenue,",
			defaultUser: "Expert",
		},
		sidebar: {
			dashboard: "Dashboard",
			videos: "Projets",
			credits: "Credits",
			favorites: "Favoris",
			recentVideos: "Projets récents",
			beta: "Version Beta",
		},
		preparingSpace: "Preparation de votre espace...",
	},
	dashboard: {
		newVideo: {
			label: "Nouveau projet",
		},
		videoList: {
			noFavoriteVideos: "Aucun projet favori",
			noRecentProjects: "Aucun projet récent",
			allVideos: "Voir tous les projets",
		},
		videoListArchived: {
			noErrorTitle: "Aucune erreur",
			noErrorDescription: "Tous vos projets ont été générés avec succès.",
			errorCountSuffix: "en erreur",
			errorDescription:
				"Ces projets ont échoué. Vous pouvez les supprimer ou les relancer.",
		},
		navUser: {
			defaultUser: "Utilisateur",
			settings: "Paramètres",
			contactUs: "Nous contacter",
			logout: "Se déconnecter",
		},
		videoItem: {
			templateLabels: {
				educatif: "Animation 3D",
				cinema: "Realiste",
				anime: "Illustration 2D",
			},
			statusLabels: {
				setup_draft: "Brouillon",
				pending: "En attente",
				storyboard_ready: "Storyboard",
				decomposing: "Génération...",
				generating_storyboard: "Storyboard...",
				generating_audio: "Voix...",
				audio_ready: "Voix prêtes",
				generating_images: "Images...",
				images_ready: "Images prêtes",
				generating_videos: "Videos...",
				videos_ready: "Vidéos prêtes",
				assembling: "Finalisation...",
				done: "Terminee",
				error: "Erreur",
			},
			previewAvailable: "Preview disponible",
			delete: "Supprimer le projet",
			deleteTitle: "Supprimer le projet vidéo ?",
			deleteDescription:
				"Cette action est irreversible. Le projet vidéo, ses rendus finaux et tous ses jobs associes seront definitivement supprimes.",
			cancel: "Annuler",
		},
		hub: {
			empty: {
				badge: "Studio video IA",
				title: "Transforme une idee en video prete a partager",
				description:
					"Redige un prompt, laisse Framly generer les scenes, la voix off et l'assemblage, puis affine le resultat depuis ton espace.",
				stateTitle: "Aucun projet pour le moment",
				stateDescription:
					"Commence par un premier sujet. En quelques étapes, tu obtiens un script, des scènes et une vidéo finale prête à partager.",
				action: "Créer mon premier projet",
			},
			overview: {
				badge: "Vue d'ensemble",
				title: "Ton espace de creation video est pret",
				description:
					"Retrouve ce qui est en cours, relance rapidement un projet et garde un œil sur tes derniers projets.",
				resumeGeneration: "Reprendre la generation",
				viewAllVideos: "Voir tous les projets",
				metrics: {
					credits: "Credits restants",
					totalVideos: "Projets totaux",
					inProgress: "En cours",
					completed: "Terminees",
					errors: "En erreur",
				},
				recentVideos: {
					title: "Projets récents",
					description: "Les derniers projets créés dans ton espace.",
					viewAll: "Tout voir",
					loading: "Chargement des projets...",
				},
				nextActions: {
					title: "A faire maintenant",
					description: "Les raccourcis les plus utiles pour avancer vite.",
					newVideoTitle: "Créer un nouveau projet",
					newVideoDescription:
						"Pars d'un prompt et genere une nouvelle structure de scenes.",
					newVideoAction: "Nouveau projet",
					watchProcessingTitle: "Surveiller les traitements",
					noGenerationInProgress: "Aucune generation en cours pour le moment.",
					handleErrorsTitle: "Traiter les erreurs",
					noErrors: "Aucune erreur detectee sur tes derniers projets.",
				},
			},
		},
	},
	videos: {
		list: {
			title: "Mes projets",
			subtitle: "Retrouvez et gérez l'ensemble de vos projets générés.",
			tabs: {
				active: "Actifs",
				archived: "Archivés",
				favorites: "Favoris",
				errors: "Erreurs",
			},
			archivedBadge: "Archivé",
			searchPlaceholder: "Rechercher un projet...",
			loading: "Chargement...",
			empty: {
				title: "Aucun projet",
				description: "Générez votre premier projet depuis le dashboard.",
			},
			count: (count: number) => `${count} projet${count > 1 ? "s" : ""}`,
			noResults: {
				title: "Aucun résultat",
				description: (term: string) =>
					`Aucun projet ne correspond à "${term}".`,
			},
			noFavorites: {
				title: "Aucun favori",
				description: (term: string) =>
					term
						? `Aucun favori ne correspond a "${term}".`
						: "Ajoute des projets en favori pour les retrouver ici.",
			},
			noArchived: {
				title: "Aucun projet archivé",
				description:
					"Archive tes anciens essais ou brouillons pour les retrouver ici.",
			},
		},
		detail: {
			generatingTitle: "Projet en cours",
			idPrefix: "Projet :",
			tabs: {
				create: "Studio",
				brief: "Brief",
				history: "Historique",
				ai: "Journal",
				settings: "Réglages",
			},
			brief: {
				title: "Brief du projet",
				subtitle:
					"Retrouvez ici le brief initial qui a servi de base créative au projet.",
				backToCreate: "Retour au studio",
			},
			history: {
				title: "Historique du projet",
				subtitle:
					"Retrouvez les versions finales déjà assemblées pour ce projet.",
				empty: "Aucune version finale n'a encore ete assemblee.",
				backToCreate: "Retour au studio",
			},
			ai: {
				title: "Journal IA",
				subtitle:
					"Consultez les appels API liés à ce projet, avec prompts finaux, tokens, coûts et métadonnées techniques.",
				empty: "Aucun appel IA n'a encore été journalisé pour ce projet.",
				backToCreate: "Retour au studio",
				status: {
					success: "Succès",
					error: "Erreur",
				},
				requestKinds: {
					initial: "Appel initial",
					jsonRetry: "Retry JSON",
					speechRewrite: "Réécriture parole",
					safetyRewrite: "Réécriture sécurité",
					mediaPrompts: "Prompts média",
					visualBible: "Bible visuelle",
				},
				summary: {
					title: "Récapitulatif des appels",
					description: ({
						logged,
						estimated,
						total,
					}: {
						logged: number;
						estimated: number;
						total: number;
					}) =>
						`Coûts calculés sur ${logged + estimated}/${total} appels (${logged} renseignés, ${estimated} estimés).`,
					totalCost: "Coût total",
					totalTokens: "Tokens total",
					tokenBreakdown: ({
						input,
						output,
					}: {
						input: number;
						output: number;
					}) =>
						`${input.toLocaleString("fr-FR")} entrée / ${output.toLocaleString("fr-FR")} sortie`,
					callCount: "Appels",
					errorCount: "Erreurs",
					averageLatency: "Latence moy.",
				},
				cards: {
					step: "Étape",
					scene: "Scène",
					tokens: "Tokens",
					latency: "Latence",
					model: "Modèle",
					provider: "Provider",
					startedAt: "Date",
					cost: "Coût approx.",
					response: "Réponse",
					systemPrompt: "System prompt",
					userPrompt: "User prompt",
					finalPrompt: "Prompt final",
					requestPayload: "Payload requête",
					responsePayload: "Payload réponse",
					error: "Erreur",
					metadata: "Métadonnées",
				},
			},
			settings: {
				title: "Réglages du projet",
				subtitle:
					"Renommez ce projet et gérez ses actions sensibles au même endroit.",
				nameLabel: "Nom du projet",
				namePlaceholder: "Mon projet",
				nameHelper:
					"Utilisez un nom court et reconnaissable pour retrouver ce projet plus vite.",
				save: "Enregistrer",
				saveSuccess: "Nom du projet mis à jour",
				saveError: "Impossible de mettre à jour le nom du projet",
				archive: {
					title: "Archive du projet",
					helper:
						"Les projets archivés disparaissent du dashboard, des favoris et des listes actives, sans perdre leurs rendus ni leurs publications.",
					activeDescription:
						"Ce projet est visible dans les espaces actifs du studio.",
					archivedDescription:
						"Ce projet est archivé et reste consultable depuis l'onglet Archivés.",
					archive: "Archiver le projet",
					restore: "Restaurer le projet",
					archiveSuccess: "Projet archivé",
					archiveError: "Impossible d'archiver le projet",
					restoreSuccess: "Projet restauré",
					restoreError: "Impossible de restaurer le projet",
				},
				publications: {
					title: "Publications",
					subtitle:
						"Ajoute plusieurs liens publiés pour ce projet et suis leurs métriques au même endroit.",
					summary: (count: number, views: number) =>
						`${count} publication${count > 1 ? "s" : ""} • ${views.toLocaleString("fr-FR")} vues`,
					platformLabel: "Plateforme",
					urlLabel: "Lien publié",
					urlPlaceholder: "https://...",
					publicationTitleLabel: "Titre publié",
					publicationTitlePlaceholder: "Titre visible sur la plateforme",
					publishedAtLabel: "Date de publication",
					viewCountLabel: "Vues",
					likeCountLabel: "Likes",
					commentCountLabel: "Commentaires",
					add: "Ajouter la publication",
					save: "Enregistrer",
					delete: "Supprimer",
					openLink: "Ouvrir le lien",
					empty:
						"Aucune publication enregistrée pour ce projet pour le moment.",
					createSuccess: "Publication ajoutée",
					createError: "Impossible d'ajouter la publication",
					saveSuccess: "Publication mise à jour",
					saveError: "Impossible de mettre à jour la publication",
					deleteSuccess: "Publication supprimée",
					deleteError: "Impossible de supprimer la publication",
					platforms: {
						tiktok: "TikTok",
						youtube_short: "YouTube Shorts",
						youtube: "YouTube",
					},
				},
				dangerZoneTitle: "Supprimer ce projet",
				dangerZoneDescription:
					"Supprime définitivement ce projet, ses rendus finaux et ses assets.",
				confirmValue: "SUPPRIMER",
			},
		},
	},
	settings: {
		layout: {
			title: "Paramètres du compte",
			subtitle: "Gerez vos preferences et votre compte",
			logout: "Deconnexion",
			tabs: {
				profile: "Profil",
				audio: "Audio",
				billing: "Facturation",
				security: "Sécurité",
			},
		},
		profile: {
			title: "Informations personnelles",
			description:
				"Ces informations sont utilisees pour personnaliser votre espace et vos generations.",
			emailLabel: "Email",
			emailReadonly: "L'email ne peut pas etre modifie pour le moment.",
			save: "Enregistrer les modifications",
			saveSuccess: "Profil mis a jour !",
			saveError: "Erreur lors de la sauvegarde",
		},
		audio: {
			title: "Musiques et ambiances",
			description:
				"Ajoute tes propres musiques pour les réutiliser dans le setup des projets.",
			uploadTitle: "Déposer une musique",
			uploadDescription:
				"Formats acceptés : MP3, WAV, M4A ou OGG. Une musique à la fois.",
			emptyTitle: "Aucune musique enregistrée",
			emptyDescription:
				"Upload une première musique pour la retrouver dans tes réglages de projet.",
			libraryTitle: "Ma bibliothèque",
			preview: "Aperçu",
			delete: "Supprimer",
			uploadSuccess: "Musique ajoutée",
			uploadError: "Impossible d'ajouter cette musique",
			deleteSuccess: "Musique supprimée",
			deleteError: "Impossible de supprimer cette musique",
			durationUnknown: "Durée inconnue",
			openInSetup: "Disponible ensuite dans le setup projet",
		},
		pricing: {
			toasts: {
				success: "Paiement confirme, vos credits ont ete ajoutes.",
				canceled: "Paiement annule.",
				checkoutError: "Erreur lors de l'initialisation du paiement",
				portalError: "Impossible d'ouvrir le portail de facturation",
			},
			plans: {
				free: {
					title: "Starter",
					subtitle: "1 video test offerte pour decouvrir le studio",
					unit: "/toujours",
					features: [
						"5 credits offerts a l'inscription",
						"{videoProjectCreditCost} credits = 1 nouveau projet video",
						"Creation de videos a partir d'un prompt",
						"Templates educatif, cinema et anime",
						"Suivi des etapes de generation",
						"Assemblage video final",
					],
				},
				subscription: {
					pro: {
						title: "Pro",
						subtitle:
							"Accompagnement, support prioritaire et facturation dediee",
						unit: "/mois",
						features: [
							"Support prioritaire",
							"Suivi de compte dedie",
							"Facturation Stripe centralisee",
							"Acces anticipe aux evolutions du studio",
						],
					},
				},
			},
			hero: {
				badge: "Credits video",
				title: "Votre solde actuel",
				description:
					"Framly fonctionne aujourd'hui principalement par credits: 5 credits sont consommes a chaque creation d'un nouveau projet video.",
				primaryCta: "Lancer un nouveau projet",
				statLabel: "Credits disponibles",
				statDescription:
					"Le compte gratuit inclut {includedCredits} credits au depart, soit 1 video test. Rechargez uniquement quand vous en avez besoin.",
				points: [
					"Paiement one-shot via Stripe, sans abonnement obligatoire",
					"Les credits restants restent sur votre compte",
					"Les packs sont penses pour la creation ponctuelle ou recurrente",
				],
				footer:
					"Les credits ne disparaissent pas tant qu'ils ne sont pas consommes par un nouveau projet.",
			},
			packs: {
				title: "Acheter des credits",
				description: "Choisissez un pack adapte a votre rythme de production.",
				metaSuffix: "credits • recharge",
				highlight: "Populaire",
				buttonLabel: "Acheter {price}€",
				items: {
					"starter-20": {
						title: "Boost",
						description:
							"4 videos environ pour relancer la machine sans engagement.",
					},
					"creator-50": {
						title: "Creator",
						description:
							"10 videos environ, le meilleur equilibre pour une production reguliere.",
					},
					"studio-120": {
						title: "Studio",
						description:
							"24 videos environ pour les grosses series ou la production en equipe.",
					},
				},
			},
			howItWorks: {
				title: "Comment fonctionne la facturation",
				description: "Un cadre simple pour garder la creation previsible.",
				steps: [
					"5 credits correspondent a 1 nouveau projet video cree dans le studio.",
					"Vous pouvez ensuite reprendre ce projet, generer les medias et finaliser l'assemblage sans repayer ce lancement initial.",
					"Le meilleur point d'entree reste le compte Starter avec 1 video test offerte, puis un achat ponctuel quand le stock baisse.",
				],
			},
			subscription: {
				title: "Besoin d'un abonnement ?",
				description:
					"Pour l'instant, Framly privilegie un modele a la consommation. L'abonnement convient surtout aux equipes qui produisent en volume et veulent un accompagnement dedie.",
				cards: [
					{
						title: "Accompagnement studio",
						description:
							"Configuration Stripe, support prioritaire et suivi produit.",
					},
					{
						title: "Activation au bon moment",
						description:
							"On peut cadrer une formule quand vos usages deviennent recurrents, sans forcer un abonnement trop tot.",
					},
				],
				footer:
					"Si vous produisez chaque semaine, ecrivez-nous et on structure une offre adaptee.",
				cta: "Contacter l'equipe",
			},
			portal: {
				title: "Facturation & Portail",
				description: "Retrouvez vos factures et gerez votre moyen de paiement.",
				button: "Gerer sur Stripe",
			},
		},
		security: {
			passwordTitle: "Mot de passe",
			passwordDescription:
				"Mettez a jour votre mot de passe pour securiser votre compte.",
			deleteSuccess: "Compte supprime avec succes",
			deleteError: "Erreur lors de la suppression du compte",
			dangerZone: {
				title: "Supprimer mon compte",
				description:
					"Cette action est definitive. Vous perdrez l'acces a vos videos et a votre espace.",
				buttonText: "Supprimer mon compte",
				dialogTitle: "Suppression definitive du compte",
				dialogDescription:
					"Êtes-vous sûr ? Cette action supprimera votre profil, vos vidéos et vos crédits restants.",
				confirmHintPrefix: "Pour confirmer, veuillez saisir",
				confirmLabel: "Confirmation de securite",
				confirmMismatch: "Le texte ne correspond pas",
				cancel: "Annuler",
				confirmDelete: "Confirmer la suppression",
			},
			changePassword: {
				trigger: "Modifier le mot de passe",
				title: "Sécurité",
				description: "Modifiez votre mot de passe pour securiser votre acces.",
				currentPassword: "Mot de passe actuel",
				newPassword: "Nouveau mot de passe",
				confirmPassword: "Confirmation",
				passwordRulesError: "Le mot de passe ne respecte pas tous les criteres",
				passwordMismatch: "Les mots de passe ne correspondent pas",
				newPasswordPlaceholder: "Au moins 8 caracteres",
				confirmPasswordPlaceholder: "Retapez votre nouveau mot de passe",
				save: "Sauvegarder",
				success: "Mot de passe mis a jour.",
				error: "Erreur de mise a jour",
			},
		},
	},
	support: {
		layout: {
			title: "Support & Assistance",
			subtitle:
				"Une question sur le produit ou votre compte ? Envoyez-nous un message.",
		},
		page: {
			emailTitle: "Email",
			responseTitle: "Réponse",
			responseDelay: "24-48h ouvres",
			faqTitle: "FAQ",
			faqDescription: "Consultez nos réponses",
			formTitle: "Envoyez-nous un message",
			defaultSubject: "Support Framly",
		},
	},
	contactForm: {
		invalidForm: "Veuillez remplir correctement tous les champs.",
		success: "Message envoye !",
		error: "Erreur lors de l'envoi",
		sentTitle: "C'est envoye !",
		sentDescription:
			"Merci pour votre message. Nous reviendrons vers vous tres rapidement.",
		sendAnother: "Envoyer un autre message",
		nameLabel: "Votre nom",
		nameError: "Nom trop court",
		namePlaceholder: "Jean Dupont",
		emailLabel: "Email",
		emailError: "Email invalide",
		emailPlaceholder: "jean@entreprise.fr",
		subjectLabel: "Sujet",
		subjectPlaceholder: "Comment pouvons-nous vous aider ?",
		messageLabel: "Message",
		messageError: "Minimum 10 caracteres",
		messagePlaceholder: "Dites-nous en plus sur votre besoin...",
		submit: "Envoyer mon message",
	},
	marketing: {
		nav: {
			links: [
				{ name: "Workflow", href: "/#workflow-studio" },
				{ name: "Tarifs", href: "/pricing" },
				{ name: "FAQ", href: "/faq" },
			],
			login: "Connexion",
			createProject: "Créer une vidéo",
			menuAriaLabel: "Menu",
		},
		hero: {
			eyebrow: {
				label: "Creator video studio",
				accent: "Reels, Shorts, TikTok",
			},
			titleStart: "Des vidéos qui ressemblent à de vraies",
			titleHighlight: "sorties de créateurs.",
			description:
				"Framly aide les créateurs, influenceurs et équipes social media à transformer une idée en reel, short ou TikTok avec une direction visuelle nette, une structure lisible et un rendu prêt à publier.",
			trailer: {
				badge: "Hero trailer",
				eyebrow: "Séquence",
				format: "9:16 / Trailer",
				slides: [
					{
						title: "Des hooks qui arrêtent le scroll.",
						description:
							"Une ouverture courte, lisible et pensée pour capter l'attention dès la première seconde.",
					},
					{
						title: "Des sorties pensées pour Reels, Shorts et TikTok.",
						description:
							"Le rendu garde les codes des plateformes, sans tomber dans le mockup générique d'outil IA.",
					},
					{
						title: "Une idée devient une vraie cadence de contenu.",
						description:
							"Le but n'est pas juste une vidéo. Le but est d'avoir une base qui aide à publier plus souvent.",
					},
				],
			},
			microStats: [
				{ value: "1 prompt", label: "Point de départ" },
				{ value: "3-7 scènes", label: "Cadence native" },
				{ value: "MP4 final", label: "Prêt à poster" },
			],
		},
		creatorProof: {
			eyebrow: "Pensé pour la creator economy",
			title: "Un studio qui comprend vraiment les codes du short-form.",
			description:
				"Le sujet n'est pas juste de générer. Le sujet, c'est de tenir une cadence, tester des angles et sortir un rendu qui fasse moins template et plus vraie sortie de créateur.",
			audiences: [
				{
					label: "Use case 01",
					title: "Influenceurs et personal brands",
					description:
						"Pour transformer une idée, un angle ou une anecdote en vidéo courte prête à capter l'attention.",
				},
				{
					label: "Use case 02",
					title: "Créateurs faceless et storytelling",
					description:
						"Pour publier plus souvent sans monter chaque variation à la main.",
				},
				{
					label: "Use case 03",
					title: "Studios social media",
					description:
						"Pour sortir plus vite des séries, des tests de hooks et des concepts vertical-first.",
				},
			],
			signals: [
				"Angles testables en série",
				"Rendus taillés pour le mobile",
				"Workflow visuel plus crédible",
				"Plus simple à itérer",
			],
		},
		heroInteractive: {
			badges: {
				studio: "Studio video IA",
				format: "Vertical 9:16",
				scenes: "3 a 10 scenes",
			},
			title: "Un seul prompt pour lancer tout le workflow",
			description:
				"Choisissez un style, un personnage central et une langue, puis laissez Framly produire les scenes, l'audio, les images, les clips et l'assemblage.",
			cards: [
				{
					title: "Educatif",
					description: "Pour l'histoire, la science et les formats explains.",
				},
				{
					title: "Cinema",
					description: "Pour les recits plus dramatiques et immersifs.",
				},
				{
					title: "Anime",
					description: "Pour les univers pop culture et gaming.",
				},
			],
			primaryCta: "Créer ma première vidéo",
			secondaryCta: "Voir les tarifs",
			previewTitle: "Aperçu de génération",
			previewBadge: "En quelques etapes",
			workflowSteps: [
				{
					title: "Vous decrivez l'idee",
					description:
						"Exemple: histoire, science, storytelling, pop culture ou narration dramatique.",
				},
				{
					title: "Framly construit les scenes",
					description:
						"Le studio prepare le script, les durees, les prompts d'image et la structure de chaque scene.",
				},
				{
					title: "Le studio genere la video finale",
					description:
						"Vous suivez l'avancement et finalisez l'assemblage dans votre espace de creation.",
				},
			],
			callout:
				"1 video test offerte, puis des packs de credits pour continuer a produire au bon rythme.",
		},
		modeSelect: {
			estimation: {
				title: "Estimer un projet",
				description: "Obtenez un budget estimatif detaille grace a notre IA.",
			},
			devis: {
				title: "Analyser des devis",
				description:
					"Verifiez vos devis PDF : prix, SIRET, assurances, oublis.",
			},
		},
		cta: {
			titleStart: "Passez d'une intuition a un",
			titleHighlight: "vrai rythme de publication.",
			description:
				"Le but n'est pas juste de générer une vidéo. Le but est de vous donner un studio pour tester plus d'idées, garder une cadence et sortir des rendus qui tiennent la route.",
			stats: [
				{ value: "1 vidéo test", label: "Pour démarrer" },
				{ value: "Workflow complet", label: "Du brief au MP4" },
				{ value: "Cadence creator", label: "Pensé social first" },
			],
			primaryCta: "Créer ma première vidéo",
			secondaryCta: "Voir les packs",
			footnote:
				"Commencez avec une vidéo test offerte, puis rechargez en crédits selon votre rythme de publication.",
		},
		contact: {
			page: {
				titleStart: "Une question sur",
				titleHighlight: "votre studio video ?",
				description:
					"Produit, pricing, feedback, support ou partenariat: ecrivez-nous et on vous repond avec le bon contexte.",
			},
			title: "Pourquoi nous contacter ?",
			reasons: [
				{
					title: "Support produit",
					description:
						"On vous aide a comprendre le workflow, les etapes et les bons reglages pour vos videos.",
				},
				{
					title: "Questions compte & pricing",
					description:
						"Besoin d'aide sur votre offre, vos generations ou votre acces Stripe ? On vous repond rapidement.",
				},
				{
					title: "Feedback & partenariats",
					description:
						"Vous testez Framly pour un usage contenu, media ou agence ? Parlons-en.",
				},
			],
			email: "Email",
			response: "Réponse",
			responseDelay: "Sous 24-48h",
			formTitle: "Envoyez-moi un message",
			formDescription: "On revient vers vous avec une réponse personnalisée.",
			defaultSubject: "Assistance Framly",
		},
		features: {
			eyebrow: "Pourquoi les créateurs y gagnent",
			title: "Plus d'angles à tester, moins d'étapes à bricoler.",
			description:
				"Chaque bloc sert le même but: trouver le bon angle, garder une direction visuelle claire et sortir plus vite quelque chose de publiable.",
			cards: [
				{
					title: "Un système pour multiplier les angles",
					description:
						"Un même concept peut devenir plusieurs sorties plus facilement, avec une structure déjà pensée pour le scroll.",
					items: [
						"Tester plusieurs hooks plus vite",
						"Transformer un sujet en série",
						"Varier le ton sans repartir de zéro",
						"Garder une lecture mobile immédiate",
					],
				},
				{
					title: "Un rendu qui parle le langage des plateformes",
					description:
						"Le studio assemble des éléments conçus pour du vertical, avec rythme, lisibilité et cohérence de sortie.",
					items: [
						"Story beats pensés short-form",
						"Clips et images alignés au style",
						"Assemblage final prêt à publier",
						"Direction visuelle plus premium",
					],
				},
				{
					title: "Une chaîne créative plus fluide",
					description:
						"Framly garde la main sur la mécanique pendant que vous restez concentré sur l'angle, le rythme et le résultat final.",
					items: [
						"Storyboard avant production",
						"Édition et régénération scène par scène",
						"Vue claire des étapes en cours",
						"Moins de friction entre idée et rendu",
					],
				},
				{
					title: "Pensé pour tenir la cadence",
					description:
						"Quand il faut publier souvent, le vrai sujet est la régularité. La plateforme aide à relancer, adapter et finaliser plus vite.",
					items: [
						"Studio réutilisable pour plusieurs concepts",
						"Reprise des projets à l'étape voulue",
						"Variations plus simples à sortir",
						"Plus crédible pour une production continue",
					],
				},
			],
		},
		formatGallery: {
			eyebrow: "Formats créateurs",
			title: "Des formats pensés pour ce que les créateurs publient vraiment.",
			description:
				"Au lieu d'un discours produit générique, la page montre ce que Framly peut vraiment nourrir: narration courte, lancement produit, explication mobile-first et séries visuelles.",
			items: [
				{
					tag: "Narration",
					title: "Mini-docs et histoires courtes",
					description: "Pour raconter vite, fort et de manière mémorable.",
					metric: "Accroche forte",
				},
				{
					tag: "Produit",
					title: "Lancements et révélations produit",
					description:
						"Pour des créateurs, marques ou studios qui veulent publier des sorties plus premium.",
					metric: "Prêt à convertir",
				},
				{
					tag: "Explication",
					title: "Formats éducatifs sans face cam",
					description:
						"Pour condenser une idée en narration courte et séquencée.",
					metric: "Rétention",
				},
				{
					tag: "Univers visuel",
					title: "Reels d'ambiance et séries visuelles",
					description:
						"Pour les comptes qui misent davantage sur la direction artistique et l'atmosphère.",
					metric: "Identité visuelle",
				},
			],
			spotlightLabel: "Pourquoi ça compte",
			spotlightTopline: "Usage réel",
			spotlightMetric: "Pensé créateurs",
			spotlightTitle: "Une page qui montre enfin des cas d'usage clairs.",
			spotlightDescription:
				"Le but n'est pas de lister des buzzwords. Le but est de montrer à quoi sert Framly quand il faut publier souvent, tester des angles et garder un niveau visuel crédible.",
			spotlightPills: [
				"Tester plusieurs concepts plus vite",
				"Décliner un sujet en série",
				"Garder une sortie cohérente et publish-ready",
			],
		},
		workflowStudio: {
			eyebrow: "Studio de production",
			title:
				"Le studio tient la mécanique. Vous gardez le goût et l'intention.",
			description:
				"Le vrai sujet n'est pas seulement de générer. C'est de passer d'un angle à un rendu sans perdre le fil, tout en gardant la main là où le regard compte vraiment.",
			summary: [
				"Brief, storyboard, script, images, vidéos, finale",
				"Chaque étape reste lisible et pilotable",
				"Le créateur reste focus sur l'idée, pas sur la chaîne technique",
			],
			steps: [
				{
					badge: "Phase 01",
					title: "Poser le concept, le ton et l'angle.",
					description:
						"Vous partez d'une intuition, d'un hook, d'une histoire ou d'une idée de série. Le studio transforme cela en structure exploitable.",
					panelTitle: "Ce qui se joue ici",
					panelDescription:
						"Le cadrage créatif se fait tôt: sujet, style, durée, type de contenu et logique narrative.",
					items: ["Hook", "Angle", "Style"],
				},
				{
					badge: "Phase 02",
					title: "Designer la sortie avant de produire les assets.",
					description:
						"Storyboard, script et prompts sont visibles avant la génération finale. Vous ajustez les moments qui doivent vraiment porter la vidéo.",
					panelTitle: "Point clé",
					panelDescription:
						"Framly évite l'effet boîte noire: on voit ce qui va être produit, on corrige, puis on lance.",
					items: ["Storyboard", "Script", "Prompts"],
				},
				{
					badge: "Phase 03",
					title: "Générer, suivre, itérer et sortir le rendu.",
					description:
						"Audio, images, clips et assemblage final s'enchaînent dans un flux lisible, avec régénération ciblée quand une scène doit évoluer.",
					panelTitle: "Sortie finale",
					panelDescription:
						"Vous gardez un workflow compatible avec une vraie cadence de contenu, pas juste un one-shot expérimental.",
					items: ["Clips", "Assembly", "Iterations"],
				},
			],
		},
		pricing: {
			tryFree: "Essayer gratuitement",
			recommended: "Recommande",
			switchToPrefix: "Passer a",
			page: {
				titleStart: "Choisissez le rythme",
				titleHighlight: "de votre studio video.",
				description:
					"Commencez avec 1 video test offerte, puis rechargez en credits selon votre rythme de production.",
				faqTitle: "Questions frequentes",
				disclaimerFree: "Pas de carte bancaire requise pour l'offre gratuite.",
				disclaimerStripe: "Propulse par Stripe • 100% securise",
				faq: [
					{
						question: "Que comprend l'offre gratuite ?",
						answer:
							"Vous pouvez tester Framly avec 1 video test offerte, soit 5 credits inclus pour decouvrir le workflow sans carte bancaire.",
					},
					{
						question: "Puis-je annuler mon abonnement Pro ?",
						answer:
							"Oui, a tout moment depuis votre espace client. Aucun engagement de duree, aucune penalite.",
					},
					{
						question: "Mes projets sont-ils confidentiels ?",
						answer:
							"Vos prompts et vos generations sont utilises pour produire votre video dans votre espace. Ils ne sont pas exposes publiquement par defaut.",
					},
					{
						question: "Le plan Pro sert a quoi ?",
						answer:
							"Le plan Pro correspond surtout a un accompagnement pour les equipes ou les usages reguliers. Le parcours principal reste l'achat de credits.",
					},
				],
			},
		},
		trustBar: {
			description:
				"Un workflow video complet, pense pour aller du concept au rendu final",
			items: [
				"Prompt vers scenes structurees",
				"Voix off par scene",
				"Generation image + video",
				"Assemblage final en MP4",
			],
		},
	},
	footer: {
		navigation: {
			marketing: [
				{ label: "Fonctionnalites", href: "/#features" },
				{ label: "Tarifs", href: "/pricing" },
				{ label: "Contact", href: "/contact" },
			],
			dashboard: [
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Paramètres", href: "/settings" },
				{ label: "Aide", href: "/support" },
			],
		},
		legal: [
			{ label: "FAQ", href: "/faq" },
			{ label: "Confidentialité", href: "/privacy" },
			{ label: "CGU / CGV", href: "/terms" },
			{ label: "Mentions légales", href: "/mentions" },
		],
		descriptions: {
			marketing:
				"Le studio qui transforme une idee en video courte avec scenes, voix off, images et assemblage final.",
			dashboard:
				"Votre espace de creation pour generer, suivre et finaliser vos videos courtes par IA.",
		},
		titles: {
			marketing: "Produit",
			dashboard: "Navigation",
			resources: "Ressources",
		},
		copyright: "Tous droits reserves.",
		dashboardStatus: "Connecté à votre studio vidéo",
	},
	public: {
		faq: {
			title: "Questions frequentes",
			description:
				"Tout ce qu'il faut savoir sur le studio video IA Framly, de la preparation des scenes jusqu'au rendu final.",
			searchPlaceholder: "Recherchez une question...",
			noResultPrefix: "Aucun resultat pour",
			tryAnotherSearch: "Essayez une autre recherche ou",
			contactUs: "contactez-nous",
			alertTitle: "Vous ne trouvez pas votre réponse ?",
			alertDescription:
				"Nous pouvons vous aider sur le produit, votre compte ou votre abonnement.",
			alertCta: "Contacter l'equipe",
			categories: [
				{
					id: "getting-started",
					title: "Démarrage",
					questions: [
						{
							id: "what-is-framly",
							question: "Que fait Framly exactement ?",
							answer:
								"Framly transforme une idee en video courte. Vous decrivez le concept, choisissez un style, puis le studio prepare les scenes, la voix off, les prompts visuels, les clips et l'assemblage final.",
						},
						{
							id: "first-video",
							question: "Comment creer ma premiere video ?",
							answer:
								"Depuis le studio, saisissez votre prompt, choisissez un template et le nombre de scenes, puis lancez la preparation. Vous pouvez ensuite relire les scenes, ajuster certains elements et demarrer la generation multimedia avant l'assemblage final.",
						},
						{
							id: "scene-count",
							question: "Combien de scenes peut contenir une video ?",
							answer:
								"Le workflow marketing actuel de Framly est pense pour des videos courtes composees d'environ 3 a 10 scenes, afin de garder un rythme adapte aux formats verticaux et aux contenus reels ou shorts.",
						},
						{
							id: "need-skills",
							question:
								"Faut-il savoir monter une video pour utiliser Framly ?",
							answer:
								"Non. Framly est justement concu pour prendre en charge la structure, la voix, les visuels et l'assemblage. Vous gardez la main sur le brief et la validation des scenes, sans devoir repartir de zero dans un logiciel de montage.",
						},
					],
				},
				{
					id: "workflow",
					title: "Workflow video",
					questions: [
						{
							id: "workflow-steps",
							question: "Quelles sont les etapes de generation ?",
							answer:
								"Le studio suit un pipeline simple: prompt, preparation des scenes, generation de la voix off, generation des images, creation des clips video, puis assemblage final. Vous pouvez suivre l'avancement scene par scene.",
						},
						{
							id: "edit-scenes",
							question:
								"Puis-je relire ou ajuster les scenes avant la production ?",
							answer:
								"Oui. Framly est pense pour laisser une etape de revue avant la generation complete. Vous pouvez verifier la structure, les intentions de scenes et les textes avant de lancer toute la chaine multimedia.",
						},
						{
							id: "voiceover",
							question: "La voix off est-elle générée automatiquement ?",
							answer:
								"Oui. La voix off fait partie du workflow natif du studio. Elle est preparee scene par scene pour rester coherente avec le rythme, la structure et le message de votre video.",
						},
						{
							id: "final-render",
							question:
								"Framly produit-il la video finale ou seulement des assets ?",
							answer:
								"Framly va jusqu'au rendu final. Le studio ne s'arrete pas aux scripts ou aux images: il enchaine audio, images, clips et assemblage pour livrer une video courte exploitable.",
						},
					],
				},
				{
					id: "styles",
					title: "Styles et rendu",
					questions: [
						{
							id: "templates",
							question: "Quels styles ou templates sont disponibles ?",
							answer:
								"Les offres actuelles mettent en avant plusieurs directions comme educatif, cinema et anime. Le choix du template sert a guider le ton visuel et narratif de la video des la preparation des scenes.",
						},
						{
							id: "character",
							question:
								"Puis-je partir d'un personnage ou d'un univers precis ?",
							answer:
								"Oui, le brief peut inclure un personnage, une ambiance ou un angle narratif. Plus votre prompt est clair sur le ton, le sujet et le rendu attendu, plus la structure initiale sera exploitable.",
						},
						{
							id: "platforms",
							question: "Le produit est-il pense pour les formats verticaux ?",
							answer:
								"Oui. La promesse marketing actuelle de Framly est centree sur la video courte et la generation de contenus adaptes aux usages reels, shorts et formats mobiles.",
						},
					],
				},
				{
					id: "plans",
					title: "Offres et limites",
					questions: [
						{
							id: "free-plan",
							question: "Que comprend l'offre gratuite ?",
						},
						{
							id: "pro-plan",
							question: "A quoi sert l'offre Pro ?",
						},
						{
							id: "upgrade",
							question: "Puis-je changer d'offre plus tard ?",
							answer:
								"Oui. Vous pouvez commencer avec l'offre gratuite pour lancer 1 video test, puis acheter des packs de credits ou passer sur une offre accompagnee selon votre volume.",
						},
						{
							id: "cancel",
							question: "Puis-je arreter mon abonnement Pro a tout moment ?",
							answer:
								"Oui. La communication actuelle de Framly indique une offre sans engagement de duree, gerable depuis votre espace client.",
						},
					],
				},
				{
					id: "account",
					title: "Compte et support",
					questions: [
						{
							id: "project-privacy",
							question:
								"Mes prompts et mes generations sont-ils confidentiels ?",
							answer:
								"Oui. Les generations sont utilisees pour produire vos videos dans votre espace et ne sont pas exposees publiquement par defaut. Si vous avez une exigence particuliere de confidentialite, vous pouvez nous ecrire directement.",
						},
						{
							id: "email-change",
							question: "Comment contacter l'equipe Framly ?",
						},
						{
							id: "billing-help",
							question:
								"Je rencontre un souci d'abonnement ou de paiement, que faire ?",
							answer:
								"Le plus simple est de passer par la page contact ou par le support pour toute question sur l'acces Stripe, votre offre ou vos generations. L'equipe peut vous reorienter rapidement selon le type de probleme.",
						},
					],
				},
			],
		},
		terms: {
			metadataTitle: "Conditions generales | Framly",
			lastUpdateLabel: "Derniere mise a jour :",
			lastUpdate: "13 mars 2026",
			title: "Conditions Generales",
			pillars: {
				service: { title: "Service", description: "Analyse IA informative." },
				payment: { title: "Paiement", description: "Securise via Stripe." },
				liability: {
					title: "Responsabilite",
					description: "L'utilisateur decide seul.",
				},
			},
			buttons: {
				startFree: "Commencer gratuitement",
				switchToPrefix: "Passer a",
			},
			sections: {
				service: {
					title: "1. Objet du service",
					paragraphs: [
						"Framly fournit un outil d'analyse de devis et d'estimation de budget travaux base sur l'IA. Les resultats sont informatifs et ne remplacent pas une expertise juridique ou professionnelle.",
						"L'utilisateur reste seul responsable de ses decisions basees sur les analyses fournies.",
					],
				},
				plans: {
					title: "2. Plans et Limites",
				},
				projects: {
					title: "3. Gestion des Projets",
					items: [
						"Le compteur d'analyses s'applique aux simulations et analyses de devis, quelle que soit l'archive ou non du projet.",
						"Vous pouvez reactiver un projet archive a tout moment.",
						"La suppression d'un projet est definitive. Les donnees ne pourront pas etre recuperees.",
					],
				},
				billing: {
					title: "4. Facturation",
					items: [
						"Vous pouvez vous desabonner a tout moment depuis votre espace utilisateur.",
						"Tous les paiements sont traites par Stripe, notre partenaire de paiement de confiance.",
					],
				},
				data: {
					title: "5. Données et Confidentialité",
					items: [
						"Vos donnees sont chiffrees et securisees.",
						"Nous respectons le RGPD et la confidentialite de vos donnees.",
						"Vous pouvez demander l'acces, la correction ou la suppression de vos donnees a tout moment.",
						"Les donnees des analyses peuvent etre utilisees de maniere anonymisee pour ameliorer nos services.",
					],
				},
				liability: {
					title: "6. Limitation de Responsabilite",
					intro:
						"Framly fournit les analyses a titre informatif. Les resultats ne constituent pas :",
					items: [
						"Un conseil juridique ou comptable",
						"Une expertise professionnelle",
						"Une garantie de conformite",
					],
					outro:
						"L'utilisateur est seul responsable de ses decisions et de l'utilisation qu'il fait des resultats. Framly decline toute responsabilite en cas de prejudice ou perte financiere.",
				},
				changes: {
					title: "7. Modifications des CGU",
					paragraph:
						"Nous nous reservons le droit de modifier ces conditions a tout moment. Les modifications seront notifiees via email aux utilisateurs concernes.",
				},
			},
		},
		privacy: {
			metadataTitle: "Politique de confidentialite | Framly",
			lastUpdateLabel: "Derniere mise a jour :",
			lastUpdate: "13 mars 2026",
			title: "Politique de Confidentialité",
			pillars: {
				security: {
					title: "Sécurité",
					description: "Chiffrement de vos documents et donnees.",
				},
				privacy: {
					title: "Vie Privee",
					description: "Vos donnees ne sont jamais revendues.",
				},
				rgpd: {
					title: "RGPD",
					description: "Conformite totale avec les normes UE.",
				},
			},
			sections: {
				collection: {
					title: "1. Collecte des donnees",
					intro:
						"Dans le cadre de l'utilisation de Framly, nous collectons les informations suivantes :",
					items: [
						"Informations de compte via authentification securisee.",
						"Prompts, scenes, preferences de generation et medias produits dans votre espace.",
						"Donnees techniques necessaires au fonctionnement du service.",
						"Informations de paiement traitees via Stripe.",
					],
				},
				usage: {
					title: "2. Utilisation des donnees",
					intro: "Vos donnees sont utilisees exclusivement pour :",
					items: [
						"Faire fonctionner le studio video et generer vos contenus.",
						"Vous fournir le support produit et les emails de service.",
						"Ameliorer la fiabilite, la securite et les performances du produit.",
						"Respecter nos obligations legales et contractuelles.",
					],
				},
				processing: {
					title: "3. Traitement des contenus",
					blocks: [
						{
							title: "Generations video",
							description:
								"Vos prompts, scenes, voix, images et clips sont traites pour produire la video finale dans votre espace utilisateur.",
						},
						{
							title: "Support et exploitation",
							description:
								"Certaines donnees techniques peuvent etre consultees pour diagnostiquer un bug, securiser la plateforme ou repondre a une demande de support.",
						},
					],
				},
				providers: {
					title: "4. Partage avec des prestataires tiers",
					intro: "Nous utilisons les prestataires de confiance suivants :",
					items: [
						"Supabase : stockage securise des donnees et authentification.",
						"Stripe : traitement des paiements.",
						"Resend : envoi des emails transactionnels et support.",
						"OpenAI : traitement IA pour certaines fonctionnalites du produit.",
					],
					alert:
						"Nous limitons le partage au strict necessaire au fonctionnement du service.",
				},
				retention: {
					title: "5. Duree de conservation",
					items: [
						{
							label: "Compte utilisateur",
							desc: "Conserve tant que votre compte est actif.",
						},
						{
							label: "Videos et generations",
							desc: "Conservees dans votre espace jusqu'a suppression ou fermeture du compte.",
						},
						{
							label: "Logs techniques",
							desc: "Conserves pendant une duree limitee pour la securite et le debug.",
						},
					],
				},
				cookies: {
					title: "6. Cookies et suivi",
					intro: "Nous utilisons des cookies essentiels uniquement pour :",
					items: [
						"Maintenir votre session de connexion.",
						"Memoriser certaines preferences produit.",
						"Mesurer l'usage global du site via des outils d'analytics limites.",
					],
					outro:
						"Aucun cookie publicitaire n'est utilise pour profiler les utilisateurs.",
				},
				rights: {
					title: "7. Vos droits (RGPD)",
					intro: "Vous disposez des droits suivants sur vos donnees :",
					items: [
						"Droit d'acces.",
						"Droit de rectification.",
						"Droit a l'effacement.",
						"Droit a la portabilite.",
						"Droit d'opposition selon les cas prevus par la loi.",
					],
					outroPrefix: "Pour exercer ces droits, contactez-nous a",
				},
				security: {
					title: "8. Sécurité des données",
					items: [
						"Chiffrement des flux reseau.",
						"Authentification securisee et controle d'acces.",
						"Stockage securise de vos donnees applicatives.",
						"Surveillance et amelioration continue de la securite.",
					],
				},
				contact: {
					prefix: "Une question sur votre vie privee ?",
					link: "Contactez-nous",
				},
			},
		},
		mentions: {
			metadataTitle: "Mentions legales | Framly",
			lastUpdateLabel: "Derniere mise a jour :",
			lastUpdate: "13 mars 2026",
			title: "Mentions légales",
			pillars: {
				editor: {
					title: "Editeur",
					description: "Pierre Nicolas, particulier.",
				},
				hosting: {
					title: "Hebergement",
					description: "Vercel Inc (Frontend).",
				},
				contact: { title: "Contact" },
			},
			providers: [
				{
					label: "Frontend",
					value: "Vercel Inc, 340 S Lemon Ave, Walnut, CA 91789, USA",
				},
				{
					label: "Backend & Donnees",
					value: "Supabase (PostgREST), Dublin, Irlande",
				},
				{
					label: "Paiements",
					value: "Stripe Inc, San Francisco, USA",
				},
				{
					label: "Emails",
					value: "Resend, San Francisco, USA",
				},
				{
					label: "Analyse IA",
					value: "OpenAI, San Francisco, USA",
				},
			],
			sections: {
				siteEdition: {
					title: "1. Edition du site",
					description:
						"Le site Framly est edite par Pierre Nicolas, agissant en qualite de particulier, domicilie en France.",
					emailLabel: "Email :",
				},
				hosting: {
					title: "2. Hebergement et prestataires",
					description:
						"Le site est heberge et exploite par les prestataires suivants :",
				},
				intellectualProperty: {
					title: "3. Propriete intellectuelle",
					paragraphs: [
						"L'ensemble des contenus publies sur le site Framly (textes, logos, images, algorithmes, code source) est la propriete exclusive de Pierre Nicolas.",
						"Toute reproduction, adaptation ou exploitation sans autorisation prealable ecrite est interdite.",
						"Les utilisateurs sont autorises a utiliser le service dans le cadre de l'usage prevu par les conditions applicables.",
					],
				},
				liability: {
					title: "4. Limitation de responsabilite",
					intro:
						'Framly est fourni "tel quel" sans garantie d\'aucune sorte. Pierre Nicolas decline toute responsabilite en cas de :',
					items: [
						"Indisponibilite ou interruption du service.",
						"Erreurs ou imprecisions des generations ou traitements IA.",
						"Perte ou alteration de donnees.",
						"Dommages directs ou indirects lies a l'utilisation du service.",
					],
					outro:
						"Les resultats fournis restent informatifs et ne remplacent pas un conseil juridique, financier ou professionnel.",
				},
				terms: {
					title: "5. Conditions d'utilisation",
					paragraphs: [
						"L'acces et l'utilisation du site sont soumis aux conditions generales publiees sur le site.",
						"L'utilisateur s'engage a respecter la legislation applicable et a ne pas utiliser le service a des fins illegales.",
					],
				},
				personalData: {
					title: "6. Donnees personnelles",
					paragraphs: [
						"Le traitement des donnees personnelles est soumis a la politique de confidentialite disponible sur le site.",
						"Vous disposez d'un droit d'acces, de rectification et de suppression de vos donnees conformement au RGPD.",
					],
				},
				law: {
					title: "7. Droit applicable",
					paragraphs: [
						"Les presentes mentions legales sont regies par le droit francais.",
						"En cas de litige, les juridictions competentes pourront etre saisies conformement au droit applicable.",
					],
				},
				changes: {
					title: "8. Modifications",
					paragraphs: [
						"Pierre Nicolas se reserve le droit de modifier les presentes mentions legales a tout moment.",
						"L'utilisation continue du site apres modification vaut acceptation des nouvelles mentions.",
					],
				},
				abuse: {
					title: "9. Signalement d'abus",
					paragraph:
						"Si vous constatez un contenu illegal ou une violation de droits, veuillez le signaler a",
				},
				contact: {
					prefix: "Une question sur votre vie privee ?",
					link: "Contactez-nous",
				},
			},
		},
	},
} as const;

const enOverrides = {
	app: {
		metadata: {
			title: "Framly | AI short-video studio",
			description:
				"Create short videos from a simple prompt. Framly generates scenes, voice-over, images, clips, and final assembly.",
		},
		betaBanner: {
			message: "Framly is in beta. Features and pricing may change.",
			learnMore: "Learn more",
		},
		maintenance: {
			title: "Maintenance in progress",
			description:
				"Framly is temporarily unavailable for maintenance operations. We are doing our best to restore the service quickly.",
			urgentQuestion: "Urgent question?",
		},
		publicLayout: {
			backToSite: "Back to site",
		},
		ui: {
			secureMedia: {
				analyzing: "Analyzing media...",
				loadError: "Unable to load media",
				alt: "Secure media",
			},
			uploadDropzone: {
				title: "Drop files here",
				loading: "Uploading...",
			},
			searchInput: {
				clear: "Clear search",
			},
			dialog: {
				close: "Close",
			},
			passwordInput: {
				show: "Show password",
				hide: "Hide password",
			},
			printLayout: {
				defaultFileName: "framly-report",
				defaultHeader: "Expert report",
				generatedOn: "Generated on",
				footerNotice:
					"Framly © 2026 - Certified data analysis. This document is an estimate based on AI analysis.",
				downloadPdf: "Download as PDF",
			},
		},
		context: {
			videos: {
				deleteSuccess: "Project project deleted",
				deleteError: "Deletion failed",
				favoriteUpdateError: "Unable to update favorite",
				archiveError: "Unable to archive the project",
				restoreError: "Unable to restore the project",
			},
			user: {
				providerError: "useUser must be used within a UserProvider",
			},
			language: {
				providerError: "useLanguage must be used within a LanguageProvider",
			},
		},
		hooks: {
			videoPolling: {
				networkError: "Network error",
			},
		},
		languageToggle: {
			label: "Language",
			updateError: "Unable to update the language.",
			options: {
				fr: "Français",
				en: "English",
			},
		},
	},
	auth: {
		loading: "Loading...",
		loginPage: {
			signupIntro: "Create your expert account in seconds",
			loginIntro: "Good to see you again!",
			errors: {
				otpExpired: "The verification link has expired. Request a new one.",
				otpInvalid: "The verification link is invalid.",
				noCode: "Missing authentication code.",
				fallbackPrefix: "Authentication error:",
			},
			requestNewLink: "Request a new link",
		},
		authForm: {
			or: "Or",
			noAccount: "No account yet? Sign up",
			hasAccount: "Already have an account? Log in",
		},
		guard: {
			checkingAccess: "Checking access...",
		},
		googleButton: {
			continueWithGoogle: "Continue with Google",
			or: "Or",
		},
		identityFields: {
			firstName: "First name",
			lastName: "Last name",
		},
		loginForm: {
			password: "Password",
			enterEmail: "Please enter your email.",
			invalidEmail: "Invalid email.",
			resetLinkSent: "Reset link sent!",
			resetEmailError: "Error while sending email",
			missingCredentials: "Missing email or password.",
			invalidCredentials: "Incorrect email or password",
			sending: "Sending...",
			forgotPassword: "Forgot password?",
			submit: "Log in",
		},
		passwordRequirements: {
			minLength: "At least 8 characters",
			uppercase: "At least 1 uppercase letter (A-Z)",
			lowercase: "At least 1 lowercase letter (a-z)",
			number: "At least 1 number (0-9)",
		},
		validation: {
			password: {
				minLength: "Minimum 8 characters required",
				regex:
					"At least 1 uppercase letter, 1 lowercase letter, and 1 number required",
			},
			email: {
				invalid: "Invalid email",
				required: "Email required",
				alias: "Email aliases (with +) are not accepted.",
			},
			firstName: {
				required: "First name required",
			},
			lastName: {
				required: "Last name required",
			},
		},
		signUpForm: {
			passwordRulesError: "Password does not meet all requirements",
			invalidForm: "Please fill in all fields correctly.",
			signupError: "Error while signing up",
			email: "Email",
			invalidEmail: "Invalid email",
			password: "Password",
			passwordPlaceholder: "At least 8 characters",
			confirmPassword: "Confirm password",
			confirmPasswordPlaceholder: "Type your password again",
			passwordMismatch: "Passwords do not match",
			submit: "Create my account",
		},
		verifyEmail: {
			title: "Check your email",
			descriptionPrefix: "A confirmation link has been sent to",
			accountActivated:
				"Your account will be activated as soon as you click the link.",
			backToLogin: "Back to login",
		},
		session: {
			googleFailed: "Google sign-in failed",
			otpExpired: "The link has expired",
			otpInvalid: "The link is invalid",
			authFailed: "Authentication error",
			finalizing: "Finalizing...",
		},
		resetPassword: {
			passwordRulesError: "Password does not meet all requirements",
			errorPrefix: "Error:",
			invalidLinkEmail:
				"Invalid link. Make sure you clicked the link sent by email.",
			invalidLinkExpired: "Invalid or expired link.",
			updateSuccessToast: "Password updated successfully!",
			updateErrorToast:
				"Error while updating the password. The link may have expired.",
			successTitle: "Password updated!",
			successDescription: "Your new password is ready. Redirecting to login...",
			invalidLinkTitle: "Invalid link",
			backToLogin: "Back to login",
			title: "New password",
			description: "Choose a secure password for your Framly account.",
			passwordLabel: "New password",
			passwordPlaceholder: "At least 8 characters",
			submit: "Update password",
		},
	},
	authenticatedLayout: {
		header: {
			title: "Dashboard",
			welcomePrefix: "Welcome,",
			defaultUser: "Expert",
		},
		sidebar: {
			credits: "Credits",
			videos: "Projects",
			favorites: "Favorites",
			recentVideos: "Recent projects",
			beta: "Beta version",
		},
		preparingSpace: "Preparing your workspace...",
	},
	dashboard: {
		newVideo: {
			label: "New project",
		},
		videoList: {
			noFavoriteVideos: "No favorite project",
			noRecentProjects: "No recent project",
			allVideos: "View all projects",
		},
		videoListArchived: {
			noErrorTitle: "No errors",
			noErrorDescription: "All your projects were generated successfully.",
			errorCountSuffix: "with errors",
			errorDescription:
				"These projects failed. You can delete or restart them.",
		},
		navUser: {
			defaultUser: "User",
			settings: "Settings",
			contactUs: "Contact us",
			logout: "Log out",
		},
		videoItem: {
			templateLabels: {
				educatif: "3D animation",
				cinema: "Realistic",
				anime: "2D illustration",
			},
			statusLabels: {
				setup_draft: "Draft",
				pending: "Pending",
				storyboard_ready: "Storyboard",
				decomposing: "Generating...",
				generating_storyboard: "Storyboard...",
				generating_audio: "Voice...",
				audio_ready: "Voice ready",
				generating_images: "Images...",
				images_ready: "Images ready",
				generating_videos: "Videos...",
				videos_ready: "Videos ready",
				assembling: "Finishing...",
				done: "Done",
				error: "Error",
			},
			previewAvailable: "Preview available",
			delete: "Delete project",
			deleteTitle: "Delete video project?",
			deleteDescription:
				"This action cannot be undone. The video project, its final renders, and all associated jobs will be permanently deleted.",
			cancel: "Cancel",
		},
		hub: {
			empty: {
				badge: "AI video studio",
				title: "Turn an idea into a video ready to share",
				description:
					"Write a prompt, let Framly generate scenes, voice-over and assembly, then refine the result from your workspace.",
				stateTitle: "No projects yet",
				stateDescription:
					"Start with a first topic. In just a few steps, you get a script, scenes and a finished final video.",
				action: "Create my first project",
			},
			overview: {
				badge: "Overview",
				title: "Your video creation workspace is ready",
				description:
					"See what is in progress, quickly resume a project, and keep an eye on your latest projects.",
				resumeGeneration: "Resume generation",
				viewAllVideos: "View all projects",
				metrics: {
					credits: "Credits left",
					totalVideos: "Total projects",
					inProgress: "In progress",
					completed: "Completed",
					errors: "Errors",
				},
				recentVideos: {
					title: "Recent projects",
					description: "The latest projects created in your workspace.",
					viewAll: "View all",
					loading: "Loading projects...",
				},
				nextActions: {
					title: "What to do next",
					description: "The most useful shortcuts to move faster.",
					newVideoTitle: "Create a new project",
					newVideoDescription:
						"Start from a prompt and generate a new scene structure.",
					newVideoAction: "New project",
					watchProcessingTitle: "Monitor processing",
					noGenerationInProgress: "No generation in progress right now.",
					handleErrorsTitle: "Handle errors",
					noErrors: "No errors detected in your latest projects.",
				},
			},
		},
	},
	videos: {
		list: {
			title: "My projects",
			subtitle: "Find and manage all your generated projects.",
			tabs: {
				active: "Active",
				archived: "Archived",
				favorites: "Favorites",
				errors: "Errors",
			},
			archivedBadge: "Archived",
			searchPlaceholder: "Search for a project...",
			loading: "Loading...",
			empty: {
				title: "No projects",
				description: "Generate your first project from the dashboard.",
			},
			count: (count: number) => `${count} project${count > 1 ? "s" : ""}`,
			noResults: {
				title: "No results",
				description: (term: string) => `No project matches "${term}".`,
			},
			noFavorites: {
				title: "No favorites",
				description: (term: string) =>
					term
						? `No favorite matches "${term}".`
						: "Add projects to favorites to find them here.",
			},
			noArchived: {
				title: "No archived projects",
				description: "Archive old tests or drafts and they will show up here.",
			},
		},
		detail: {
			generatingTitle: "Project in progress",
			idPrefix: "Project:",
			tabs: {
				create: "Studio",
				brief: "Brief",
				history: "History",
				ai: "Log",
				settings: "Settings",
			},
			brief: {
				title: "Project brief",
				subtitle:
					"Review the original brief that anchors the creative direction of this project.",
				backToCreate: "Back to studio",
			},
			history: {
				title: "Project history",
				subtitle:
					"Browse the final versions that were already assembled for this project.",
				empty: "No final version has been assembled yet.",
				backToCreate: "Back to studio",
			},
			ai: {
				title: "AI log",
				subtitle:
					"Review API calls linked to this project, including final prompts, tokens, costs, and technical metadata.",
				empty: "No AI call has been logged for this project yet.",
				backToCreate: "Back to studio",
				status: {
					success: "Success",
					error: "Error",
				},
				requestKinds: {
					initial: "Initial call",
					jsonRetry: "JSON retry",
					speechRewrite: "Speech rewrite",
					safetyRewrite: "Safety rewrite",
					mediaPrompts: "Media prompts",
					visualBible: "Visual bible",
				},
				summary: {
					title: "Call summary",
					description: ({
						logged,
						estimated,
						total,
					}: {
						logged: number;
						estimated: number;
						total: number;
					}) =>
						`Costs calculated for ${logged + estimated}/${total} calls (${logged} logged, ${estimated} estimated).`,
					totalCost: "Total cost",
					totalTokens: "Total tokens",
					tokenBreakdown: ({
						input,
						output,
					}: {
						input: number;
						output: number;
					}) =>
						`${input.toLocaleString("en-US")} input / ${output.toLocaleString("en-US")} output`,
					callCount: "Calls",
					errorCount: "Errors",
					averageLatency: "Avg. latency",
				},
				cards: {
					step: "Step",
					scene: "Scene",
					tokens: "Tokens",
					latency: "Latency",
					model: "Model",
					provider: "Provider",
					startedAt: "Date",
					cost: "Approx. cost",
					response: "Response",
					systemPrompt: "System prompt",
					userPrompt: "User prompt",
					finalPrompt: "Final prompt",
					requestPayload: "Request payload",
					responsePayload: "Response payload",
					error: "Error",
					metadata: "Metadata",
				},
			},
			settings: {
				title: "Project settings",
				subtitle:
					"Rename this project and manage sensitive project actions in one place.",
				nameLabel: "Project name",
				namePlaceholder: "My project",
				nameHelper:
					"Use a short, recognizable name so you can find this project faster later.",
				save: "Save",
				saveSuccess: "Project name updated",
				saveError: "Unable to update the project name",
				archive: {
					title: "Project archive",
					helper:
						"Archived projects disappear from the dashboard, favorites, and active lists without losing their renders or publications.",
					activeDescription:
						"This project is currently visible across the active studio views.",
					archivedDescription:
						"This project is archived and remains available from the Archived tab.",
					archive: "Archive project",
					restore: "Restore project",
					archiveSuccess: "Project archived",
					archiveError: "Unable to archive the project",
					restoreSuccess: "Project restored",
					restoreError: "Unable to restore the project",
				},
				publications: {
					title: "Publications",
					subtitle:
						"Add multiple published links for this project and track their metrics in one place.",
					summary: (count: number, views: number) =>
						`${count} publication${count > 1 ? "s" : ""} • ${views.toLocaleString("en-US")} views`,
					platformLabel: "Platform",
					urlLabel: "Published link",
					urlPlaceholder: "https://...",
					publicationTitleLabel: "Published title",
					publicationTitlePlaceholder: "Visible title on the platform",
					publishedAtLabel: "Published date",
					viewCountLabel: "Views",
					likeCountLabel: "Likes",
					commentCountLabel: "Comments",
					add: "Add publication",
					save: "Save",
					delete: "Delete",
					openLink: "Open link",
					empty: "No publication saved for this project yet.",
					createSuccess: "Publication added",
					createError: "Unable to add the publication",
					saveSuccess: "Publication updated",
					saveError: "Unable to update the publication",
					deleteSuccess: "Publication deleted",
					deleteError: "Unable to delete the publication",
					platforms: {
						tiktok: "TikTok",
						youtube_short: "YouTube Shorts",
						youtube: "YouTube",
					},
				},
				dangerZoneTitle: "Delete this project",
				dangerZoneDescription:
					"Permanently delete this project, its final renders, and its generated assets.",
				confirmValue: "DELETE",
			},
		},
	},
	settings: {
		layout: {
			title: "Account settings",
			subtitle: "Manage your preferences and your account",
			logout: "Log out",
			tabs: {
				profile: "Profile",
				audio: "Audio",
				billing: "Billing",
				security: "Security",
			},
		},
		profile: {
			title: "Personal information",
			description:
				"This information is used to personalize your workspace and generations.",
			emailLabel: "Email",
			emailReadonly: "Email cannot be changed for now.",
			save: "Save changes",
			saveSuccess: "Profile updated!",
			saveError: "Error while saving",
		},
		audio: {
			title: "Music and ambience",
			description:
				"Add your own music tracks to reuse them across project setup flows.",
			uploadTitle: "Drop a track",
			uploadDescription:
				"Accepted formats: MP3, WAV, M4A, or OGG. One track at a time.",
			emptyTitle: "No saved track yet",
			emptyDescription:
				"Upload your first track to make it available in project settings.",
			libraryTitle: "My library",
			preview: "Preview",
			delete: "Delete",
			uploadSuccess: "Track added",
			uploadError: "Unable to add this track",
			deleteSuccess: "Track deleted",
			deleteError: "Unable to delete this track",
			durationUnknown: "Unknown duration",
			openInSetup: "Then available in project setup",
		},
		pricing: {
			toasts: {
				success: "Payment confirmed, your credits were added.",
				canceled: "Payment canceled.",
				checkoutError: "Error while starting checkout",
				portalError: "Unable to open the billing portal",
			},
			plans: {
				free: {
					title: "Starter",
					subtitle: "1 free test video to discover the studio",
					unit: "/forever",
					features: [
						"5 credits included at sign-up",
						"{videoProjectCreditCost} credits = 1 new video project",
						"Create videos from a prompt",
						"Educational, cinema and anime templates",
						"Track each generation step",
						"Final video assembly",
					],
				},
				subscription: {
					pro: {
						title: "Pro",
						subtitle: "Support, priority help and dedicated billing",
						unit: "/month",
						features: [
							"Priority support",
							"Dedicated account follow-up",
							"Centralized Stripe billing",
							"Early access to studio updates",
						],
					},
				},
			},
			hero: {
				badge: "Project credits",
				title: "Your current balance",
				description:
					"Framly currently works mainly with credits: 5 credits are consumed every time you create a new video project.",
				primaryCta: "Start a new project",
				statLabel: "Credits available",
				statDescription:
					"The free account includes {includedCredits} starting credits, which equals 1 test video. Recharge only when you need more.",
				points: [
					"One-time Stripe payment, no subscription required",
					"Unused credits stay on your account",
					"Credit packs fit both occasional and recurring production",
				],
				footer:
					"Credits stay on your account until they are used by a new project.",
			},
			packs: {
				title: "Buy credits",
				description: "Choose a pack that matches your production pace.",
				metaSuffix: "credits • top-up",
				highlight: "Popular",
				buttonLabel: "Buy {price}€",
				items: {
					"starter-20": {
						title: "Boost",
						description: "Roughly 4 videos when you need a quick restart.",
					},
					"creator-50": {
						title: "Creator",
						description:
							"Roughly 10 videos, the best balance for regular production.",
					},
					"studio-120": {
						title: "Studio",
						description:
							"Roughly 24 videos for larger batches or team production.",
					},
				},
			},
			howItWorks: {
				title: "How billing works",
				description: "A simple setup to keep production predictable.",
				steps: [
					"5 credits equal 1 new video project created in the studio.",
					"After that, you can reopen the project, generate assets and finalize assembly without paying again for that initial launch.",
					"The best entry point is still the Starter account with 1 free test video, then a one-time purchase whenever the balance runs low.",
				],
			},
			subscription: {
				title: "Need a subscription?",
				description:
					"For now, Framly prioritizes a usage-based model. A subscription mostly makes sense for teams producing at scale and needing dedicated support.",
				cards: [
					{
						title: "Studio support",
						description:
							"Stripe setup, priority support and product follow-up.",
					},
					{
						title: "Activated at the right moment",
						description:
							"We can shape a plan when your usage becomes recurring, without forcing a subscription too early.",
					},
				],
				footer:
					"If you produce every week, contact us and we will shape the right offer.",
				cta: "Contact the team",
			},
			portal: {
				title: "Billing & Portal",
				description: "Access invoices and manage your payment method.",
				button: "Manage in Stripe",
			},
		},
		security: {
			passwordTitle: "Password",
			passwordDescription: "Update your password to secure your account.",
			deleteSuccess: "Account deleted successfully",
			deleteError: "Error while deleting account",
			dangerZone: {
				title: "Delete my account",
				description:
					"This action is permanent. You will lose access to your videos and workspace.",
				buttonText: "Delete my account",
				dialogTitle: "Permanent account deletion",
				dialogDescription:
					"Are you sure? This will delete your profile, your videos, and your remaining credits.",
				confirmHintPrefix: "To confirm, please type",
				confirmLabel: "Security confirmation",
				confirmMismatch: "Text does not match",
				cancel: "Cancel",
				confirmDelete: "Confirm deletion",
			},
			changePassword: {
				trigger: "Change password",
				title: "Security",
				description: "Change your password to secure your access.",
				currentPassword: "Current password",
				newPassword: "New password",
				confirmPassword: "Confirmation",
				passwordRulesError: "Password does not meet all requirements",
				passwordMismatch: "Passwords do not match",
				newPasswordPlaceholder: "At least 8 characters",
				confirmPasswordPlaceholder: "Type your new password again",
				save: "Save",
				success: "Password updated.",
				error: "Update error",
			},
		},
	},
	support: {
		layout: {
			title: "Support & Help",
			subtitle:
				"A question about the product or your account? Send us a message.",
		},
		page: {
			emailTitle: "Email",
			responseTitle: "Response",
			responseDelay: "24-48 business hours",
			faqTitle: "FAQ",
			faqDescription: "Read our answers",
			formTitle: "Send us a message",
			defaultSubject: "Framly support",
		},
	},
	public: {
		terms: {
			metadataTitle: "Terms of Service | Framly",
			lastUpdateLabel: "Last updated:",
			lastUpdate: "March 13, 2026",
			title: "Terms of Service",
			pillars: {
				service: {
					title: "Service",
					description: "Informational AI analysis.",
				},
				payment: {
					title: "Payment",
					description: "Securely processed by Stripe.",
				},
				liability: {
					title: "Liability",
					description: "The user remains solely responsible.",
				},
			},
			buttons: {
				startFree: "Start for free",
				switchToPrefix: "Upgrade to",
			},
			sections: {
				service: {
					title: "1. Scope of the service",
					paragraphs: [
						"Framly provides an AI-based quote analysis and renovation budget estimation tool. Results are informational only and do not replace legal or professional advice.",
						"The user remains solely responsible for any decisions made based on the analyses provided.",
					],
				},
				plans: {
					title: "2. Plans and limits",
				},
				projects: {
					title: "3. Project management",
					items: [
						"The analysis counter applies to simulations and quote analyses, whether a project is archived or not.",
						"You can reactivate an archived project at any time.",
						"Deleting a project is permanent. Data cannot be recovered afterward.",
					],
				},
				billing: {
					title: "4. Billing",
					items: [
						"You can cancel your subscription at any time from your user space.",
						"All payments are processed by Stripe, our trusted payment partner.",
					],
				},
				data: {
					title: "5. Data and privacy",
					items: [
						"Your data is encrypted and secured.",
						"We comply with GDPR and respect the confidentiality of your data.",
						"You may request access to, correction of, or deletion of your data at any time.",
						"Analysis data may be used in anonymized form to improve our services.",
					],
				},
				liability: {
					title: "6. Limitation of liability",
					intro:
						"Framly provides analyses for informational purposes only. Results do not constitute:",
					items: [
						"Legal or accounting advice",
						"Professional expertise",
						"A guarantee of compliance",
					],
					outro:
						"The user is solely responsible for their decisions and for how they use the results. Framly disclaims any liability for harm or financial loss.",
				},
				changes: {
					title: "7. Changes to the terms",
					paragraph:
						"We reserve the right to modify these terms at any time. Changes will be notified by email to affected users.",
				},
			},
		},
		privacy: {
			metadataTitle: "Privacy Policy | Framly",
			lastUpdateLabel: "Last updated:",
			lastUpdate: "March 13, 2026",
			title: "Privacy Policy",
			pillars: {
				security: {
					title: "Security",
					description: "Encryption for your documents and data.",
				},
				privacy: {
					title: "Privacy",
					description: "Your data is never resold.",
				},
				rgpd: {
					title: "GDPR",
					description: "Full compliance with EU standards.",
				},
			},
			sections: {
				collection: {
					title: "1. Data collection",
					intro:
						"As part of your use of Framly, we collect the following information:",
					items: [
						"Account information through secure authentication.",
						"Prompts, scenes, generation preferences, and media produced in your workspace.",
						"Technical data required to operate the service.",
						"Payment information processed through Stripe.",
					],
				},
				usage: {
					title: "2. Use of data",
					intro: "Your data is used exclusively to:",
					items: [
						"Operate the video studio and generate your content.",
						"Provide product support and service emails.",
						"Improve the reliability, security, and performance of the product.",
						"Meet our legal and contractual obligations.",
					],
				},
				processing: {
					title: "3. Content processing",
					blocks: [
						{
							title: "Project generations",
							description:
								"Your prompts, scenes, voices, images, and clips are processed to produce the final video in your user workspace.",
						},
						{
							title: "Support and operations",
							description:
								"Some technical data may be consulted to diagnose a bug, secure the platform, or respond to a support request.",
						},
					],
				},
				providers: {
					title: "4. Sharing with third-party providers",
					intro: "We use the following trusted providers:",
					items: [
						"Supabase: secure data storage and authentication.",
						"Stripe: payment processing.",
						"Resend: transactional emails and support messages.",
						"OpenAI: AI processing for certain product features.",
					],
					alert:
						"We limit data sharing to what is strictly necessary to operate the service.",
				},
				retention: {
					title: "5. Retention period",
					items: [
						{
							label: "User account",
							desc: "Stored for as long as your account remains active.",
						},
						{
							label: "Videos and generations",
							desc: "Stored in your workspace until deletion or account closure.",
						},
						{
							label: "Technical logs",
							desc: "Stored for a limited period for security and debugging purposes.",
						},
					],
				},
				cookies: {
					title: "6. Cookies and tracking",
					intro: "We use essential cookies only to:",
					items: [
						"Maintain your login session.",
						"Remember certain product preferences.",
						"Measure overall site usage through limited analytics tools.",
					],
					outro: "No advertising cookies are used to profile users.",
				},
				rights: {
					title: "7. Your rights (GDPR)",
					intro: "You have the following rights regarding your data:",
					items: [
						"Right of access.",
						"Right to rectification.",
						"Right to erasure.",
						"Right to portability.",
						"Right to object in cases provided by law.",
					],
					outroPrefix: "To exercise these rights, contact us at",
				},
				security: {
					title: "8. Data security",
					items: [
						"Encrypted network traffic.",
						"Secure authentication and access control.",
						"Secure storage of your application data.",
						"Ongoing security monitoring and improvement.",
					],
				},
				contact: {
					prefix: "A question about your privacy?",
					link: "Contact us",
				},
			},
		},
		mentions: {
			metadataTitle: "Legal Notice | Framly",
			lastUpdateLabel: "Last updated:",
			lastUpdate: "March 13, 2026",
			title: "Legal Notice",
			pillars: {
				editor: {
					title: "Publisher",
					description: "Pierre Nicolas, individual owner.",
				},
				hosting: { title: "Hosting", description: "Vercel Inc (Frontend)." },
				contact: { title: "Contact" },
			},
			providers: [
				{
					label: "Frontend",
					value: "Vercel Inc, 340 S Lemon Ave, Walnut, CA 91789, USA",
				},
				{
					label: "Backend & Data",
					value: "Supabase (PostgREST), Dublin, Ireland",
				},
				{
					label: "Payments",
					value: "Stripe Inc, San Francisco, USA",
				},
				{
					label: "Emails",
					value: "Resend, San Francisco, USA",
				},
				{
					label: "AI analysis",
					value: "OpenAI, San Francisco, USA",
				},
			],
			sections: {
				siteEdition: {
					title: "1. Site publisher",
					description:
						"Framly is published by Pierre Nicolas, acting as an individual owner, based in France.",
					emailLabel: "Email:",
				},
				hosting: {
					title: "2. Hosting and providers",
					description:
						"The site is hosted and operated with the following providers:",
				},
				intellectualProperty: {
					title: "3. Intellectual property",
					paragraphs: [
						"All content published on the Framly website (texts, logos, images, algorithms, source code) is the exclusive property of Pierre Nicolas.",
						"Any reproduction, adaptation, or use without prior written authorization is prohibited.",
						"Users are authorized to use the service within the scope of the applicable terms.",
					],
				},
				liability: {
					title: "4. Limitation of liability",
					intro:
						'Framly is provided "as is" without warranty of any kind. Pierre Nicolas disclaims any liability in the event of:',
					items: [
						"Service unavailability or interruption.",
						"Errors or inaccuracies in AI generations or processing.",
						"Loss or alteration of data.",
						"Direct or indirect damages related to the use of the service.",
					],
					outro:
						"The results provided remain informational and do not replace legal, financial, or professional advice.",
				},
				terms: {
					title: "5. Terms of use",
					paragraphs: [
						"Access to and use of the site are subject to the general terms published on the site.",
						"The user agrees to comply with applicable laws and not to use the service for illegal purposes.",
					],
				},
				personalData: {
					title: "6. Personal data",
					paragraphs: [
						"Personal data processing is governed by the privacy policy available on the site.",
						"You have the right to access, correct, and delete your data in accordance with GDPR.",
					],
				},
				law: {
					title: "7. Applicable law",
					paragraphs: [
						"These legal notices are governed by French law.",
						"In the event of a dispute, the competent courts may be seized in accordance with applicable law.",
					],
				},
				changes: {
					title: "8. Changes",
					paragraphs: [
						"Pierre Nicolas reserves the right to modify these legal notices at any time.",
						"Continued use of the site after a change constitutes acceptance of the updated notices.",
					],
				},
				abuse: {
					title: "9. Abuse reporting",
					paragraph:
						"If you notice illegal content or a rights violation, please report it to",
				},
				contact: {
					prefix: "A question about your privacy?",
					link: "Contact us",
				},
			},
		},
	},
	contactForm: {
		invalidForm: "Please fill in all fields correctly.",
		success: "Message sent!",
		error: "Error while sending",
		sentTitle: "Sent!",
		sentDescription:
			"Thanks for your message. We will get back to you very soon.",
		sendAnother: "Send another message",
		nameLabel: "Your name",
		nameError: "Name is too short",
		namePlaceholder: "Jane Doe",
		emailLabel: "Email",
		emailError: "Invalid email",
		emailPlaceholder: "jane@company.com",
		subjectLabel: "Subject",
		subjectPlaceholder: "How can we help?",
		messageLabel: "Message",
		messageError: "Minimum 10 characters",
		messagePlaceholder: "Tell us more about your request...",
		submit: "Send my message",
	},
	marketing: {
		nav: {
			links: [
				{ name: "Workflow", href: "/#workflow-studio" },
				{ name: "Pricing", href: "/pricing" },
				{ name: "FAQ", href: "/faq" },
			],
			login: "Log in",
			createProject: "Create a video",
			menuAriaLabel: "Menu",
		},
		hero: {
			eyebrow: {
				label: "Creator video studio",
				accent: "Reels, Shorts, TikTok",
			},
			titleStart: "Publish faster videos that speak the",
			titleHighlight: "language of the platforms.",
			description:
				"Framly is an AI studio for creators, influencers and social teams who need reels, shorts and TikToks with rhythm, style and a real series mindset.",
			trailer: {
				badge: "Hero trailer",
				eyebrow: "Sequence",
				format: "9:16 / Trailer",
				slides: [
					{
						title: "Hooks that stop the scroll.",
						description:
							"A short, readable opener built to catch attention from the very first second.",
					},
					{
						title: "Outputs made for Reels, Shorts and TikTok.",
						description:
							"The result keeps platform codes without falling into the generic AI tool mockup look.",
					},
					{
						title: "One idea becomes a real content rhythm.",
						description:
							"The goal is not only one video. The goal is a base that helps you publish more often.",
					},
				],
			},
			microStats: [
				{ value: "1 prompt", label: "Starting point" },
				{ value: "3-10 scenes", label: "Native pacing" },
				{ value: "Final MP4", label: "Ready to post" },
			],
		},
		creatorProof: {
			eyebrow: "Built for the creator economy",
			title: "A studio that actually speaks short-form culture.",
			description:
				"Framly is not just about AI generation. It is about cadence, angle variation, vertical formats and outputs that feel publishable.",
			audiences: [
				{
					label: "Use case 01",
					title: "Influencers & personal brands",
					description:
						"Turn an idea, angle or anecdote into a short video ready to catch attention.",
				},
				{
					label: "Use case 02",
					title: "Faceless creators & storytellers",
					description:
						"Publish more often without editing every variation by hand.",
				},
				{
					label: "Use case 03",
					title: "Social media studios",
					description:
						"Ship series, hook tests and vertical-first concepts faster.",
				},
			],
			signals: [
				"Series-friendly angles",
				"Outputs tuned for mobile",
				"More credible visual workflow",
				"Easier to iterate",
			],
		},
		heroInteractive: {
			badges: {
				studio: "AI video studio",
				scenes: "3 to 10 scenes",
			},
			title: "One prompt to launch the whole workflow",
			description:
				"Choose a style, a main character and a language, then let Framly produce scenes, audio, images, clips and assembly.",
			cards: [
				{
					title: "Educational",
					description: "For history, science and explainer formats.",
				},
				{
					title: "Cinema",
					description: "For more dramatic and immersive stories.",
				},
				{
					title: "Anime",
					description: "For pop-culture and gaming universes.",
				},
			],
			primaryCta: "Create my first video",
			secondaryCta: "See pricing",
			previewTitle: "Generation preview",
			previewBadge: "In a few steps",
			workflowSteps: [
				{
					title: "You describe the idea",
					description:
						"Example: history, science, storytelling, pop culture or dramatic narration.",
				},
				{
					title: "Framly builds the scenes",
					description:
						"The studio prepares the script, timings, image prompts and scene structure.",
				},
				{
					title: "The studio generates the final video",
					description:
						"You follow progress and finalize assembly from your creative workspace.",
				},
			],
			callout:
				"1 free test video, then credit packs to keep producing at the right pace.",
		},
		modeSelect: {
			estimation: {
				title: "Estimate a project",
				description: "Get a detailed cost estimate thanks to our AI.",
			},
			devis: {
				title: "Analyze quotes",
				description:
					"Check your PDF quotes: pricing, SIRET, insurance, missing items.",
			},
		},
		cta: {
			titleStart: "Go from a raw intuition to a real",
			titleHighlight: "publishing rhythm.",
			description:
				"The goal is not only to generate one video. The goal is to give you a studio that helps test more ideas, keep a cadence and ship outputs that feel native to the platforms.",
			stats: [
				{ value: "1 test video", label: "To start" },
				{ value: "Full workflow", label: "From brief to MP4" },
				{ value: "Creator cadence", label: "Social-first mindset" },
			],
			primaryCta: "Create my first video",
			secondaryCta: "See pricing",
			footnote:
				"Start with one free test video, then top up with credits based on your publishing rhythm.",
		},
		contact: {
			page: {
				titleStart: "A question about",
				titleHighlight: "your video studio?",
				description:
					"Product, pricing, feedback, support or partnerships: write to us and we will reply with the right context.",
			},
			title: "Why contact us?",
			reasons: [
				{
					title: "Product support",
					description:
						"We help you understand the workflow, the steps, and the right settings for your videos.",
				},
				{
					title: "Account & pricing questions",
					description:
						"Need help with your plan, your generations or your Stripe access? We reply quickly.",
				},
				{
					title: "Feedback & partnerships",
					description:
						"Testing Framly for content, media or agency use? Let's talk.",
				},
			],
			response: "Response",
			responseDelay: "Within 24-48h",
			formTitle: "Send me a message",
			formDescription: "We will get back to you with a personalized answer.",
			defaultSubject: "Framly support",
		},
		features: {
			eyebrow: "Why creators gain from it",
			title: "More cadence, more variations, less friction.",
			description:
				"Every Framly block serves the same goal: test hooks faster, keep visual direction and publish without stitching a workflow together by hand.",
			cards: [
				{
					title: "A system to multiply angles",
					description:
						"The same concept can become several outputs more easily, with a structure already designed for the scroll.",
					items: [
						"Test multiple hooks faster",
						"Turn one topic into a series",
						"Change tone without restarting",
						"Keep instant mobile readability",
					],
				},
				{
					title: "An output that speaks platform language",
					description:
						"The studio assembles elements designed for vertical video, with pacing, clarity and consistent outputs.",
					items: [
						"Short-form story beats",
						"Style-aligned images and clips",
						"Final assembly ready to publish",
						"More premium visual direction",
					],
				},
				{
					title: "A smoother creative chain",
					description:
						"Framly handles the mechanics while you stay focused on the angle, the pacing and the final result.",
					items: [
						"Storyboard before production",
						"Scene-by-scene edits and regeneration",
						"Clear visibility on every step",
						"Less friction from idea to render",
					],
				},
				{
					title: "Designed to sustain cadence",
					description:
						"When you need to publish often, consistency is the real challenge. The platform helps restart, adapt and finalize faster.",
					items: [
						"Reusable studio for multiple concepts",
						"Resume projects at the right step",
						"Simpler variations",
						"More credible for ongoing production",
					],
				},
			],
		},
		formatGallery: {
			eyebrow: "Creator formats",
			title: "Formats that feel like creator culture, not generic SaaS demos.",
			description:
				"Instead of flat product talk, the landing shows what Framly can actually feed: storytelling, product edits, explainers, aesthetic loops and fast-variation series.",
			items: [
				{
					tag: "Storytelling",
					title: "Mini-docs & lore drops",
					description: "For short, strong and memorable narrative publishing.",
					metric: "Hook led",
				},
				{
					tag: "Product",
					title: "Launch edits & product reveals",
					description:
						"For creators, brands or studios that want more premium drops.",
					metric: "Conversion ready",
				},
				{
					tag: "Explainers",
					title: "Faceless educational formats",
					description:
						"For condensing an idea into short, sequenced narration.",
					metric: "Retention",
				},
				{
					tag: "Aesthetic",
					title: "Mood reels & visual series",
					description: "For accounts driven by art direction and atmosphere.",
					metric: "Visual identity",
				},
			],
			spotlightLabel: "Why it matters",
			spotlightTopline: "Real usage",
			spotlightMetric: "Creator-first",
			spotlightTitle: "A homepage that shows concrete use cases more clearly.",
			spotlightDescription:
				"The goal is not to stack buzzwords. It is to show what Framly is for when you need to publish often, test angles and keep a credible visual level.",
			spotlightPills: [
				"Test multiple concepts faster",
				"Turn one topic into a series",
				"Keep outputs coherent and publish-ready",
			],
		},
		workflowStudio: {
			eyebrow: "Creative operating flow",
			title: "The studio handles the mechanics. You keep the intent.",
			description:
				"The real point is not only to generate. It is to move from an angle to an output without losing the thread, while keeping control where it matters most.",
			summary: [
				"Brief, storyboard, script, images, videos, final",
				"Each step stays visible and steerable",
				"Creators stay focused on ideas, not technical chains",
			],
			steps: [
				{
					badge: "Phase 01",
					title: "Shape the concept, tone and angle.",
					description:
						"Start from an intuition, a hook, a story or a series concept. The studio turns it into an actionable structure.",
					panelTitle: "What happens here",
					panelDescription:
						"Creative framing happens early: subject, style, duration, content type and narrative direction.",
					items: ["Hook", "Angle", "Style"],
				},
				{
					badge: "Phase 02",
					title: "Design the output before producing assets.",
					description:
						"Storyboard, script and prompts are visible before final generation. You tune the moments that truly need to carry the video.",
					panelTitle: "Key point",
					panelDescription:
						"Framly avoids the black-box feel: you see what will be produced, you adjust, then you launch.",
					items: ["Storyboard", "Script", "Prompts"],
				},
				{
					badge: "Phase 03",
					title: "Generate, track, iterate and ship.",
					description:
						"Audio, images, clips and final assembly happen in a readable flow, with targeted regeneration when one scene needs to evolve.",
					panelTitle: "Final output",
					panelDescription:
						"You keep a workflow compatible with real publishing cadence, not just one experimental one-off.",
					items: ["Clips", "Assembly", "Iterations"],
				},
			],
		},
		pricing: {
			tryFree: "Try for free",
			recommended: "Recommended",
			switchToPrefix: "Upgrade to",
			page: {
				titleStart: "Choose the pace",
				titleHighlight: "of your video studio.",
				description:
					"Start with 1 free test video, then top up with credits based on your production rhythm.",
				faqTitle: "Frequently asked questions",
				disclaimerFree: "No credit card required for the free offer.",
				disclaimerStripe: "Powered by Stripe • 100% secure",
				faq: [
					{
						question: "What does the free offer include?",
						answer:
							"You can test Framly with 1 free test video, which means 5 included credits to discover the workflow without a credit card.",
					},
					{
						question: "Can I cancel the Pro subscription?",
						answer:
							"Yes, anytime from your customer area. No time commitment and no penalties.",
					},
					{
						question: "Are my projects confidential?",
						answer:
							"Your prompts and generations are used to produce your video inside your workspace. They are not publicly exposed by default.",
					},
					{
						question: "What is the Pro plan for?",
						answer:
							"The Pro plan is mainly for teams or recurring use cases that need more guidance. The main path remains credit packs.",
					},
				],
			},
		},
		trustBar: {
			description:
				"A complete video workflow designed to go from concept to final render",
			items: [
				"Prompt to structured scenes",
				"Voice-over for each scene",
				"Image + video generation",
				"Final MP4 assembly",
			],
		},
	},
	footer: {
		navigation: {
			marketing: [
				{ label: "Features", href: "/#features" },
				{ label: "Pricing", href: "/pricing" },
				{ label: "Contact", href: "/contact" },
			],
			dashboard: [
				{ label: "Dashboard", href: "/dashboard" },
				{ label: "Settings", href: "/settings" },
				{ label: "Help", href: "/support" },
			],
		},
		legal: [
			{ label: "FAQ", href: "/faq" },
			{ label: "Privacy", href: "/privacy" },
			{ label: "Terms", href: "/terms" },
			{ label: "Legal notice", href: "/mentions" },
		],
		descriptions: {
			marketing:
				"The studio that turns an idea into a short video with scenes, voice-over, images and final assembly.",
			dashboard:
				"Your creation workspace to generate, track and finalize AI short videos.",
		},
		titles: {
			marketing: "Product",
			dashboard: "Navigation",
			resources: "Resources",
		},
		copyright: "All rights reserved.",
		dashboardStatus: "Connected to your video studio",
	},
} as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeDeep<T>(base: T, overrides: unknown): T {
	if (Array.isArray(base)) {
		return (Array.isArray(overrides) ? overrides : base) as T;
	}

	if (isPlainObject(base)) {
		const result: Record<string, unknown> = { ...base };
		if (!isPlainObject(overrides)) {
			return result as T;
		}

		for (const [key, value] of Object.entries(overrides)) {
			const current = result[key];
			result[key] =
				isPlainObject(current) || Array.isArray(current)
					? mergeDeep(current, value)
					: value;
		}

		return result as T;
	}

	return (overrides ?? base) as T;
}

export const SUPPORTED_LANGUAGES = ["fr", "en"] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: AppLanguage = "fr";

const enCopy = mergeDeep(frCopy, enOverrides);

export const WEB_COPY: Record<AppLanguage, typeof frCopy> = {
	fr: frCopy,
	en: enCopy,
};

export function getWebCopy(language: AppLanguage = DEFAULT_LANGUAGE) {
	return WEB_COPY[language] ?? WEB_COPY.fr;
}

export const webCopy = frCopy;
