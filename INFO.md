# Framly - Etat actuel de l'app

## TL;DR
Framly est aujourd'hui un studio SaaS de generation de videos courtes par IA.

Le produit vivant dans le code n'est plus un prototype flou: le coeur video est bien en place, avec:
- onboarding public et marketing alignes sur la video
- auth + dashboard utilisateur
- creation d'un projet video depuis un prompt
- decoupage en scenes
- generation ou non de narration
- generation d'images
- generation de clips video
- assemblage final en MP4
- edition retroactive des etapes du wizard avec invalidation differee des assets impactes
- historique des rendus finaux assembles pour un meme projet video
- archivage / restauration de projets
- suivi multi-publications par projet (`TikTok`, `YouTube Shorts`, `YouTube`) avec URL et metriques manuelles
- polling, reprise du wizard, regeneration scene par scene et annulation des jobs
- billing centre sur des credits avec recharge Stripe one-shot

`INFO.md` ci-dessous decrit l'etat reel du repo au 2026-04-09.

---

## Produit actuel

### Proposition de valeur
Transformer une idee en video courte prete a partager.

Le flow principal:
1. l'utilisateur ouvre `/projects/new`
2. il decrit son sujet
3. il choisit des presets de direction creative
4. Framly propose un storyboard initial via un appel IA borne, sur une structure de scenes calculee par le backend
5. l'utilisateur ajuste si besoin
6. il lance les etapes suivantes manuellement
7. Framly produit les assets puis assemble la video finale

### Ce que l'utilisateur peut configurer aujourd'hui
- template: `educatif`, `cinema`, `anime`
- duree cible: `15`, `30`, `45`, `60` secondes
- categorie de contenu dans l'UI setup: `knowledge`, `transformation`, `speculative`, `embodied`, `atmospheric`
- type de video persiste via `visualStyle`, avec notamment:
  `none`, `historical`, `science`, `documentary`, `construction`, `before_after`, `restoration`, `makeover`, `what_if`, `mashup`, `absurd`, `body`, `mental`, `pov`, `dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `editorial`
- mapping reel `categorie -> type` dans l'UI:
  - `knowledge` -> `none`, `historical`, `science`, `documentary`
  - `transformation` -> `construction`, `before_after` (presente en UI comme `Renovation`), `restoration`, `makeover`
  - `speculative` -> `what_if`, `mashup`, `absurd`
  - `embodied` -> `body`, `mental`, `pov`
- `atmospheric` -> `dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `editorial`
`categorie -> type -> storyboard`
- personnage central: retire des flux actifs. Le setup web, les defaults de `visualStyle`, le wizard et le backend normalisent desormais toute valeur recue vers `none`; l'ancien enum reste surtout present pour compat type/API le temps de nettoyer completement le legacy
- ton: encore stocke et utilise cote pipeline (`humor`, `serious`, `dramatic`), mais n'est plus expose comme choix principal dans le setup; il est maintenant derive du type choisi
- l'ancien concept de "vibe" plate a ete remplace dans l'UI par `categorie -> type`
- compat legacy cote types/back: `readable`, `cinematic`, `dream`, `surreal` sont encore normalises et supportes
- la contrainte SQL `videos.visual_style` a ete etendue pour accepter les nouveaux types categories (`historical`, `construction`, `mashup`, `body`, etc.)
- mode audio: `narration` ou `none`
- la langue configuree dans le setup couvre a la fois la narration et le texte narratif/sous-titres; elle reste donc visible quand les sous-titres sont actives, meme sans narration (`audioMode = none && subtitleEnabled`)
- piste d'ambiance optionnelle: preset musical choisi avant generation, puis reutilise a l'assemblage final
- UX ambiance musicale: l'UI montre d'abord `Aucune ambiance` + les suggestions, puis ouvre la bibliotheque complete avec recherche
- le setup conserve `15 / 30 / 45 / 60` comme seul vrai choix de duree user, mais affiche maintenant aussi une duree recommandee calculee a partir du type choisi et de la densite du prompt, avec application en un clic
- les defaults de `visualStyle` ne reinjectent plus de preset personnage legacy (`scientist`, `everyman`, `skeleton`, etc.)
- quand `audioMode = none`, le setup expose maintenant aussi un toggle `son natif du clip`: s'il est actif, l'assemblage garde le son source des clips quand il existe et n'ajoute l'ambiance qu'en fallback si aucun son natif n'est present
- langue: `fr` et `en` actives dans l'UI
- la traduction commence aussi a etre branchee cote API pour le flux video: une premiere couche shared de codes/messages d'erreur permet deja de renvoyer certaines erreurs backend video en `fr` ou `en` au lieu de dependre uniquement de strings FR hard-codees
- le client web envoie maintenant explicitement la langue d'interface via `Accept-Language`, ce qui aligne les erreurs API video sur la langue choisie dans l'app plutot que sur la locale navigateur seule
- sous-titres: actives par defaut dans le setup, toggle stocke en base et incrustation finale geree par l'assemblage quand l'option est active, y compris en mode sans narration audio si les scenes contiennent du texte
- les URLs publiques des medias regeneres reutilisant un chemin de storage stable sont maintenant versionnees cote API pour eviter que la preview web conserve une ancienne image ou un ancien audio en cache apres regeneration

### Parcours video reel dans l'UI
Le wizard video n'est plus seulement "prompt -> magie noire". Il est semi-guide:

1. `Brief` (setup form)
2. `Storyboard` (ajustement des beats de scenes avant decomposition)
3. `Script` (narration / validation)
4. `Images`
5. `Vidéos`
6. `Finale`

Le stepper affiche ces 6 etapes. Les noms dans le code restent `ScenesStep`, `VideosStep`, etc. — seul le label UI a change.

Le storyboard est une etape intermediaire entre le brief et le script: apres la generation du storyboard par l'IA, l'utilisateur ajuste les beats de scenes puis lance la decomposition. Techniquement le storyboard partage `displayStep = 0` avec le setup form, discrimine par `hasStoryboardFlow`. Il s'affiche avec le meme `VideoStepHeader` (stepper, `activeIndex = 1`) que les autres etapes. Navigation:
- retour depuis Storyboard → setup form en lecture seule (`showBriefFromStoryboard = true`, `isReadOnlyBrief = true`)
- continuer depuis Storyboard → decomposition des scenes, `displayStep = 1`
- retour depuis Script → Storyboard (pas le setup form)
- `isPromptReviewMode` exclut desormais `hasStoryboardFlow` pour eviter les conflits de navigation
- chaque scene storyboard peut maintenant aussi transporter une memoire cachee de direction (`userBeat`, `visualBeat`, `reveal`, `mustPreserve`, `forbidden`) conservee entre la proposition initiale et la decomposition, sans complexifier l'UI
- le projet stocke maintenant aussi une memoire auto de continuite apres storyboard: `cast_bible` (personnages recurrents avec traits/tenues/must-keep), `continuity_bible` (moment de la journee, meteo, epoque, motifs visuels, progression destruction/lumiere, profils de lieux, directives scene-par-scene), et des `characterIds` par scene storyboard/decomposee, reinjectes ensuite dans la decomposition et les prompts media avec selection contextuelle selon la scene
- la decomposition scene-par-scene demande maintenant aussi des beats cinematographiques internes (`shotIntent`, `startingFrame`, `turningPoint`, `endingFrame`, `cameraFeel`, `dramaticFocus`) pour mieux structurer les `videoPrompt`; ces champs servent a guider la mise en scene generee sans ajouter de nouveau contenu invente ni changer le contrat persiste expose au produit
- la generation de cette memoire n'est plus confiee a un seul gros appel IA: un premier appel produit `cast + continuity + locations`, puis un second appel plus petit produit uniquement les directives scene-par-scene (`focusCharacterIds`, `locationId`, composition, emotions, exclusions), avant arbitrage final deterministe cote backend
- cote `decompose`, le backend ne retombe plus sur un fallback creatif en production si l'IA renvoie un JSON invalide ou des scenes trop faibles: il prefere maintenant un `retry JSON`, puis au besoin un `quality retry` complet quand certaines scenes restent trop faibles, avant un echec propre; seul le `fake mode` de dev garde encore un chemin de faux scenes

Important:
- si `audioMode = narration`, la revue des scenes inclut la generation et la validation des voix
- si `audioMode = none`, l'etape `Script` reste une etape de validation obligatoire du texte de scene / narration, sans generation de voix, et ne doit pas etre consideree comme validee automatiquement juste apres la decomposition
- les etapes aval sont lancees explicitement par l'utilisateur
- l'etape finale ne passe plus par aucun etat intermediaire "Pret pour l'assemblage", y compris dans le header/step meta: `Finale` n'affiche plus que 3 etats produit (`assemblage en cours`, `erreur d'assemblage`, `video finale prete`) et l'assemblage se declenche automatiquement quand le projet arrive a cette etape avec des clips exploitables
- quand l'utilisateur revient en arriere depuis une etape avancee, `Script`, `Images` et `Vidéos` restent des etapes actives et editables; seul le brief initial (`Brief`) reste en consultation / regeneration dediee; le storyboard reste accessible depuis le retour de l'etape Script
- l'app memorise la vraie derniere etape consultee pour reprendre un projet, pas simplement l'etape la plus avancee atteinte auparavant
- l'utilisateur peut revenir sur une etape precedente apres coup, enregistrer un draft, puis reappliquer seulement les etapes impactees sans perdre visuellement les assets deja generes
- le CTA "generer les assets manquants" du wizard persiste d'abord les prompts locaux, puis lance une generation batch ciblee par `sceneIds` pour eviter les conflits de statut quand plusieurs scenes manquent en meme temps
- une modification de script invalide surtout l'audio (et l'assemblage final), une modification de prompt image invalide l'image puis la video de la scene, une modification de prompt video invalide seulement la video de la scene
- les images / videos existantes restent visibles tant qu'elles n'ont pas ete regenees, mais sont marquees obsoletes dans le flow
- un retour sur `Storyboard` sans modification ne relance plus de decomposition; quand des beats changent, seules les scenes storyboard modifiees sont remappees cote script/prompts afin de conserver les narrations et assets inchanges
- les cartes `Images`, `Vidéos` et `Script` affichent maintenant toutes un tag `obsolete / a mettre a jour` coherent quand un rendu existe encore mais qu'il n'est plus a jour
- cote wizard, un asset `obsolete` n'est plus traite comme `manquant` pour la navigation: `Images` et `Videos` laissent maintenant `Continuer` tant qu'un rendu existe deja, et la regeneration de l'aval reste un choix explicite local a l'etape
- quand l'utilisateur reapplique une etape brouillon (par ex. regeneration image ou video), `dirty_from_step` avance desormais vers l'etape suivante (`Images -> Videos -> Finale`) au lieu de rester bloque sur l'etape deja relancee, ce qui evite un bandeau "Modifications en brouillon" trompeur pendant une premiere regeneration
- cote wizard, la premiere etape a reappliquer (`dirty_from_step`) est traitee comme l'etape active du projet; le mode `draft` ne s'affiche plus sur cette etape elle-meme, seulement sur d'eventuelles etapes aval deja depassees
- cote front, le wizard distingue maintenant les brouillons locaux non sauvegardes du `dirty_from_step` persiste en base: l'etat local est purge apres sauvegarde reussie, et les transitions normales (`continue`, generation batch, assemblage) n'envoient plus de `PATCH /projects/:id/scenes` inutiles s'il n'y a aucune vraie modification locale
- cote front, le polling projet ne boucle plus inutilement sur un etat `pending` stable sans job actif (ex. scenes materialisees en mode `audioMode = none` juste apres `Storyboard -> Script`)
- chaque projet video dispose maintenant aussi d'un nom court editable (`projects.title`) distinct du prompt long
- le nom court genere automatiquement depuis le prompt prend maintenant la premiere ligne non vide plutot qu'un extrait brut multi-lignes, ce qui evite les titres coupes au milieu des consignes
- les projets peuvent maintenant etre archives (`projects.is_archived`, `projects.archived_at`) pour sortir du dashboard, du sidebar et des listes actives sans supprimer le contenu
- un projet peut maintenant aussi stocker plusieurs publications sociales dans `project_publications` avec plateforme, URL, date de publication et metriques (`view_count`, `like_count`, `comment_count`)
- la page projet video detail utilise maintenant des tabs de niveau layout: `Studio` (wizard), `Historique` (versions finales), `IA` (journal technique des appels de decomposition) et `Reglages` (renommage, archive, publications, suppression)
- l'onglet `Historique` affiche chaque rendu final avec une vraie carte espacee, une ouverture en modal pour l'aperçu video, et des actions directes de telechargement / partage par version
- l'onglet `IA` expose maintenant les appels IA rattaches au projet: decomposition, generation image et generation video, avec provider, modele, scene, prompts, tokens quand disponibles, latence, payloads et erreurs eventuelles
- en cas d'echec d'assemblage, l'utilisateur peut maintenant relancer l'assemblage directement depuis l'etape finale
- quand la video finale est prete, l'etape finale (`FinalVideoStep`) propose le telechargement, le partage natif (Web Share API avec fallback copie du lien) et la creation d'une nouvelle video; cette meme etape finale sert aussi de loading pendant l'assemblage, sans page dediee supplementaire. L'historique des rendus finaux reste reserve a la page dediee `Historique`. Le layout est side-by-side sur desktop: video a gauche (304×540px, ratio 9:16), panneau droit avec titre + extrait du prompt + boutons empiles (Download primary, Share secondary, Nouvelle video ghost)
- pendant les generations d'images/videos, le wizard affiche maintenant un compteur de progression intra-step (`X / Y` assets prets + elements en cours), distingue visuellement les scenes `non generees` vs `obsoletes`, garde les actions de preview visibles sur mobile/touch, et n'immobilise plus toutes les cartes pendant un batch: seules les scenes effectivement en cours restent verrouillees
- chaque carte de scene expose maintenant aussi une action de telechargement directe pour l'asset deja disponible du step courant: audio dans `Script`, image dans `Images`, video dans `Vidéos`
- l'etape `Storyboard` aide maintenant a corriger un delta de duree exact avec un message prescriptif et un CTA d'auto-ajustement; ce recalage reste aligne sur le contrat scene `5 / 7 / 10` en redistribuant automatiquement la grille de durees au lieu d'injecter des valeurs libres incompatibles
- l'etape finale enrichit l'attente d'assemblage avec des messages de progression tournants, distingue aussi le pre-lancement d'assemblage du vrai statut `assembling`, et le feedback `Lien copié` affiche maintenant une fenetre visible avec compte a rebours
- le setup applique aussi des presets contextuels via le `type` choisi, y compris une ambiance musicale suggeree

### UX setup actuelle
Le setup n'est plus un formulaire plat. Il guide deja assez fortement la creation:

- selection de la categorie en premier
- selection du type juste apres la categorie
- reveal progressif des reglages apres le type
- placeholder du prompt adapte au type choisi
- le champ prompt du setup accepte maintenant jusqu'a `5000` caracteres cote UI (aligne avec l'API) et bloque la generation si le brief fait moins de `25` caracteres, avec un message d'aide traduit
- le champ prompt du setup affiche maintenant aussi en direct le nombre de caracteres restants avant de debloquer la generation, pour eviter les essais de soumission inutiles
- le champ prompt du setup est maintenant redimensionnable verticalement via la poignee native du textarea, avec une action icone pour copier rapidement le brief
- le champ prompt du setup applique maintenant aussi une garde locale sur certains contenus sensibles frequemment bloques par les providers (sexuel explicite, violence graphique, automutilation, sexualisation de mineurs): le textarea passe en etat erreur, affiche une aide dediee et desactive la soumission; les formulations d'exclusion explicites du type `sans gore` / `eviter la violence graphique` ne sont toutefois plus bloquees comme si elles demandaient ce contenu
- le ton n'est plus selectionne manuellement dans l'UI; il est derive du type
- le setup utilise maintenant un langage visuel uniforme base sur des icones, sans melange emoji / icones dans les cartes de selection
- bloc "Ambiance musicale" compacte par defaut
- affichage initial de `Aucune ambiance` + recommandations
- ouverture de la bibliotheque complete via un CTA dedie
- recherche locale par nom, description ou tags dans la bibliotheque

### Monetisation actuelle
Le modele actif est desormais lisible:

- 5 credits sont offerts a l'inscription
- 5 credits sont consommes a la creation d'un nouveau projet video
- le dashboard et le sidebar affichent le solde restant
- la page `settings/pricing` pousse d'abord les packs de credits
- l'achat Stripe one-shot de packs de credits est cable via checkout + webhook
- l'abonnement existe encore cote Stripe / profil, mais il est de-emphase dans l'UI car le coeur de valeur actuel reste la recharge a la demande

### Hypothese de cout unitaire
En lisant les providers reels du repo au 2026-04-08, le cout variable d'une video reste surtout porte par la generation video:

- decomposition texte: `gpt-4.1` par defaut (ou `gpt-4.1-mini` en mode `lowQuality`) via OpenAI, avec override possible via `OPENAI_DECOMPOSE_MODEL` / `OPENAI_DECOMPOSE_MODEL_LOW_QUALITY`, ou `anthropic/claude-3.5-sonnet` via `fal-ai/any-llm` selon le provider configure (`TextGenerationProvider: "openai" | "fal"`)
- `POST /projects/decompose` et `POST /projects/storyboard/propose` appliquent maintenant aussi une validation shared de sensibilite sur le brief principal et les `sceneBriefs`; en cas de match, l'API repond avec `SENSITIVE_PROMPT` traduit au lieu de laisser remonter tel quel un message provider type `Your request was blocked by our moderation system.`
- narration: `tts-1-hd` (ou `tts-1` en mode `lowQuality`), `fal` ou `kokoro` (local)
- image: `fal-ai/flux-general`
- video: `fal-ai/kling-video/v2/master/image-to-video` par defaut

Ordre de grandeur retenu pour une video "standard" de production:

- texte + orchestration: ~0.02 a 0.05 USD
- narration: ~0.01 a 0.04 USD
- images: ~0.20 a 0.45 USD selon le nombre de scenes
- videos: ~4 a 10+ USD selon le nombre de scenes et leur duree

Conclusion produit/pricing:

- 1 video ne peut pas rester a `1 credit` sans sous-pricer tres fortement l'infra
- le bon compromis actuel est `5 credits = 1 nouveau projet video`
- `5 credits` gratuits = `1` vraie video test
- les packs doivent ensuite viser une valeur d'environ `6` a `7.5` EUR par video selon volume

Packs retenus dans le code:

- `20 credits` / `29 EUR` ~= `4` videos
- `50 credits` / `69 EUR` ~= `10` videos
- `120 credits` / `149 EUR` ~= `24` videos

Ce pricing reste coherent avec un studio IA encore couteux a produire, tout en gardant un premier test gratuit.

---

## Surface produit

### Frontend
- `apps/web`
- Next.js App Router
- `reactStrictMode` est explicitement desactive dans `apps/web/next.config.js` pour eviter les doubles executions client en developpement qui dupliquaient certains fetchs montes via `useEffect`
- auth guard global + providers utilisateur/videos
- systeme de composants UI interne (`Button`, `ToggleButton`, `SearchInput`, `Badge`, etc.)

Pages majeures:
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/app/(auth)/login/page.tsx`
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/projects/new/page.tsx`
- `apps/web/app/(authenticated)/projects/[id]/page.tsx`
- `apps/web/app/(authenticated)/projects/(list)/page.tsx`
- `apps/web/app/(authenticated)/videos/*` sert maintenant de surface legacy de redirection vers `/projects/*`
- `apps/web/app/(authenticated)/settings/page.tsx`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`
- `apps/web/app/(authenticated)/support/page.tsx`

### Backend
- `apps/api`
- Fastify
- routes auth, profiles, billing, contact, videos
- orchestration des jobs video via queue
- la base utilise maintenant `projects` comme table canonique pour l'objet de travail principal, tandis que `videos` designe l'historique des rendus finaux assembles

Entrees utiles:
- `apps/api/src/routes/api.ts`
- `apps/api/src/routes/project/project.routes.ts`
- `apps/api/src/services/project/project.service.ts`
- `apps/api/src/services/jobs/projectWorker.ts`

### Shared
- `packages/shared`
- types video, constantes UI, pricing, storage keys
- debut d'une couche i18n partagee pour les erreurs API via `packages/shared/src/i18n/api-errors.ts`

Fichiers centraux:
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`
- `packages/shared/src/constants/pricing.ts`
- le wizard detail de `/projects/[id]` n'est plus concentre dans une seule page: la page Next est maintenant tres fine et delegue la logique a `apps/web/components/videos/wizard/useProjectWizardController.ts`, `ProjectWizardProvider.tsx`, `ProjectWizardContent.tsx` et `videoWizard.utils.ts`
- le wizard commence aussi a etre redecompose plus finement: les helpers de comparaison / normalisation de drafts scenes et storyboard sont maintenant sortis dans `apps/web/components/videos/wizard/wizardSceneDraft.utils.ts`
- le setup form video commence lui aussi a separer config et rendu: icones, constantes de validation et heuristiques de recommandation de duree vivent maintenant dans `apps/web/components/videos/projectSetup.helpers.tsx`
- le setup form video est maintenant davantage decoupe en sections reutilisables: `apps/web/components/videos/setup/ProjectSetupCategorySection.tsx`, `ProjectSetupTypeSection.tsx`, `ProjectSetupPromptSection.tsx`, `ProjectSetupAmbienceSection.tsx`, `ProjectSetupTemplateSection.tsx`, `ProjectSetupAudioSection.tsx`, `ProjectSetupDurationSection.tsx` et `ProjectSetupFooter.tsx`
- le layout detail de `/projects/[id]` porte aussi maintenant la navigation projet (`Studio`, `Historique`, `IA`, `Reglages`) dans `apps/web/app/(authenticated)/projects/[id]/layout.tsx`, avec les routes dediees `history/page.tsx`, `ai/page.tsx` et `settings/page.tsx`
- ce layout detail ne refetch plus directement `/projects/:id` au montage uniquement pour le header; il derive maintenant le titre / favori depuis le contexte projets deja synchronise par le polling du wizard

---

## Pipeline video reel

### 1. Storyboard puis decomposition
La creation ne passe plus directement par une decomposition IA complete.

1. le setup demande d'abord une proposition de storyboard
2. le backend calcule la structure (nombre de scenes, durees `5`, `7`, `10`, ordre)
3. une passe IA "storyboard only" remplit les beats de scenes sans generer encore narration finale ni prompts media
4. un draft `storyboard_ready` est cree avec ces scenes pre-remplies
5. l'utilisateur edite les beats
6. la decomposition IA finale n'intervient qu'au moment de continuer depuis le storyboard, en respectant ces `sceneBriefs` comme source de verite

Important:
- la proposition initiale de storyboard doit maintenant respecter exactement la duree cible choisie; le mismatch de temps n'est plus cense apparaitre avant une edition manuelle des scenes
- les `brief` de storyboard sont generes dans la langue du projet (`fr` ou `en`), pas en anglais par defaut

Observabilite:
- les appels provider de decomposition, generation image et generation video sont maintenant journalises dans `project_ai_calls`
- chaque tentative garde un `trace_group_id`, le `project_id`, le `scene_id` quand applicable, le provider, le modele, les prompts system/user/final, la date, la latence, les tokens quand disponibles, la reponse brute et l'erreur si l'appel echoue
- lors d'une creation initiale, la decomposition est d'abord tracee sans projet puis rattachee au `project_id` final au moment du `POST /projects`; lors d'un rebuild sur un projet existant, le log est rattache directement au projet

Chaque scene contient notamment:
- `id`
- `order`
- `narration`
- `sceneKeyword` transitoire cote decompose IA, utilise ensuite par le backend comme ancre visuelle compacte
- plusieurs ancres structurees en plus de `sceneKeyword`: `visualSubject`, `discoveryPoint`, `motionBeat`, `locationAnchor`, `transitionType`, pour mieux separer sujet visuel, point de decouverte, mouvement, ancrage de lieu et role du passage entre scenes
- un objet libre `sceneSignals` peut maintenant aussi stocker des signaux optionnels attendus seulement pour certaines familles (`mechanismFocus`, `proofDetail`, `visualContrast`, `worldRule`, `cameraDistance`, etc.), afin d'adapter la sortie du LLM au `visualStyle` et, en legacy, a certains profils internes sans figer tous les cas dans le schema commun
- `imagePrompt`
- le backend applique maintenant un garde-fou de longueur sur `narration` pendant la decomposition pour respecter le plafond de caracteres par duree/langue, y compris quand la scene retombe sur un fallback
- `videoPrompt`
- `duration`

Points notables:
- la decomposition tient compte du template, du ton derive, du type (`visualStyle`), du personnage, de la langue et du mode audio
- le storyboard initial est maintenant propose par une IA bornee, mais uniquement sous forme de `sceneBriefs`; la narration, les `imagePrompt` et les `videoPrompt` ne sont generes qu'apres validation du storyboard
- le catalog manual a ete elargi pour mieux coller aux usages short-form reels: reconstitution historique, declin d'empire, chaines de cause, labour invisible, world simulation, divergence historique, poolrooms, emergency broadcast, niveau PS2 oublie, glamour produit, etc.
- cote back, la sous-categorie peut etre traduite en profils de scene specifiques via `decomposeRules.ts` (`SUBCATEGORY_GOAL_SETS`, `buildPromptContinuityPackFromRules`), mais ce niveau de personnalisation n'est pas encore expose dans le setup principal
- les resolvers image/video dedupliquent maintenant les segments repetes d'instructions de profil pour eviter les prompts gonfles ou dupliques
- le fallback `pov` a aussi ete durci pour les prompts d'exploration / urbex: en cas de decomposition IA ratee, il ne retombe plus sur des scenes meta type `le sujet progresse ici`, mais sur un mini arc concret d'exploration / indice / reveal
- ce catalog reste volontairement manuel pour l'instant: pas de premier call IA de classification, pas de changement majeur d'UX sur le setup
- le setup produit maintenant un cadrage editorial plus explicite via `categorie -> type`, sans ajouter de champ libre supplementaire
- la duree totale cible influence le plan des scenes: le prompt de decomposition injecte la duree user demandee et le plan verrouille scene par scene (`15 / 30 / 45 / 60` secondes, decoupe en plans de `5 / 7 / 10` secondes)
- les reglages de sortie du formulaire sont aussi reinjectes dans le prompt de decomposition: mode audio, sous-titres actifs ou non, conservation eventuelle du son source et piste d'ambiance choisie. En mode sans sous-titres, la consigne interdit de faire porter le sens par des captions, title cards ou texte lisible a l'ecran
- en video sans voix / sans sous-titres, le prompt de decomposition preserve maintenant mieux les enjeux emotionnels explicitement demandes par le brief (personnes vulnerables, separation, abandon, hesitation, gestes humains), au lieu de les reduire a une ambiance symbolique ou a des objets abandonnes
- la creation d'une nouvelle video passe maintenant par un mini flow storyboard persistant: le form initial lance d'abord une proposition de scenes, puis cree un projet brouillon que l'utilisateur peut editer / reordonner / ajouter / supprimer beat par beat avec controle de duree totale avant la vraie decomposition finale
- ce storyboard n'est plus seulement local: les projets peuvent maintenant etre crees en statut `storyboard_ready` avec `storyboard_scenes` stocke en base, avant la vraie decomposition finale
- quand ce storyboard manuel est present, la decomposition finale accepte maintenant `sceneBriefs[]` et traite ces beats comme un plan verrouille: elle peut les clarifier et les transformer en narration / `imagePrompt` / `videoPrompt`, mais ne doit plus reinventer un autre arc narratif
- un endpoint dedie cree maintenant ce brouillon storyboard (`POST /projects/storyboard`) et un second permet de sauvegarder ses edits (`PATCH /projects/:id/storyboard`) avant de lancer la materialisation des scenes finales
- le bouton `Continuer` du storyboard ne passe plus par un reset global du projet: il redecompose depuis `storyboard_scenes`, conserve les `id` de scenes quand possible puis reapplique le resultat via la meme logique que `PATCH /projects/:id/scenes`, ce qui reutilise les stale flags existants (`audioStale`, `imageStale`, `videoStale`, `dirtyFromStep`) au lieu de tout invalider aveuglement
- modifier une scene storyboard met donc surtout a jour la scene derivee correspondante et invalide en aval ce qui depend d'elle; ajouter ou supprimer une scene reste plus disruptif car l'ordre et la timeline changent, mais la logique reste centralisee dans le meme diff de scenes que le reste du produit
- les scenes derivees portent maintenant aussi un `storyboardSceneId`, ce qui permet de les rematcher proprement meme si l'utilisateur ajoute ou supprime une scene au milieu du storyboard; la comparaison backend n'est plus strictement indexee
- la somme des durees du storyboard est maintenant validee aussi cote backend (pas seulement dans le front) lors de la creation et de la mise a jour du brouillon storyboard, pour forcer une timeline strictement coherente avec la duree cible choisie
- la decomposition utilise maintenant un premier appel "directeur creatif" qui construit le plan verrouille du film: idee centrale, details a preserver, reveal principal, interdits, logique TikTok et scene briefs ordonnes avec `userBeat`, `visualBeat`, `reveal`, duree et intention
- le deuxieme appel n'est plus cense reinventer l'arc: il execute le plan verrouille du directeur creatif et ecrit les narrations, `sceneKeyword`, champs visuels structures et `imagePrompt` / `videoPrompt` finaux
- les scenes suivent une progression explicite `hook -> developpement -> payoff` ou un arc atmospherique selon le type choisi
- chaque scene est maintenant davantage dirigee comme un beat de reel avec une intention, une energie et une ambiance explicites
- les prompts image et video dependent a nouveau prioritairement de l'IA pendant la decomposition: le backend conserve les prompts proposes quand ils sont exploitables, puis agit comme filet de securite minimal (nettoyage, securite, longueur, fallback si prompt vraiment inutilisable)
- le planner reste surtout pilote par le prompt utilisateur et le `type`; les sous-categories ne doivent plus imposer de payoff narratif specialise comme une porte, une salle intacte ou une menace abstraite si le prompt ne le demande pas
- le fallback narratif / image / video ne choisit plus de canevas sujet-specifique par detection de mots-cles (`Rome`, `Pompéi`, `piscine`, `Titanic` / urbex, etc.); si l'IA renvoie une scene exploitable elle est conservee, et en cas de scene vide le backend retombe seulement sur un fallback generique par style
- les ancres historiques de prompts media privilegient encore des details specifiques a Pompéi quand le sujet le demande, mais elles ne servent plus a declencher un scenario fallback complet cote backend
- le controle qualite post-decomposition ne fait plus de validation lexicale creative par style (`historical`, `science`, `documentary`, `liminal`, etc.): il ne fait retomber sur un fallback que si la scene est vraiment vide, afin de laisser l'IA porter le sujet et d'eviter les contaminations par regex
- la resolution finale des prompts image / video applique encore un nettoyage structurel / securite et des garde-fous de prompt media, mais n'est plus censee remplacer une scene IA exploitable par un canevas backend parce qu'elle ne matche pas une liste de mots-cles
- quand l'IA fournit deja un `imagePrompt` exploitable, l'enrichissement conserve ce prompt mais reinjecte aussi le style global derive du template et du `visualStyle` (`cinema`, `historical`, etc.), afin d'eviter des images trop illustratives ou dessinées par manque de contrainte photorealiste / cinematographique
- la phase worker de generation d'images et la regeneration scene par scene repassent aussi par cette resolution enrichie avant l'appel provider; un projet deja cree peut donc recuperer le style global au moment de relancer une image, meme si son prompt stocke initial etait trop peu style
- le template `cinema` force maintenant davantage le rendu live-action / photorealiste dans les prompts image (`strict photorealistic cinematic frame`, `live-action film still`) et exclut explicitement illustration, dessin, peinture, cartoon, anime et concept art
- la resolution de fragments visuels ne transforme plus automatiquement des mots d'ambiance comme `vide`, `silence`, `immobile` ou `abandonne` en grammaire liminal / poolrooms hors styles atmospheriques, afin d'eviter la contamination des sujets historiques ou documentaires
- les garde-fous visuels commencent a etre centralises dans des regles declaratives par type (indices positifs, contraintes negatives, politique de presence humaine) plutot que d'etre disperses uniquement via des heuristiques ad hoc
- la decomposition injecte aussi maintenant un petit "continuity pack" par type dans le prompt systeme (elements obligatoires, elements interdits, template image, template video), mais ces consignes guident le LLM en amont au lieu de servir de test regex dur apres generation
- ce resserrage s'etend maintenant a davantage de types: `science`, les types conceptuels (`what_if`, `mashup`, `absurd`) et plusieurs types atmosphere (`dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `editorial`) recoivent un continuity pack plus specifique dans le prompt systeme
- pour les projets avec `cast/continuity bible`, la resolution finale des personnages d'une scene est maintenant arbitree de facon deterministe a partir des `sceneDirectives`: `focusCharacterIds` d'abord, puis `characterIds` du storyboard/decompose, avec application stricte des exclusions (`excludedElements`) avant reinjection dans les prompts image/video
- cote fallback, le sujet derive du prompt user est maintenant nettoye avant reinjection: si le prompt ressemble surtout a une instruction ("Fais une video...", etc.), le fallback essaie d'extraire un vrai sujet (`Sujet: ...`, `sur ...`, mention explicite du hobby) et retombe sinon sur une formulation neutre au lieu de recracher l'instruction brute dans la narration et les prompts
- `scenePrompts.ts` commence aussi a sortir d'une logique trop "liste de clauses + default generique": le composeur de prompts image/video ajoute maintenant une couche de recipes semantiques (par ex. reliure/craft, chantier, science, liminal, VHS, editorial, etc.) et reconstruit plus souvent un vrai sujet + action + environnement + details + move camera, ce qui renforce les `videoPrompt` generiques et donne aux `imagePrompt` une hierarchie plus lisible
- `scenePrompts.ts` garde un chemin deterministe de secours via `buildImagePromptFromScene(...)` et `buildVideoPromptFromScene(...)`, mais la decomposition initiale prefere maintenant les prompts finaux ecrits par l'IA quand ils passent les garde-fous
- cote prompt building, les sous-categories ne sont plus recopiees telles quelles dans les prompts finaux quand elles servent surtout de consignes, et elles ne doivent plus injecter d'objets narratifs obligatoires si le prompt user ne les contient pas
- la fabrique de prompts est maintenant plus explicitement separee entre image et video pour coller au pipeline image-to-video: `imagePrompt` porte l'essentiel du look, des matieres, de la lumiere, du decor et du detail thumbnail/TikTok; `videoPrompt` se concentre davantage sur le mouvement, le beat de reveal, le rythme de lecture et le point d'atterrissage du plan
- cote video, les builders filtrent maintenant une partie des clauses trop "look-first" pour privilegier camera move, action lisible, hook/payoff et tenue du sujet dans le cadre, ce qui reduit les `videoPrompt` surcharges et plus faibles pour un rendu short-form/TikTok
- les phrases editoriales des profils de sous-categorie (`Favor...`, `Use...`, `Treat...`) restent normalisables en fragments prompt-friendly dans le resolver, mais le chemin principal evite de les appliquer fortement pour ne pas polluer `imagePrompt` / `videoPrompt` avec une taxonomie trop rigide
- la passe finale de `scenePrompts.ts` ne reinjecte plus automatiquement des beats du prompt utilisateur dans les prompts finaux; la preservation du brief doit venir du plan directeur et du deuxieme appel IA, pas d'un collage backend
- la decomposition ne se contente plus de renvoyer `narration + sceneKeyword + duration`: elle demande aussi maintenant des champs compacts intermediaires (`visualSubject`, `discoveryPoint`, `motionBeat`, `locationAnchor`, `transitionType`) pour limiter les heuristiques aval lors de la composition des prompts media
- les `sceneKeyword` qui ressemblent a un prompt complet ou a une liste de styles (`photorealistic cinematic frame`, `dramatic natural lighting`, etc.) sont maintenant rejetes/compactes avant d'arriver dans les prompts finaux, afin d'eviter qu'une seule scene retombe dans une soupe de fallback
- la decompose expose maintenant aussi un registre adaptatif de champs attendus par famille dans `apps/api/src/ai/project/decompose/signalFields.ts`: le prompt systeme attend un bloc `sceneSignals` different selon le `visualStyle`, `proofDetail` en documentaire, `worldRule` en `what_if`, `luxuryCue` en editorial produit, etc.)
- en plus de ces signaux attendus cote LLM, le backend derive maintenant aussi ses propres signaux via `apps/api/src/services/project/deriveSceneSignals.ts` pour completer ou normaliser ce qui manque (`mechanismFocus`, `proofDetail`, `heroObject`, `cameraDistance`, `worldRule`, etc.) avant la composition finale des prompts
- `scenePrompts.ts` garde une passe de qualite backend legere sur les prompts finaux: elle signale surtout les champs structurels manquants, les prompts video trop surcharges et les hooks/payoffs sans point de decouverte; les warnings de repetition inter-scenes et de `motionBeat` paraphrase ont ete retires pour eviter de bruiter des sorties IA correctes
- cette passe de qualite s'applique a la decomposition initiale, aux branches fallback/fake data et aussi aux scenes ensuite modifiees via `create` / `updateScenes`, ce qui unifie le niveau de qualite des prompts stockes dans `projects.scenes`
- regle de non-repetition renforcee: un evenement, une date, une personne ou un fait concret ne peut apparaitre qu'une seule fois dans le script, meme sous des framings differents (hook vs. climax, cause vs. consequence) — cette contrainte est maintenant explicite dans le prompt de planification et dans les regles de scene
- filtrage de contenu gore dans les prompts image: `scenePrompts.ts` applique maintenant un second filtre (`GORE_IMAGE_PROMPT_PATTERNS`) qui bloque les formulations de blessures ouvertes, sang explicite, decapitation, evisceration ou violence directe. La violence implicite (reactions, aftermath, symbolique) reste autorisee. Ce filtre cible la conformite TikTok/Reels
- la regle image ajoute aussi une contrainte explicite dans le prompt systeme: jamais de sang, plaies ouvertes ou gore; les moments violents doivent etre suggeres via reactions, expression ou cadrage symbolique
- la logique de decompose a maintenant une vraie arborescence dediee dans `apps/api/src/ai/project/decompose/`:
  `index.ts` (types + exports), `planning.ts`, `constants.ts`, `helpers.ts`, `validation.ts`, `signalFields.ts`, `quality.ts`, `fakeData.ts`, `creativeDirection.ts`, `sceneWriter.ts`, `sceneAssembler.ts`
- tous les imports API pointent maintenant directement vers `./decompose` ou `./decompose/...`; les anciens wrappers racine ont ete supprimes
- `decomposePrompt.ts` est maintenant redevenu un orchestrateur fin: il delegue la planification creative a `apps/api/src/ai/project/decompose/creativeDirection.ts`, l'ecriture/repair des scenes a `apps/api/src/ai/project/decompose/sceneWriter.ts`, l'assemblage final des `DecomposedScene` a `apps/api/src/ai/project/decompose/sceneAssembler.ts`, et la qualite de scene a `apps/api/src/ai/project/decompose/quality.ts`
- la famille `transformation` a ete nettoyee: `before_after` n'est plus presente comme simple payoff abstrait mais comme une vraie famille visible `Renovation`, et les sous-profils manuels distinguent maintenant `build`, `renovation`, `restoration` et `makeover` avec des cas plus concrets (`build_pool_project`, `renovation_bathroom_upgrade`, `restoration_furniture`, `makeover_desk_setup`, etc.)
- le planner de base de `Transform` est maintenant aussi "scene-count aware" via ces sous-profils: il compresse ou detaille les etapes (`site prep`, `excavation`, `structure`, `finishing`, `reveal`, etc.) selon le nombre de scenes disponibles au lieu de repartir d'un canevas narratif trop generique

Implementation:
- `apps/api/src/ai/project/decomposePrompt.ts`
- `apps/api/src/ai/project/decompose/*`
- `apps/api/src/services/project/scenePrompts.ts`

### 2. Script / narration
L'etape UI correspondante s'appelle desormais `ScenesStep` (ancien nom: `VoicesStep`, puis `ScriptStep`). Elle sert a la fois en mode narration et en mode sous-titres sans voix.

L'utilisateur peut maintenant y editer le texte de chaque scene, mais plus la structure elle-meme: l'ajout / suppression de scenes et l'edition manuelle des durees `5` / `7` / `10` ont ete retires pour garder la duree globale comme vraie source de rythme.

Quand le mode audio est `narration`, chaque scene peut generer une voix off.

Le systeme stocke aussi:
- `audioUrl`
- `audioDurationSeconds`
- `narrationFitStatus`
- `narrationFitAttempts`
- `audioStale`, pour signaler qu'un audio existant ne correspond plus au draft courant
- les previews / regenerations audio conservent le meme chemin de stockage mais renvoient maintenant une URL publique versionnee (`?v=...`) pour eviter les erreurs de lecture HTTP `416 Range Not Satisfiable` quand un MP3 upserte change de taille entre deux ecoutes
- l'assemblage final conserve lui aussi un chemin de stockage stable (`final.mp4`) mais renvoie desormais une URL publique versionnee (`?v=...`) apres chaque reassemblage, pour eviter qu'un navigateur rejoue un ancien MP4 en cache avec l'ancienne voix / les anciens sous-titres
- le wizard aligne desormais mieux l'UX de `Scenes`, `Images` et `Videos`: meme logique de verrouillage quand une generation est en cours, badges de statut derives de l'asset attendu a l'etape courante (voix / image / video), preview audio desactive pendant `generating_audio`, et CTA batch qui restent bloques tant que les scenes ciblees ne sont pas vraiment sorties de generation
- un validateur shared (`packages/shared/src/utils/validation.ts`) estime maintenant un plafond de caracteres par scene selon la langue (`fr` / `en`) et la duree (`5`, `7`, `10`): le textarea `ScenesStep` affiche le budget estime, le compteur restant et un etat "texte trop long", mais cette regle ne bloque plus ni la saisie locale ni l'API (`preview-audio`, `create video`, `PATCH /scenes`) afin de laisser a l'utilisateur la liberte de garder un texte long et de corriger ensuite via regeneration audio / reedition
- le prompt de decomposition donne maintenant au modele une plage cible de longueur resserree (`85%` a `95%` du plafond) en plus du plafond dur de caracteres; cette cible ne depend pas du rendu audio/sous-titres, car le texte de scene reste utile comme metadata de planning meme quand il n'est pas affiche
- quand une narration est regeneree sur un projet dont les clips video sont deja prets, la phase audio recale maintenant le projet vers `videos_ready` avec `dirty_from_step = 4` afin de guider vers un vrai re-assemblage; le worker d'assemblage ignore aussi desormais les scenes `audioStale` / `videoStale` pour eviter de remixer une ancienne voix dans une nouvelle version finale
- quand le provider `piper` est utilise, l'API demande maintenant le `wav` brut au serveur local puis applique un post-traitement leger cote Node.js avant stockage (`high-pass`, EQ correctif, resampling `48 kHz`, limiteur doux, reencodage MP3) pour reduire l'effet "telephone" sans sur-comprimer la voix
- dans un flow de reapplication (`dirty_from_step` actif), revenir sur une etape precedente ne la remet plus en simple `review`: l'etape reste actionable avec un vrai bouton `Continuer` pour reenfiler la suite du wizard jusqu'a la derniere etape a reappliquer
- l'etape `Videos` se comporte maintenant comme `Images`: le batch `Generer les X videos manquantes` reste local a l'etape pour lancer les clips de scene, tandis que le footer sert uniquement a la navigation finale (`Generer la video`, `Regenerer la video` ou `Continuer`) et reste bloque tant que tous les clips attendus ne sont pas prets
- le header du wizard n'affiche plus de texte dedie `Mode consultation`; seul le message de brouillon reste utilise quand il apporte une vraie information sur la prochaine etape a reappliquer

### 3. Drafts et invalidation
Le wizard supporte maintenant une notion de draft persistant:

- `projects.has_draft_changes` indique qu'une ou plusieurs etapes amont ont ete modifiees sans etre encore totalement reappliquees jusqu'au rendu final
- `projects.dirty_from_step` indique la premiere etape a reappliquer (`1` script, `2` images, `3` videos, `4` assemblage)
- les scenes stockent aussi des flags `audioStale`, `imageStale`, `videoStale`
- les assets existants (`audioUrl`, `imageUrl`, `videoUrl`, `finalVideoUrl`) ne sont plus supprimes agressivement lors d'une edition; ils restent consultables jusqu'a regeneration / reassemblage
- un clip video `obsolete` n'empeche plus a lui seul l'assemblage final: si l'utilisateur choisit de garder un clip deja genere, l'assemblage reutilise ce rendu existant tant que l'audio requis est a jour

### 4. Historique des rendus finaux
Chaque assemblage reussi ajoute une entree dans `videos`:

- `project_id`
- `video_url`
- `version_number`
- `created_at`

Le champ `projects.final_video_url` reste le pointeur vers la version finale active la plus recente, tandis que l'UI expose l'historique complet dans l'etape finale.

### 5. Reglages projet
Le projet video a maintenant aussi un petit espace de gestion dedie:

- `projects.title` sert de nom court editable pour le projet
- une route `/projects/[id]/settings` permet de renommer le projet, de l'archiver / restaurer, de gerer ses publications et de le supprimer
- les publications d'un projet sont stockees dans `project_publications` avec une entree par lien publie (`tiktok`, `youtube_short`, `youtube`)
- les metriques de publication sont aujourd'hui saisies / mises a jour manuellement dans l'UI de reglages
- la suppression du projet reutilise `DangerZoneAction` pour rester coherente avec le reste de l'app

L'utilisateur peut:
- generer une voix scene par scene
- lancer toutes les voix manquantes
- relire et corriger la narration avant de continuer

Implementation:
- `apps/api/src/services/project/audio.service.ts`
- `apps/api/src/services/project/narrationCalibration.service.ts`
- `apps/api/src/services/jobs/projectWorker.ts`

Note audio provider:
- le provider audio reste selectionnable via `AUDIO_PROVIDER` (`openai`, `fal`, `kokoro`, ou `piper`)
- **piper**: provider local recommande pour le dev; serveur FastAPI Python sur `http://localhost:8881/v1`, modele open-source piper-tts; voix `fr_FR-tom-medium` (FR masculin) et `en_US-ryan-medium` (EN masculin); demarre automatiquement avec `pnpm dev` via le package `@framly/piper`; l'API recupere desormais le `wav` brut puis applique un nettoyage audio leger avant stockage MP3 pour adoucir le rendu
- **kokoro**: provider local alternatif via API OpenAI-compatible sur `http://localhost:8880/v1`, modele `kokoro`, voix `ff_siwis` (FR feminin) ou `am_onyx` (EN); necessite que le conteneur Docker tourne en local
- un mode `LOW_QUALITY=true` est disponible: reduit `gpt-4.1` → `gpt-4.1-mini` pour la decomposition (sauf override env dedie) et `tts-1-hd` → `tts-1` pour la narration
- le profil FAL FR a ete retune pour rester plutot masculin / grave tout en reduisant les deformations trop aggressives de pitch / timbre

### 3. Images
Chaque scene produit une image verticale a partir de son prompt image enrichi.

Le pipeline:
- applique les styles template + visual style
- n'applique plus de preset personnage central legacy; la coherence personnage passe uniquement par `cast_bible` + `characterIds` quand le projet en fournit
- gere aussi des contraintes historiques pour certains prompts

#### Qualite des prompts image — regles d'injection (scenePrompts.ts)

`buildContinuityContext` n'injecte plus que les champs stables independants de la scene:
- `timeOfDay`, `era`, `locationContext`
- `weather`, `visualMotifs` et `visualContinuityRules` sont retires de ce contexte global: ils representent l'arc entier du recit, pas l'etat courant de la scene. Ils arrivent deja de facon ciblee via `requiredContinuity` et `environmentalCarryover` dans `buildSceneDirectiveContext`.
- Consequence: une scene de diner paisible (scene 1) ne recoit plus les motifs "feu, fumee, panique" ni la regle "fumee et flammes du Vesuve" dans son prompt image.

`buildSceneCastContext` ne produit plus que des descripteurs visuels:
- `physicalTraits` + `wardrobe` uniquement
- `ageApprox` n'est converti en `yo` que quand une valeur numerique explicite `NN ans` est detectee; des formulations floues comme `environ 40 ans` ne sont plus degradees en `environ 40 yo`
- les ranges explicites (`40-50 ans`, `40 à 50 ans`) sont maintenant normalises en `40-50 yo`
- les prompts image recoivent aussi maintenant une passe de direction de cadrage pour `discover` / `payoff` (et les patterns de regard environnemental), afin d'aligner l'image fixe avec le clip sur les scenes ou les personnages doivent faire face au decor plutot qu'a la camera
- `mustKeep` retire: c'est une contrainte de planning narratif, pas une description visuelle — inutil pour un modele image et source de bruit.
- `resolveImagePrompt` recompose maintenant automatiquement le contexte de scene (`order`, `storyboardSceneId`, `characterIds`, `transitionType`) a partir du `scene` fourni, meme si le call site oublie `options.scene`; cela evite de perdre les directives de continuite / cast sur certains chemins de regeneration ou fallback
- `buildSceneDirectiveContext` applique une traduction legere FR -> EN sur les champs courts (`composition`, `emotionalState`, `relationshipDynamic`, etc.) avant injection, via un helper/module-level partagé, pour limiter les prompts hybrides FR/EN quand la continuity bible provient d'un projet francophone sans recharger la table de remplacements a chaque appel

`inferHistoricalAnchor` est desormais conscient du type de lieu:
- Pour les scenes en interieur (`location.kind = "interieur"`), l'ancre historique Pompei ne mentionne plus les rues, les cendres ni le Vesuve — uniquement les details interieurs (murs en pierre, lampes a huile, table en bois, tuniques).
- Pour les scenes exterieures ou sans lieu, le comportement reste inchange.
- Un helper `isSceneIndoors` detecte le type de lieu depuis les `sceneDirectives` de la continuity bible et est passe aux quatre call sites de `inferHistoricalAnchor` qui ont acces au contexte de scene.
- les prompts media s'appuient desormais prioritairement sur la `continuity` structuree du projet (setting, lieux, directives de scene, contracts) plutot que sur une inference opportuniste depuis le texte brut
- la sanitation finale des prompts reste volontairement minimale: on prefere enrichir a partir des donnees structurees deja connues du projet plutot que tenter de redeviner le sujet / lieu / epoque via des heuristiques textuelles
- `inferHistoricalAnchor` ne depend plus d'une petite liste de cas hard-codee: l'ancre historique est maintenant derivee genericement du descripteur de lieu / epoque present dans le brief et la continuite
- `finalizeScenePromptPackages` considere maintenant aussi comme `promptRepairApplied` les prompts IA existants qui ont ete nettoyes / corriges, et degrade le score qualite quand il detecte une narration trop maigre ou un conflit de contexte
- cote decomposition, une narration trop courte ou trop "titre de slide" ne suffit plus a elle seule pour faire echouer une scene: le controle qualite regarde maintenant d'abord si la scene a deja un scaffold structure fort (core fields + beats camera + prompts media). Le retry qualite ne se declenche que si la scene reste globalement trop faible, pas juste parce que la narration est breve
- `projectBibleFallbacks.ts` ne sert plus de fallback creatif pour inventer `cast` / `continuity`: en cas d'echec de la bible IA, le backend conserve seulement les `storyboardScenes` et retombe sur `cast = []`, `continuity = null`
- la vraie richesse de `cast`, `setting`, `materialCulture`, `forbiddenAnachronisms`, `sceneDirectives` et `sceneContracts` doit maintenant venir des appels IA structures (`buildGlobalBiblePrompt` + `buildSceneDirectivePrompt`), pas d'une generation de secours codee a la main
- `POST /projects/decompose` expose maintenant aussi un vrai code d'erreur API `DECOMPOSE_FAILED` traduit (`fr` / `en`) quand la decomposition reste insuffisante apres retry, ce qui evite d'afficher au front un message technique brut du backend

Implementation:
- `apps/api/src/ai/project/generateImage.ts`
- `apps/api/src/services/project/projectBibleNormalization.ts`
- `apps/api/src/services/project/scenePrompts.ts`

### 4. Videos
Chaque image sert de base a un clip video par scene.

L'utilisateur peut:
- regenerer un clip scene par scene
- modifier le `videoPrompt`
- lancer toutes les videos manquantes

Tous les `videoPrompt` resolus passent maintenant par `enrichVideoPromptCameraDirection` directement dans `resolveVideoPrompt` (et aussi dans les builders de fallback), pas seulement via `finalizeScenePromptPackages`. La meme logique existe desormais aussi cote `imagePrompt` pour garder image et clip coherents, y compris pendant les regenerations scene par scene du worker et les regenerations manuelles depuis le wizard. Cette passe injecte une direction de cadrage quand le prompt decrit un personnage regardant un sujet en arriere-plan sans indication de prise de vue explicite:
- `transitionType: "discover"` → `over-the-shoulder wide shot, subjects facing the discovered scene`
- `transitionType: "payoff"` → `backs to camera, subjects contemplating the final scene ahead`
- pattern "staring/watching at [eruption/fire/volcano/...]" → `over-the-shoulder wide shot, subjects facing away from camera`
- Si une direction est deja presente dans le prompt (over-the-shoulder, from behind, etc.), la passe ne modifie rien.
- `resolveVideoPrompt` suit maintenant aussi le meme schema de fusion de contexte de scene que `resolveImagePrompt`, ce qui reduit le risque de perdre `transitionType` / `characterIds` sur de futurs call sites partiels

Implementation:
- `apps/api/src/ai/project/generateVideo.ts`
- `apps/api/src/services/project/project.service.ts`
- `apps/api/src/services/jobs/projectWorker.ts`
- `apps/api/src/services/project/project.mapper.ts` extrait maintenant le mapping / normalisation projet (`title`, `storyboard`, publications externes) hors du gros `ProjectService`
- `apps/api/src/services/project/projectGenerationRecovery.ts` extrait la recuperation des generations orphelines hors du gros `ProjectService`
- `apps/api/src/services/project/scenePromptCamera.ts` extrait la logique de direction de camera ajoutee aux prompts image/video hors du gros `scenePrompts.ts`

### 5. Assemblage final
Les clips sont telecharges, normalises si besoin, mutes, re-sync avec la narration, puis concatenes.

Le service:
- supprime l'audio source des clips
- remixe uniquement la narration sur chaque scene quand elle existe
- peut ajouter une piste d'ambiance de fond en boucle sur le rendu final
- mixe cette ambience sous la narration quand il y a une voix off, ou l'attache seule sinon
- applique un finishing plus TikTok-ready: re-encodage uniforme, cuts/fades legers selon le preset, mix voix/ambience plus propre
- peut incruster les sous-titres directement dans la video finale quand `subtitleEnabled` est actif, avec wrapping en 2 lignes, marges de securite, preset visuel plus proche des captions CapCut et segmentation courte repartie sur la duree de narration de chaque scene
- le timing des sous-titres se cale maintenant en priorite sur la duree audio effectivement exploitable dans le montage: la duree voix mesuree est bornee par `scene.duration`, puis une tres courte marge de sortie est ajoutee; en absence d'audio, le fallback reste base sur la duree visible de la scene
- tailles de police des sous-titres calibrees pour matcher les captions TikTok: 52px de base (14 chars/ligne), outline 3.0 — chaque style visuel a ses overrides (ex: 44px pour `analog_horror`/`archive_vhs`, 46px pour `editorial`)
- calcul de la fenetre sous-titres: fallback visuel `max(0.9, sceneDuration - 0.06)`, mais si la scene a une voix on utilise plutot `min(audioDurationSeconds, sceneDuration) + 0.06s` (borne par la fenetre visible) pour coller au debit reel sans depasser le clip
- le provider Piper n'est plus considere implicitement "fit": son `narrationFitStatus` est maintenant calcule comme les autres providers a partir de la duree audio mesuree
- cote TTS local, Piper n'applique plus de variation de `speed` selon le ton (`humor` / `serious` / `dramatic`): on garde maintenant une vitesse neutre (`1.0`) pour eviter un rendu trop "trafique" ou artificiel
- ajout d'un `tpad=stop_mode=clone` dans le pipeline de rendu video: evite les glitches de fin de clip quand la scene est plus courte que sa fenetre allouee
- concatene le tout en MP4
- stocke le rendu final dans Supabase Storage

Implementation:
- `apps/api/src/services/project/assemble.service.ts`

### 5.b. Suggestions d'ambiance musicale
Le repo embarque un petit systeme de recommandation heuristique pour la musique d'ambiance.

Le moteur:
- normalise le texte du prompt et le contexte de creation
- prend en compte `visualStyle`, `template` et `tone`
- derive une liste de tags preferes
- score les pistes disponibles
- remonte les 3 meilleures suggestions

Ce systeme sert a deux endroits:
- preselection potentielle lors du choix d'une vibe
- mise en avant des cartes `Suggere` dans le setup

Implementation:
- `packages/shared/src/constants/video.ts`
- `apps/web/components/videos/ProjectSetupForm.tsx`

### 6. Polling et reprise
Le front poll toutes les 2 secondes tant qu'une generation active est detectee.

Le wizard sait:
- reprendre la derniere etape atteinte
- borner l'acces aux etapes deblocables
- persister `lastVisitedStep`
- ramener de facon fiable l'utilisateur vers l'edition du brief depuis `Scenes and voice`, y compris apres plusieurs clics rapides sur `Back`
- afficher les etapes precedentes en mode revue sans proposer un faux CTA de validation; en revue, l'UI privilegie `Revenir a l'etape en cours`
- aligner le titre et les erreurs visibles sur l'etape affichee: un echec d'assemblage ne doit pas faire passer `Videos` pour une generation encore en cours ni polluer les etapes precedentes avec son erreur
- ne plus auto-renvoyer vers `Video ready` quand l'utilisateur consulte `Assembly` apres une video deja finalisee; l'auto-ouverture de l'etape finale ne doit se produire qu'a la vraie fin d'un assemblage en cours
- expliciter visuellement le mode consultation dans le header quand l'utilisateur navigue vers une etape precedente, afin de distinguer l'etape affichee de l'etape active reelle du projet
- depuis `Video ready`, `Back` ouvre directement la revue de `Videos` plutot qu'un ecran `Assembly` peu utile quand la video finale existe deja
- l'etape finale n'affiche plus un bloc dedie `Voir les scenes`; la consultation detaillee repasse par la navigation du wizard
- basculer automatiquement vers la video finale quand l'assemblage est termine
- le `viewMode` (actif vs. revue) se base maintenant sur `lastVisitedStep` et non sur `projectStep`, ce qui evite un mauvais affichage quand l'utilisateur retourne sur une etape precedente apres la finalisation
- `lastVisitedStep` est maintenant applique au state React lors de l'hydratation initiale du video, pas seulement stocke en ref, et suit de nouveau l'etape actuellement consultee au lieu de rester fige sur l'etape la plus lointaine deja atteinte
- le polling du wizard n'ecrase plus brutalement les brouillons locaux: l'etat `Scenes` fusionne maintenant les champs edites localement avec les statuts/assets backend qui evoluent en arriere-plan, ce qui preserve les textes en cours d'edition tout en laissant remonter les vrais `audioUrl`, statuts et erreurs
- les prompts image et video ne sont plus reinitialises sur chaque `updatedAt` du projet; ils se resynchronisent par scene et conservent les edits locaux tant qu'un brouillon de l'etape correspondante existe
- les prompts image et video sont maintenant toujours editables, meme quand l'etape est en mode revue (`isReadOnly` force a `false` dans `ImagesStep` et `VideosStep`)
- pendant une regeneration de scene deja lancee, les autres CTA et champs de generation de l'etape (`Images` / `Videos`) sont immediatement verrouilles cote front, puis un `refresh()` explicite recale l'UI sans attendre le poll suivant; cela evite les doubles clics qui finissaient en `SCENES_LOCKED_DURING_GENERATION`
- fix: en mode `audioMode = none`, le bouton "Continuer" de l'etape `Scenes` envoie maintenant une sauvegarde `PATCH /projects/:id/scenes` avec les scenes pendantes avant de passer a l'etape suivante — sans quoi les modifications de narration n'etaient pas persistees
- l'etape `Scenes` est maintenant explicitement nommee `ScenesStep` dans le code (`VoicesStep` → `ScriptStep` → `ScenesStep`) pour rester alignee avec le wording produit
- `ScenesStep` reste editable meme en mode revue (`isEditable` ne depend plus de `!isReviewMode`); avant, revenir sur l'etape depuis une etape avancee la rendait en lecture seule
- `onResumeCurrentStep` dans `ScenesStep` sauvegarde maintenant les scenes (`PATCH /projects/:id/scenes`) avant de naviguer vers l'etape courante, evitant la perte des modifications en mode revue
- `ScenesStep` reste un ecran d'edition du texte et de la voix, mais n'expose plus d'outils de restructuration (ajout/suppression de scene, durees `5` / `7` / `10`) afin de garder un wizard plus guide et plus stable
- `errorMessage` est maintenant remis a `null` explicitement quand une scene passe en etat `generating_image`, `generating_video` ou `done`, evitant que des erreurs obsoletes restent affichees
- fix: race condition de polling corrigee sur les generations d'images, videos et audio — `triggerPollAfterSubmit()` remplace `triggerPoll()` pour les jobs async ; il positionne un flag `hasPendingJobRef` qui empeche `isTerminal` de stopper le poll tant que le backend n'a pas confirme la prise en charge (etat actif ou erreur), avec un safety timeout de 30s en dernier recours ; `triggerPoll()` reste utilise pour les actions synchrones (cancel, assemble) ou le statut est mis a jour avant le retour de l'API
- fix: `forcePollingRef` dans le wizard controller etait une variable morte (jamais lue par le hook de polling) — supprimee ; `handleRegenerationStart` utilise desormais `triggerPollAfterSubmit()` comme les autres generations

Implementation:
- `apps/web/hooks/useProjectPolling.ts`
- `apps/web/app/(authenticated)/projects/[id]/page.tsx`
- `supabase/migrations/20260409000000_init_schema.sql`

### 7. Annulation et reprise partielle
Le produit gere maintenant l'annulation des generations en cours.

Le systeme sait:
- marquer une demande d'annulation
- reconstruire un etat coherent selon la phase atteinte
- conserver les scenes deja generees quand c'est possible

Implementation:
- `apps/api/src/services/project/generationCancellation.ts`
- `apps/api/src/services/project/project.service.ts`
- `apps/api/src/routes/project/project.routes.ts`

---

## Etats et donnees importantes

### Statuts video
- `pending`
- `generating_audio`
- `audio_ready`
- `generating_images`
- `images_ready`
- `generating_videos`
- `videos_ready`
- `assembling`
- `done`
- `error`

### Statuts scene
- `pending`
- `generating_audio`
- `generating_image`
- `generating_video`
- `done`
- `error`

### Champs video ajoutes ou consolides recemment
- `targetDurationSeconds`
- `lastVisitedStep`
- `tone`
- `visualStyle`
- `audioMode`
- `subtitleEnabled`
- `ambienceTrackId`

Schema correspondant:
- `supabase/migrations/20260409000000_init_schema.sql`

---

## Ce qui a change par rapport a l'ancien `INFO.md`

### Ce qui n'est plus vrai
- le produit n'est plus centre sur un simple `sceneCount` de `3` a `7`
- l'UI expose maintenant surtout une duree cible totale
- le wizard visible n'affiche plus une etape `Voix` separee dans le stepper
- la landing et les metadata principales ne sont plus sur l'ancien produit travaux/devis
- le marketing public principal est deja realigne sur la creation video

### Ce qui est nouveau et important
- ton de video
- style visuel supplementaire
- mode sans narration
- piste d'ambiance optionnelle mixee au rendu final
- recommandations musicales + bibliotheque filtrable dans le setup
- memorisation de la derniere etape visitee
- annulation de generation
- regeneration scene par scene plus poussee
- statut `videos_ready`
- stockage du toggle sous-titres
- provider audio `kokoro` (local TTS OpenAI-compatible)
- provider audio `piper` (local TTS piper-tts, voix FR masculine `fr_FR-tom-medium` + EN masculine `en_US-ryan-medium`, demarre avec `pnpm dev`, avec post-traitement audio leger cote API pour attenuer l'effet telephone)
- langue `en` activee dans l'UI (plus de "Bientot")
- mode `LOW_QUALITY` pour reduire les couts de dev/test
- filtrage gore dans les prompts image (conformite TikTok)
- regle de non-repetition inter-scenes renforcee dans le planner
- `buildContinuityContext` ne reinjecte plus weather/visualMotifs/visualContinuityRules globalement (ils arrivent deja via sceneDirectives par scene)
- `buildSceneCastContext` retire `mustKeep` et `role` des descriptions de personnages injectees dans les prompts image; ajoute `ageApprox` (format compact "40-50 yo"); fusionne traits + wardrobe en liste plate sans labels structurels ("traits:", "wardrobe:") pour un meilleur parsing tokenizer
- `inferHistoricalAnchor` conscient du lieu: scenes en interieur ne recoivent plus ashfall/rues/Vesuve dans l'ancre historique Pompei
- `enrichVideoPromptCameraDirection`: nouvelle fonction appliquee dans `finalizeScenePromptPackages` sur tous les `videoPrompt` (IA-written et fallback); injecte une direction de prise de vue quand le personnage regarde un sujet en arriere-plan: `transitionType "discover"` → over-the-shoulder, `transitionType "payoff"` → backs to camera, pattern de regard environnemental ("staring at the eruption" etc.) → over-the-shoulder wide shot
- sous-titres calibres TikTok: 52px, 14 chars/ligne, gap de fin 0.5s pour eviter le freeze
- garde-fou shared narration/duree dans `ScenesStep` conserve comme guidance UI, sans blocage API correspondant
- fix persistance scenes en mode sans narration avant de passer a l'etape Images
- prompts image/video toujours editables (y compris en revue)
- `errorMessage` remis a null lors des transitions de statut scene
- `packages/kokoro` ajoute au monorepo (package vide, remplace par piper comme provider local principal)
- `packages/piper` ajoute au monorepo: serveur FastAPI piper-tts avec voix FR + EN masculines
- `VoicesStep` puis `ScriptStep` finalement renommes `ScenesStep` (fichier + composant) pour coller au langage produit
- `ScenesStep` editable en mode revue + sauvegarde scenes sur "Revenir a l'etape en cours"
- `FinalVideoStep` redesigne: layout side-by-side video / panneau actions sur desktop

---

## Marketing, auth, dashboard, support

### Ce qui est coherent aujourd'hui
- metadata racine alignees sur la video
- homepage marketing alignee sur "prompt -> video courte"
- dashboard utilisateur oriente videos, statut, reprise, erreurs
- page support avec contact et FAQ

### Fichiers utiles
- `apps/web/app/layout.tsx`
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/components/marketing/*`
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/support/page.tsx`

---

## Dette et incoherences restantes

Le repo est beaucoup plus propre qu'avant, mais il reste du legacy.

### 1. Quelques noms pricing restent herites
Le modele produit visible est maintenant centre sur les credits, mais une partie du code shared conserve encore des noms historiques comme `maxAnalyses` pour des usages legacy ou peu actifs.

Exemples:
- `packages/shared/src/constants/pricing.ts`
- `packages/shared/src/utils/validation.ts`

### 2. Profil utilisateur volontairement minimal
Le profil ne demande plus de localisation legacy. L'ecran `settings` reste centre sur l'identite de base et l'email, ce qui colle mieux au studio video actuel.

Exemple:
- `apps/web/app/(authenticated)/settings/page.tsx`

### 3. Shared encore perfectible
`packages/shared` reste un package fourre-tout avec types, pricing et constantes diverses melanges.

### 4. Sous-titres pas encore visibles de bout en bout
`subtitleEnabled` existe en UI, types et base, et l'assemblage peut maintenant incruster les sous-titres dans le rendu final avec une zone de securite horizontale, un hard-wrap des mots trop longs, un preset visuel plus "short-form captions" et un decoupage en petits segments cales sur la duree de narration. Le vrai sujet restant est plutot la qualite UX de bout en bout et la validation produit, pas l'absence de pipeline.

### 5. Quelques zones produit sont en transition
- `en` est maintenant actif dans l'UI (langue selectionnable dans le setup)
- certains composants/settings semblent avoir evolue plus vite que le contexte utilisateur ou certains textes
- les pages legales publiques (`/terms`, `/privacy`, `/mentions`) ont maintenant une copie EN dediee, mais les metadata restent encore resolvees depuis la copie FR statique au build
- la logique d'abonnement existe encore, mais n'est pas encore le parcours billing principal du studio

### 6. Securite / coherence credits
Le flux credits est globalement sain, avec backend autoritaire, mais il faut le lire correctement:

- le front n'est pas source de verite sur le solde
- la creation video revalide les credits cote backend avant insertion
- la consommation reelle passe par la fonction SQL `consume_credit`
- le webhook Stripe credite le compte de facon idempotente via `stripe_payment_intent_id`

Point important corrige:

- avant, une video pouvait etre inseree puis echouer au moment de `consume_credit`, laissant un projet cree sans debit confirme
- le service supprime maintenant la video si le debit ne s'est pas materialise et verifie la presence d'une transaction de credit avant rollback

Limite restante:

- le flux n'est pas encore encapsule dans une seule transaction SQL "create video + consume credits"
- il est maintenant bien plus robuste, mais pas encore atomique au sens base de donnees

---

## Lecture correcte du projet

Si quelqu'un reprend le repo aujourd'hui, il faut le lire comme ceci:

"Framly est deja un studio de creation de videos courtes par IA, avec un vrai pipeline multi-etapes. Le travail prioritaire n'est plus de prouver le concept video, mais de stabiliser, finir les alignements produit restants, et durcir les details UX, billing et data model autour de ce studio."

---

## Fichiers d'entree recommandes

Pour comprendre rapidement l'app:
- `apps/web/app/(authenticated)/projects/new/page.tsx`
- `apps/web/components/videos/ProjectSetupForm.tsx`
- `apps/web/app/(authenticated)/projects/[id]/page.tsx`
- `apps/web/hooks/useProjectPolling.ts`
- `apps/api/src/routes/project/project.routes.ts`
- `apps/api/src/services/project/project.service.ts`
- `apps/api/src/services/jobs/projectWorker.ts`
- `apps/api/src/services/project/assemble.service.ts`
- `apps/api/src/ai/project/decomposePrompt.ts`
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`

Pour reperer le legacy restant:
- `packages/shared/src/constants/pricing.ts`
- `apps/web/app/(authenticated)/settings/page.tsx`
