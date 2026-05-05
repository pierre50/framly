# Framly - Etat actuel de l'app

## TL;DR
Framly est aujourd'hui un studio SaaS de generation de videos courtes par IA.

Le produit vivant dans le code au `2026-04-20` est deja bien structure:
- onboarding public et marketing alignes sur la video
- hero marketing recentre sur un trailer video principal, sans seconde vitrine redondante juste en dessous
- homepage marketing refondue dans une direction plus creator-first, editoriale et verticale
- composants marketing progressivement refactorises vers davantage de blocs reutilisables et de donnees de demo centralisees
- hierarchie typo marketing en cours de mutualisation autour de `MarketingTypography` pour stabiliser les labels, titres de cartes et meta-textes
- surfaces marketing en cours d'uniformisation autour de quelques classes globales (`marketing-card`, `marketing-card-soft`, `marketing-chip`) afin de reduire les hardcodes couleur et l'effet "trop de cartes"
- rythme vertical de la landing legerement resserre et wording marketing progressivement nettoye pour sonner moins "outil IA generique"
- pages publiques secondaires (`pricing`, `contact`, `faq`, `mentions`, `privacy`, `terms`) progressivement realignees avec un shell marketing commun et une base SEO/OG plus propre
- direction visuelle marketing retravaillee pour casser le rendu "page IA generique" avec plus de contraste entre sections, une palette plus chaude et une hierarchie plus marquee
- hero marketing remanie autour d'un bloc trailer video avec overlays courts plutot qu'un cluster de cartes textuelles
- auth + dashboard utilisateur
- creation d'un projet video en 2 temps: brief leger puis reglages de production
- la creation initiale masque maintenant `categorie/type`: `/projects/new` demande surtout le prompt et la duree cible, puis l'API analyse le brief pour deduire `visualStyle`, format, camera, intention, energie, hints de production, `productionContract` et `productionProfile` dans `brief_analysis`; ce profil devient la source prioritaire des regles transmises aux LLM aval
- flow guide `Brief -> Storyboard -> Script -> Images -> Videos -> Finale`
- generation optionnelle de narration
- generation d'images puis de clips video
- assemblage final en MP4 avec sous-titres et ambience optionnels, avec exports finaux multi-langues FR/EN quand demandes
- bibliotheque audio utilisateur dans `Settings > Audio`, stockee dans Supabase, avec selection possible d'une musique perso directement depuis le setup projet
- dans l'etape `Storyboard`, un bloc `Personnages recurrents` apparait maintenant quand le casting detecte des personnages stables; l'utilisateur peut y uploader jusqu'a `3` photos de reference privees par personnage pour preparer une future coherence d'identite inter-scenes
- suggestions de hashtags sociaux et une description YouTube generees avec le storyboard puis affichees a l'etape Finale avec une action copier
- dans les scene cards Images/Videos, chaque champ de prompt dispose maintenant d'un bouton icone pour copier rapidement son contenu
- les scenes peuvent maintenant etre reordonnees avec les fleches directement depuis les etapes Narration, Images et Videos, pas seulement dans le storyboard; un changement d'ordre preserve les assets existants mais marque correctement le rendu final comme a regenerer
- dans les scene cards Images, le menu d'actions peut maintenant reutiliser la derniere frame de la video de la scene precedente comme nouvelle image source, afin d'enchainer une video a partir de la precedente
- l'etape Images ne bloque plus entierement la progression si certaines images manquent: on peut ouvrir l'etape Videos des qu'au moins une image exploitable existe, tandis que la generation video reste desactivee scene par scene tant qu'aucune image source valide n'est disponible
- les scene cards affichent maintenant la duree de chaque scene directement dans leur en-tete, y compris sur les cartes Video
- les actions de telechargement des medias de scene (image, video, audio) forcent maintenant un vrai download navigateur via blob au lieu d'ouvrir l'asset distant dans un autre onglet quand le storage ignore l'attribut `download`
- le telechargement des videos finales ne fetch plus directement l'URL publique depuis le navigateur: il passe maintenant par l'API authentifiee, qui recupere le fichier cote serveur puis renvoie un vrai attachment pour eviter les erreurs reseau/CORS du storage distant
- les prompts image et video composent maintenant plus deterministement l'identite des personnages visibles cote backend: cues de casting (`renderIdentity`, `physicalTraits`, `wardrobe`, `mustKeep`) reinjectes avec priorite aux ancres visuelles stables / tenue, renfort cible des identites manquantes, preservation des `characterIds` de scene quand ils existent deja, ordre de lisibilite scene (`foreground` / `background`) derive des contrats de scene
- le pipeline IA commence a se simplifier autour de `brief_analysis.productionProfile`: la premiere analyse LLM produit une grammaire structuree de format, camera, cadence, narration, image, video et interdits; `productionContract` reste en compatibilite courte, mais les anciennes grammaires virales locales et les grosses maps `visualStyle` ne pilotent plus les prompts media
- la resolution des personnages dans les prompts media conserve des cues d'identite denses pour la coherence inter-scenes, mais les compose autour d'un handle personnage stable afin que l'identite reste au service du beat visuel au lieu de remplacer l'action; la bible casting expose maintenant `videoIdentityRisk` (`normal`, `fragile_form`, `pov`) et, cote video, le backend ne prefixe plus automatiquement toute identite manquante: il reserve le renfort aux tokens explicites, formes fragiles/non standard, POV, personnages ordinaires uniques ou mentions deja presentes mais trop peu ancrees
- pour les briefs `tutorial` / recette, le pipeline pousse maintenant plus fort un hook scene 1 centre sur le resultat final nomme des les premiers mots de narration, privilegie des beats de preparation/technique actifs plutot qu'un simple `ingredients/setup`, et demande cote video de laisser la transformation culinaire prendre le dessus sur la redescription repetitive du performer
- le telechargement de la video finale reprend le titre du projet comme nom de fichier quand il est disponible
- edition retroactive des etapes avec invalidation differee des assets impactes
- historique des rendus finaux par projet
- archivage / restauration de projets
- suivi de publications externes (`TikTok`, `YouTube Shorts`, `YouTube`)
- polling, reprise du wizard, regeneration scene par scene et annulation des jobs
- les generations d'images et de videos ne sont plus verrouillees globalement par projet: plusieurs scenes d'un meme projet peuvent maintenant etre lancees/regenerees en parallele tant qu'il ne s'agit pas de relancer exactement la meme scene deja en cours; le front n'immobilise plus toute l'etape `Images`/`Videos` lorsqu'une autre scene tourne deja
- billing centre sur des credits avec recharge Stripe one-shot

---

## Produit actuel

### Proposition de valeur
Transformer une idee en video courte prete a partager.

Flow principal:
1. l'utilisateur ouvre `/projects/new`
2. il redige son brief et choisit une duree cible
3. Framly cree un projet brouillon et redirige vers `/projects/[id]`
4. l'utilisateur regle narration / voix / langues / ambience / template / duree cible
5. Framly propose un storyboard initial
6. l'utilisateur ajuste les beats
7. Framly decompose en scenes, puis produit narration, images, clips et rendu final

### Ce que l'utilisateur configure aujourd'hui
- template: `educatif`, `cinema`, `anime`
- duree cible: `15`, `30`, `45`, `60` secondes
- categorie/type ne sont plus demandes dans le formulaire initial `/projects/new`; ils sont deduits cote API depuis le prompt
- type persiste via `visualStyle`, toujours utilise par le pipeline, avec notamment:
  `none`, `historical`, `science`, `documentary`, `construction`, `before_after`, `restoration`, `makeover`, `what_if`, `mashup`, `absurd`, `body`, `mental`, `pov`, `dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `street_interview`, `editorial`
- `brief_analysis` stocke aussi des indications derivees: `category`, `format`, `cameraMode`, `narrativeDevice`, `subjectType`, `energy`, notes de securite, `productionHints`, `productionContract` et `productionProfile`
- le format detecte `vlog` / `cameraMode=phone_vlog` est traite comme une grammaire de realisation transversale: image, video et prompt final privilegient du footage vertical smartphone, selfie/mirror/handheld, micro-shake naturel, reactions face camera et camera flip, en evitant dolly/orbit/drone/cutaway cinema et overlays sociaux generes; cote image, le backend prefixe maintenant deterministicquement chaque `imagePrompt` vlog par `Vertical 9:16 vlog POV,` tandis que les consignes LLM renforcent l'interdiction des angles detachés / faux plans cine incompatibles avec un rendu phone-vlog; cote video, les consignes LLM insistent maintenant davantage pour que le createur ne "perde" pas la camera pendant le clip sauf reframe motive (miroir, tiers, flip explicite vers un objet) et pour eviter les derives vers du B-roll detache; l'injection backend des identites reste dense pour les formes fragiles / non standard / hors-ancrage image, mais elle se simplifie au minimum pour les humains ordinaires deja visibles dans l'image source afin que le `videoPrompt` privilegie l'action plutot qu'une redescription physique; ces regles media specifiques sont maintenant sorties du writer et centralisees sous `decompose/rules/media/`, avec une arborescence lisible par propriete (`format/`, `camera/`, `template/`, `character/`), tandis que les anciennes regles fixes par `visualStyle` ont ete retirees du chemin actif au profit de `brief_analysis.productionProfile.imageGrammar/videoGrammar/cameraGrammar`; la configuration de production passe par defaut en `audioMode = none` et `keepSourceAudioWhenAvailable = true` pour eviter une voix off separee et conserver le son natif du clip quand il existe, tandis que la decomposition traite toujours `narration` comme la phrase prononcee par le createur visible dans la langue du projet, applique une passe dediee de reecriture des narrations en parole naturelle de vlog, l'injecte explicitement comme dialogue parle dans le prompt video, impose davantage d'interactions concretes dans le storyboard (questions/reponses, interruptions, contact avec objets, blocage, recul/fuite/cachette quand le premise s'y prete), limite les reponses des personnages au langage/gestes/sons plausibles dans leur monde, pousse des micro-evenements en temps reel, traite le telephone comme point de vue plutot que comme accessoire visible/action repetee sauf en miroir/tiers ou interaction physique avec l'objet; la cadence de scenes vient maintenant de `brief_analysis.productionProfile.sceneCadence`
- la grammaire camera media se centralise maintenant elle aussi sous `decompose/rules/media/camera/` avec un switch unique par `briefAnalysis.cameraMode`: `pov`, `fixed_interview`, `macro_detail` et `surveillance` y exposent a la fois des regles LLM image/video et des hints de scene reutilises par `mediaPromptWriter`, ce qui retire le dernier hardcode de cadre interview du writer et aligne mieux les comportements camera transverses
- mode audio: `narration` ou `none`
- voix de narration: `female` ou `male` quand `audioMode = narration`, avec `male` par defaut
- sous-titres: actifs par defaut, stockes en base, incrustes a l'assemblage si actives
- langue source: derivee de la langue d'interface au moment de creation (`fr` ou `en`)
- langues de sortie: selection FR/EN au setup, stockee dans `outputLanguages`, avec au moins une langue
- ambience musicale optionnelle
- la musique de fond peut maintenant venir soit de la bibliotheque Framly integree, soit d'une musique perso uploadée par l'utilisateur puis stockee sur son profil
- quand le casting du projet expose des personnages recurrents, chacun peut maintenant recevoir `1` a `3` images de reference privees rattachees a son `characterId` stable au niveau projet
- qualite de generation: `lowQuality` reste stockee sur le projet cote backend, mais le toggle est actuellement masque dans le setup car le produit vise pour l'instant le rendu standard
- en `lowQuality`, le texte source reste volontairement sur le modele de decomposition principal par defaut; le mode economique doit surtout baisser le cout image/video/audio, pas degrader la narration
- conservation optionnelle du son source des clips quand `audioMode = none`; si une ambience est selectionnee, elle est mixee derriere ce son source plutot que de le remplacer
- le type special `street_interview` force `audioMode = none`, conserve le son source quand disponible, masque la selection de langues de sortie et reste sur la langue source/native

Points structurants:
- l'ancien concept de "vibe" a ete remplace par `categorie -> type`, puis ce choix a ete deplace cote API pour la creation initiale
- le ton (`humor`, `serious`, `dramatic`) existe encore cote pipeline mais la creation initiale le prend maintenant depuis `brief_analysis.productionHints.recommendedTone`, pas depuis un preset `visualStyle`
- le personnage central legacy est retire des flux actifs; les valeurs legacy sont surtout normalisees pour compat
- les medias regeneres sur un chemin stable renvoient des URLs publiques versionnees pour eviter les problemes de cache

### Wizard reel
Le wizard video est semi-guide:
1. `Setup`
2. `Storyboard`
3. `Script`
4. `Images`
5. `Vidéos`
6. `Finale`

Le `brief` initial (`prompt` + duree cible, avec `categorie/type` deduits par l'API) vit maintenant avant la creation du projet, dans un `InitForm` leger sur `/projects/new`, puis le projet ouvre un vrai wizard persistant a partir de `Setup`.

Comportement important:
- le storyboard est une vraie etape persistante avant la decomposition finale
- le storyboard peut maintenant servir aussi de point d'ancrage pour la coherence personnage: Framly y affiche le casting detecte, son role et ses ancres visuelles avant generation image
- `Script` reste une etape obligatoire meme sans voix
- en mode sans narration avec sous-titres actifs, l'etape `Script` reste explicitement presente pour valider le texte qui alimentera les sous-titres avant les images
- les etapes aval sont lancees explicitement par l'utilisateur
- revenir sur une etape precedente cree un draft et ne supprime pas agressivement les assets existants
- dans le stepper du wizard, les etapes deja debloquees mais situees apres l'etape affichee apres un retour en arriere ne sont plus affichees comme simplement "A venir": elles prennent un statut orange "A reprendre"
- les images / videos deja generees restent visibles tant qu'elles ne sont pas remplacees, mais peuvent etre marquees obsoletes
- une erreur de generation ou regeneration video garde maintenant l'utilisateur dans l'etape `Vidéos` et l'erreur de scene n'est plus repetee sur l'etape `Images` quand l'image source est deja disponible
- dans `Images` et `Vidéos`, chaque scene peut aussi recevoir un media importe manuellement; le fichier part dans Supabase Storage puis son URL est enregistree dans la scene
- le projet memorise la derniere etape consultee pour la reprise

### Setup actuel
Le setup est maintenant decoupe en 2 surfaces:
- `/projects/new`: brief minimal avec prompt et duree cible; le backend lance une analyse LLM du brief, categorise automatiquement le projet et persiste `brief_analysis`
- `/projects/[id]` avant storyboard: etape `reglages de production` pour `template`, narration / voix, langues de sortie et ambience
- une fois le storyboard genere, le meme ecran projet expose sous les beats un module `Personnages recurrents` branche sur le `casting` persiste et un stockage Supabase prive `project-character-references`
- la premiere validation du brief cree un projet `setup_draft` sans storyboard ni scenes
- l'analyse LLM du brief applique maintenant aussi un garde-fou de viabilite: si le prompt est trop vague, meta ou ne contient pas de sujet/action/processus filmable pour produire un vrai scenario video, l'API renvoie une erreur traduite au front au lieu de creer un brouillon
- le credit n'est consomme qu'au moment ou le projet brouillon materialise son storyboard / pipeline
- quand les reglages de production sont modifies apres coup, le projet reutilise la logique `hasDraftChanges + dirtyFromStep` avec un impact plus fin; par exemple l'ambience ne force pas une regeneration images/videos mais invalide la finale
- le brief initial (`duree cible`, `prompt`, categorie/type deduits) reste consultable a tout moment via l'onglet projet read-only `Brief`
- quand une duree de scene est modifiee dans le storyboard, cette duree est maintenant repercutee aussi sur les scenes materialisees du projet afin que Script / Images / Videos restent alignes sur le runtime choisi

Le setup guide donc deja fortement la creation:
- le prompt utilisateur devient l'entree principale; `visualStyle` reste le champ interne de routage pour compatibilite pipeline
- l'analyse initiale peut recommander `template`, `tone`, `audioMode`, duree, besoin de personnage coherent / bible de continuite, signale les formats `street_interview`, `pov` ou `vlog` via `format` / `cameraMode`, et fournit un `productionProfile` que les prompts aval reprennent au lieu de reconstituer toutes les regles par heuristiques backend
- `brief_analysis` reste normalise au mapping projet et dispose d'un fallback heuristique, afin que les anciens projets ou les analyses vides ne cassent pas la lecture ni les generations
- `interview` est une categorie speciale a type unique: la selection de categorie active directement le preset `street_interview`
- pour `street_interview`, le storyboard reste utilise en interne pour planifier les scenes mais n'apparait pas dans le wizard; la creation materialise directement les scenes et ouvre le projet sur `Script`
- la cadence du planner vient prioritairement de `brief_analysis.productionProfile.sceneCadence`: le premier LLM peut fournir un nombre de scenes par duree cible (`15/30/45/60`) et des durees preferees, par exemple `60s = 7 scenes` pour un vlog ou `60s = 6 scenes` pour un micro-trottoir; le rebalancing de duree ne lit plus des mots de `narrativeRole`, il preserve autant que possible les durees deja choisies
- les anciens presets backend par `visualStyle` ont ete retires du chemin actif; le backend ne garde qu'un fallback produit minimal par duree cible et ordre de scene pour les anciens projets ou analyses incompletes
- le plafond produit reste a `10` scenes, ce qui permet des rythmes plus denses sur `30/45/60s` quand la cadence generee le demande
- les durees decidees par le planner sont maintenant traitees comme verrouillees tout au long du pipeline de storyboard / scene writing; le modele n'est plus cense redecouper librement le runtime scene par scene
- en `street_interview`, l'anecdote racontee peut se passer le soir, dans la rue ou le metro, mais le visuel d'interview reste un micro-trottoir calme de jour; ce n'est pas une reconstitution de l'incident
- en generation video `street_interview`, ces contraintes provider (ligne de `narration` a prononcer, langue native `fr`/`en`, profil vocal stable, cadre telephone fixe plan poitrine 3/4, micro tenu par l'interviewer, sujet plante, micro-mouvements visage/bouche, interdiction des marches/push-in/orbit/cutaway/vue de dos et des text overlays) doivent etre produites pendant la decomposition et persistees directement dans `scene.videoPrompt`; le worker n'ajoute plus d'override cache avant l'appel provider
- en generation video Grok, le backend n'ajoute plus de contrainte audio cachee au prompt juste avant l'appel provider; si un format doit interdire musique, ambience ou overlays, cette regle doit venir de `brief_analysis.productionProfile` puis etre visible dans `scene.videoPrompt`
- en generation video Grok, le backend n'ajoute plus de directive provider-level cachee au prompt final pour interdire sous-titres, captions, texte incruste ou ecriture a l'ecran: cette consigne doit deja etre visible dans `scene.videoPrompt`
- en generation video Grok, la resolution envoyee au provider est aujourd'hui explicitement fixee a `480p` par defaut; le produit privilegie pour l'instant la vitesse/cout et journalise aussi cette resolution dans les appels IA pour garder les estimations coherentes avec le comportement reel
- reveal progressif des reglages
- prompt jusqu'a `5000` caracteres
- garde locale sur certains contenus sensibles frequemment bloques par les providers
- suggestions et bibliotheque d'ambience musicale enrichie, avec une selection plus large de moods meme, pop, classique, horror, cartoon, synth nostalgique et dance
- suggestions d'ambience desormais plus sensibles a la categorie / au type de video, au ton et au template, avec duree visible sur les previews du setup
- un onglet `Settings > Audio` permet maintenant d'uploader, preecouter et supprimer des musiques perso; ces tracks apparaissent ensuite dans la section ambiance du setup sous `Mes musiques`
- duree recommandee calculee a partir du type choisi et de la densite du prompt

### Monetisation actuelle
- `5` credits offerts a l'inscription
- `5` credits consommes a la creation d'un nouveau projet video
- packs one-shot Stripe en parcours principal
- l'abonnement existe encore, mais n'est plus la mise en avant principale

Packs actifs:
- `20 credits` / `29 EUR`
- `50 credits` / `69 EUR`
- `120 credits` / `149 EUR`

### Cout variable approximatif
Ordre de grandeur lu dans le repo:
- texte + orchestration: ~`0.02` a `0.05` USD
- narration: ~`0.01` a `0.04` USD
- images: ~`0.20` a `0.45` USD
- videos: ~`4` a `10+` USD

Conclusion produit:
- `5 credits = 1 projet video` est le compromis actuel retenu dans le code

---

## Surface produit

### Frontend
- `apps/web`
- Next.js App Router
- auth guard global + providers utilisateur/projets
- systeme de composants UI interne
- marketing public aligne sur la creation video
- surface detail projet decoupee en `Studio`, `Brief`, `Historique`, `IA`, `Reglages`

Pages majeures:
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/app/(auth)/login/page.tsx`
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/projects/new/page.tsx`
- `apps/web/app/(authenticated)/projects/[id]/page.tsx`
- `apps/web/app/(authenticated)/projects/(list)/page.tsx`
- `apps/web/app/(authenticated)/settings/page.tsx`
- `apps/web/app/(authenticated)/settings/audio/page.tsx`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`
- `apps/web/app/(authenticated)/support/page.tsx`

### Backend
- `apps/api`
- Fastify
- routes auth, profiles, billing, contact, projects
- les routes profil exposent maintenant une mini-bibliotheque audio utilisateur (`GET/POST/DELETE /profiles/me/audio-tracks`) alimentee par un bucket Supabase prive, avec URLs signees pour la preecoute
- orchestration des jobs video via queue
- le worker de queue accepte maintenant plusieurs jobs media concurrents et serialize seulement les ecritures critiques par projet, afin de permettre des generations image/video paralleles sur un meme projet sans ecraser le tableau `scenes`
- `projects` est la table canonique de travail; `videos` sert a l'historique des rendus finaux
- le sous-systeme IA projet vit surtout dans `apps/api/src/ai/project`, avec trois couches lisibles: `decompose/`, `bible/`, `prompts/`

Entrees utiles:
- `apps/api/src/routes/api.ts`
- `apps/api/src/routes/project/project.routes.ts`
- `apps/api/src/services/project/project.service.ts`
- `apps/api/src/services/jobs/projectWorker.ts`
- `apps/api/src/ai/project/decomposePrompt.ts`
- `apps/api/src/ai/project/prompts/scenePrompts.ts`

### Shared
- `packages/shared`
- types video, constantes UI, pricing, storage keys
- les options metier de scenes/durees (`SCENE_DURATION_OPTIONS`, `SCENE_COUNT_OPTIONS`, `TARGET_DURATION_OPTIONS`) sont centralisees cote shared pour eviter les divergences front/back
- la normalisation des roles narratifs (`normalizeNarrativeRole`) est centralisee cote shared pour garder le meme format entre storyboard front, API et decompose
- debut d'une couche i18n partagee pour les erreurs API

Fichiers centraux:
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`
- `packages/shared/src/constants/pricing.ts`

---

## Pipeline video reel

### 1. Storyboard puis decomposition
Le pipeline IA projet a ete fortement refactorise et vit maintenant clairement sous `apps/api/src/ai/project/`.

Flux reel:
1. le setup demande d'abord un storyboard
2. `decomposePrompt.ts` peut lancer une passe `creative direction` qui construit un plan borne de scenes (`goal`, `intent`, `energy`, `ambience`, `narrativeRole`, durees `3/5/7/10`) et propose des hashtags sociaux pertinents ainsi qu'une description YouTube concise pour la future publication; la repartition utilise d'abord `productionProfile.sceneCadence` genere dans `brief_analysis`, puis seulement un fallback produit minimal si cette cadence manque
3. si un storyboard manuel existe, il devient la source de verite
4. `decompose/writing/sceneWriter.ts` ecrit ensuite les scenes finales avec narration, champs compacts de pilotage (`visualSubject`, `discoveryPoint`, `motionBeat`, `locationAnchor`, `transitionType`, `sceneSignals`) et prompts media
5. `decompose/writing/sceneAssembler.ts` normalise les `DecomposedScene`
6. `decompose/quality/sceneQuality.ts` et `decompose/quality/validation.ts` appliquent les garde-fous avant retry ou echec propre

Architecture actuelle:
- `decomposePrompt.ts`: orchestrateur fin
- `decompose/rules/`: point d'injection explicite des regles LLM derivees du brief (`briefProductionRules.ts`), des regles script globales minimales (`scriptRules.ts`) et d'un sous-dossier `media/` dedie aux regles prompts media groupees par propriete (`format/`, `camera/`, `template/`, `character/`)
- `decompose/planning/`: cadence, plan de scenes et contrat narratif generique (`scenePlan.ts`, `narrativeRoles.ts`)
- `decompose/storyboard/`: planification creative et proposition storyboard (`creativeDirection.ts`)
- `decompose/writing/`: ecriture JSON des scenes et assemblage final; le writer est decoupe entre orchestration (`sceneWriter.ts`), construction de prompt script (`scriptPrompt.ts`), champs structures (`structuredFields.ts`), parole vlog (`vlogSpeech.ts`), safety rewrite (`safetyRewrite.ts`), bible visuelle intermediaire (`visualConsistencyBible.ts`) et assemblage (`sceneAssembler.ts`)
- `decompose/media/`: appels LLM separes pour prompts image et prompts video (`mediaPromptWriter.ts`)
- `decompose/quality/`: evaluation structurelle et validation (`sceneQuality.ts`, `validation.ts`)
- `decompose/utils/`: parsing, normalisation et formatage de prompts partages (`helpers.ts`)
- `decompose/dev/`: faux data de dev; en `FAKE_DATA=true`, le storyboard, la decomposition, la bible projet, les traductions de narration, les images et les videos evitent les providers IA externes autant que possible pour permettre un test end-to-end local

Observabilite:
- `textGeneration.ts` centralise les providers texte (`openai`, `fal`, `anthropic`)
- `project_ai_calls` journalise maintenant les appels texte de brief analysis, decomposition, bible projet, prompts media, ainsi que les generations audio, image et video avec `trace_group_id`, scene, provider, modele, prompts, latence, tokens quand disponibles, payload reponse et erreur; les appels lances avant la creation d'un brouillon `/projects/new` sont rattaches au projet apres insertion via leur `trace_group_id`
- l'onglet projet `Journal` (`/projects/:id/journal`, avec redirection depuis l'ancien `/ai`) affiche un recapitulatif couts/tokens/latence/erreurs en haut, puis un cout USD approximatif par generation, en utilisant `cost_usd` si renseigne puis une estimation selon provider, modele, tokens, taille image, duree video ou longueur audio; Grok/xAI est couvert pour image, TTS et video, avec clips video estimes a la seconde
- `project_ai_calls.scene_id` est stocke en texte, car les scenes finales peuvent utiliser des ids applicatifs du type `scene-<traceGroupId>-<index>` et pas uniquement des UUID

Memoire projet:
- `bible/projectBible.ts` genere une `project bible` en deux temps: `casting + continuity + locations`, puis `sceneDirectives`
- en base, les colonnes projet canoniques sont maintenant `casting` et `continuity`; les anciens noms `cast_bible` / `continuity_bible` sont retires par migration pour eviter le doublon mental avec les noms runtime
- si cette bible echoue, le fallback n'invente plus de continuite: `casting = []`, `continuity = null`
- les prompts media s'appuient ensuite prioritairement sur cette continuite structuree plutot que sur des heuristiques texte legacy

Comportement cle:
- la decompose est maintenant pilotee par un plan verrouille plutot que par un seul gros prompt
- les anciennes progressions narratives locales par famille de `visualStyle` ont ete retirees du chemin actif; le backend conserve seulement un ordre generique de secours minimal (`hook -> development/escalation -> payoff`) et demande aux LLM de produire des `narrativeRole` specifiques au brief
- les types courts conceptuels (`what_if`, `mashup`, `absurd`) ne sont plus forces par une sequence speculative locale; cette structure doit venir de `brief_analysis.productionContract.storyboardRules` ou du storyboard genere
- les anciennes regles de narration locales par `visualStyle` et les templates de repair narratif specifiques ont ete retires; le scene writer utilise les regles globales, les contraintes produit de base et surtout `brief_analysis.productionProfile.narrationGrammar`, sans passe cachee de repair qualite
- les anciennes extensions de continuite locales par `visualStyle` ont ete retirees; la continuite specifique doit venir de `brief_analysis.productionProfile`, du storyboard ou de la bible projet, tandis que le backend garde seulement des regles generales de progression
- le label de style transmis aux LLM aval privilegie maintenant `productionProfile.formatGrammar` et `cameraGrammar` quand ils existent, au lieu de reconstruire une direction creative depuis les labels `visualStyle`
- la bible visuelle intermediaire n'est plus desactivee par exceptions locales `absurd` / `mashup`; si un format doit eviter une palette commune ou des transitions, cette contrainte doit etre visible dans le profil de production
- le storyboard porte aussi un `narrativeRole` optionnel, transmis au scene writer puis reinjecte dans `sceneSignals.narrativeRole` et `sceneSignals.creatorArcRole` pour compat, afin d'eviter que la narration aplatisse une scene en simple description visuelle
- la qualite de decomposition se concentre maintenant sur la solidite structurelle; les heuristiques creatives locales de type "viral warning", "narration caption" ou repair narratif ont ete retirees du chemin actif
- le backend ne force plus la derniere scene en payoff social (`storyPhase=cta`); si une fin doit etre sociale, ouverte ou orientee commentaire, cela doit venir du storyboard, de `brief_analysis.productionProfile` ou du `productionContract`
- les anciens `promptQualityScore`, `promptQualityWarnings` et `promptRepairApplied` ont ete retires des scenes; le risque moderation utile au worker passe par `sceneSignals.contentWarning`
- les guides creatifs fixes par `visualStyle` ont ete retires du chemin actif au profit des regles structurees generees dans `brief_analysis.productionProfile`; les resolvers image/video n'utilisent plus de grosses maps locales `visualStyle -> prompt`
- les anciennes sections `decompose/rules/media/visualStyle/*` ont ete supprimees; les regles media restantes se basent sur `format`, `cameraMode`, `template`, les tokens personnage et le profil LLM
- les prompts image/video ecrits par l'IA sont preferes quand ils sont exploitables; le backend agit surtout comme filet de securite
- en cas d'echec decompose, l'API remonte un `DECOMPOSE_FAILED` propre plutot qu'un message provider brut

### 2. Script / narration
`ScenesStep` sert a la fois en mode narration et en mode sous-titres sans voix.

Regles utiles:
- l'utilisateur peut editer le texte de chaque scene, mais plus la structure elle-meme
- quand `audioMode = narration`, chaque scene peut generer une voix off
- le texte reste soumis a un guidage de longueur par langue et duree
- la coupe automatique de narration respecte les fins de phrase, y compris `…`, pour eviter de stocker une phrase tronquee en plein milieu quand le modele depasse la limite
- en `street_interview`, le scene writer pousse une parole plus orale: groupes de souffle courts, pauses naturelles avec `…`, quelques marqueurs conversationnels natifs si utiles, mais sans surcharge de soupirs ou hesitations
- une regeneration narration peut invalider l'assemblage final sans forcer la regeneration de tout l'amont

Champs et flags importants:
- `audioUrl`
- `audioDurationSeconds`
- `narrationFitStatus`
- `narrationFitAttempts`
- `audioStale`

TTS:
- la generation provider-side est centralisee dans `apps/api/src/ai/project/generateNarrationAudio.ts`
- provider selectionnable via `AUDIO_PROVIDER` (`openai`, `fal`, `kokoro`, `piper`, `grok`)
- le setup projet persiste maintenant un `voiceGender` (`female` / `male`) qui est propage aux providers audio au moment de la generation
- `grok` utilise l'API xAI TTS avec une selection de voix par genre (`ara` / `rex`) et `XAI_API_KEY`
- les appels narration sont aussi persistés dans `project_ai_calls` avec le step `generate_audio`
- `piper` est le provider local principal de dev; l'API recupere le `wav` brut puis applique un post-traitement leger avant stockage MP3
- le bootstrap Piper telecharge maintenant les voix locales FR/EN masculines et feminines utilisees par Framly (`fr_FR-siwis-medium`, `fr_FR-tom-medium`, `en_US-hfc_female-medium`, `en_US-ryan-medium`)

### 3. Images
Chaque scene produit une image verticale a partir du `imagePrompt` final persiste sur la scene; le worker ne le recompose plus avant l'appel provider, hors fallback texte minimal si un ancien projet n'a pas encore de prompt exploitable.

Pipeline actuel:
- `prompts/promptContext.ts` factorise le contexte partage
- `decompose/media/mediaPromptWriter.ts` reinjecte aussi le brief creatif source dans deux passes explicites `generateSceneImagePrompts` et `generateSceneVideoPrompts`, afin de separer le travail image du travail video tout en preservant les details etrangement specifiques du prompt utilisateur
- en `street_interview`, la phase Images utilise une seule image pivot: une image existante non obsolete est repliquee sur les scenes sans image, sinon une seule image est generee puis appliquee aux autres scenes
- l'UI Images de `street_interview` expose une seule carte image uploadable/generable et les compteurs/actions de generation ne comptent que cette image pivot, meme si le script contient plusieurs scenes
- les prompts image `street_interview` utilisent un registre dedie et ignorent le style template `cinema`: smartphone vertical de jour, plan poitrine/medium close-up, angle legerement 3/4, micro tenu par l'interviewer depuis le bord du cadre, fond public ordinaire, lumiere naturelle calme, personne naturelle/charismatique, sans filtre beaute ni rendu cinematographique/IA poli
- `prompts/scenePrompts.ts` ne genere plus de prompt cache et ne score plus les scenes: il normalise seulement les `imagePrompt` / `videoPrompt` deja persistés; les prompts definitifs viennent de la decomposition ou de l'edition utilisateur
- `prompts/scenePromptCamera.ts` gere la direction de cadrage partagee image/video
- `generateImage.ts` appelle ensuite le provider image

Providers image:
- `fal-ai/flux-general` par defaut
- `gpt-image-1` via OpenAI en alternative
- `grok-imagine-image` via xAI avec `IMAGE_PROVIDER=grok` et `XAI_API_KEY`

Comportement cle:
- les prompts media s'appuient prioritairement sur la continuite structuree du projet
- les personnages reinjectes sont decrits via leurs indices visuels utiles, pas via leur role narratif
- la baseline visuelle des prompts media a ete decalee d'un registre trop `cinema / film still` vers un rendu plus `hyperreal`, capture, lumiere naturelle/neutre, couleur smartphone plausible et textures quotidiennes plus credibles
- `absurd` a maintenant un guidage media specifique: personnage/creature/figure autorise quand le concept en a besoin, comportement social banal dans un monde impossible, details d'attitude, props, tenue, statut et environnement pour rendre le gag lisible dans l'image
- certains styles peuvent forcer l'absence humaine
- l'image recoit aussi une passe de cadrage pour rester coherente avec le clip attendu
- une image importee manuellement peut remplacer la generation provider; l'URL Supabase est stockee sur `scene.imageUrl` et rend les clips aval obsoletes si besoin

### 4. Videos
Chaque image sert de base a un clip video par scene.

Pipeline actuel:
- `scene.videoPrompt` est le prompt final visible/editable utilise par le worker video; il n'est plus recompose ni enrichi par un resolver backend juste avant l'appel provider
- `prompts/scenePrompts.ts` normalise uniquement les prompts persistés; le worker video utilise directement `scene.videoPrompt`
- `scenePromptCamera.ts` ajoute une direction de cadrage quand le prompt oublie de preciser comment filmer un reveal ou un payoff
- `generateVideo.ts` appelle le provider video

Providers video:
- FAL Kling `v2/master/image-to-video` en HQ
- FAL Kling `v1/standard/image-to-video` en low quality
- OpenAI `sora-2-pro` / `sora-2` en alternative
- xAI `grok-imagine-video` via `VIDEO_PROVIDER=grok`, avec `XAI_API_KEY`; le backend lance une generation asynchrone sur `/v1/videos/generations`, poll `/v1/videos/{request_id}`, puis stocke le MP4 dans Supabase pour ne pas dependre d'une URL provider ephemere

Comportement cle:
- le choix low quality / high quality est persiste par projet et pilote surtout audio, image et video; par defaut le texte source conserve le modele principal pour proteger storyboard, narration et prompts
- les prompts video privilegient mouvement, reveal, lisibilite du sujet et point d'atterrissage du plan
- les prompts video cherchent davantage un rendu de mouvement capture / documentaire / smartphone credible plutot qu'un mouvement elegant trop cinematographique, sauf quand un style l'exige vraiment
- les prompts video `street_interview` doivent rester beaucoup plus statiques: cadre telephone verrouille, micro tenu par l'interviewer, sujet plante qui parle naturellement; cette consigne doit etre visible dans le `scene.videoPrompt` final persiste, ce qui evite toute reinjection tardive quand on edite un prompt
- le prompt envoye au provider est celui qui est persiste et visible dans le projet; il n'y a plus de sanitization ni de suffixe cache juste avant l'appel IA, hors `trim()` minimal et fallback legacy si un ancien projet n'a pas encore de prompt exploitable
- cote OpenAI, les durees `5/7/10` sont mappees vers `8s/12s`, puis l'assemblage final recoupe a la bonne longueur
- cote Grok/Replicate, les scenes gardent leur duree cible `1-15s`, sortent en `9:16`, `480p` en low quality et `720p` en high quality
- une video importee manuellement peut remplacer la generation provider; l'URL Supabase est stockee sur `scene.videoUrl`

### 5. Assemblage final
Les clips sont telecharges, normalises si besoin, mutes, re-sync avec la narration, puis concatenes.

Le service:
- remixe la narration scene par scene quand elle existe
- peut ajouter une piste d'ambiance de fond
- peut conserver le son source des clips selon le mode audio choisi
- peut incruster les sous-titres directement dans la video finale
- genere maintenant des sous-titres styles via `ASS` au lieu d'un simple `SRT`, ce qui permet un rendu plus proche des captions sociales avec mise en avant mot par mot
- peut produire plusieurs videos finales a partir des memes clips selon `outputLanguages`
- pour une langue de sortie differente de la langue source du projet, traduit/adapte les narrations a l'assemblage puis genere les voix localisees avec le provider audio courant, Piper inclus
- utilise un wrapping de sous-titres plus permissif pour eviter la coupe artificielle des mots longs et reduire les retours a la ligne trop agressifs
- applique maintenant une heuristique locale sur chaque beat pour surligner en jaune un mot saillant (nombres, mots longs, noms/proper nouns) tout en excluant les connecteurs faibles FR/EN
- concatene le tout en MP4
- stocke le rendu final dans Supabase Storage
- l'etape `Finale` permet aussi de relancer manuellement l'assemblage pour regenerer le rendu final sans relancer les medias amont

Implementation:
- `apps/api/src/services/project/assemble.service.ts`

### 6. Polling, drafts et reprise
Le front poll tant qu'une generation active est detectee.
Quand une generation image/video/audio est annulee, le backend remet immediatement les scenes en cours dans un etat relancable sans message utilisateur persistant; un marqueur interne empeche le worker encore actif d'ecrire une nouvelle URL de media quand le provider finit apres l'annulation. Cote front, annuler pendant la soumission initiale images/videos interrompt aussi le `POST` en cours et envoie quand meme une annulation backend pour couvrir la fenetre ou le job vient juste d'etre cree. Cote video OpenAI/xAI, le polling provider verifie ce marqueur et sort rapidement apres annulation au lieu d'attendre la fin du job distant. Avec les nouveaux jobs media concurrents sur un meme projet, les ecritures worker sont maintenant serializees par projet pour eviter qu'une regeneration de scene en cours n'efface les mises a jour d'une autre scene.

Le wizard sait:
- reprendre la derniere etape consultee
- borner l'acces aux etapes deblocables
- fusionner le polling backend avec les brouillons locaux
- garder editables les prompts image/video meme en revue
- persister des drafts et reappliquer seulement les etapes aval impactees

Champs et flags importants:
- `projects.has_draft_changes`
- `projects.dirty_from_step`
- `audioStale`
- `imageStale`
- `videoStale`

### 7. Historique, IA et reglages projet
Un projet a maintenant aussi:
- un titre court editable (`projects.title`)
- un historique des rendus finaux dans `videos`
- un onglet `Journal` pour lire les appels API/IA rattaches au projet et leur recapitulatif de couts/tokens
- un espace `Reglages` pour archive, publications externes et suppression

Publications:
- stockees dans `project_publications`
- plateformes: `tiktok`, `youtube_short`, `youtube`
- metriques saisies manuellement pour l'instant

### 8. Suggestions d'ambiance musicale
Le repo embarque un petit moteur heuristique de recommandation d'ambiance musicale.

Il:
- prend en compte `visualStyle`, `template` et `tone`
- score les pistes disponibles
- remonte les suggestions les plus pertinentes dans le setup

---

## Etats et donnees importantes

### Statuts projet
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

### Champs projet a connaitre
- `targetDurationSeconds`
- `lastVisitedStep`
- `tone`
- `visualStyle`
- `audioMode`
- `language` comme langue source du script/narration
- `outputLanguages` comme liste des langues de videos finales a assembler
- `subtitleEnabled`
- `ambienceTrackId`

Schema correspondant:
- `supabase/migrations/20260409000000_init_schema.sql`

---

## Dette et incoherences restantes

Le repo est beaucoup plus propre qu'avant, mais il reste du legacy.

### 1. Shared reste un peu fourre-tout
`packages/shared` melange encore types, pricing, constantes UI et utilitaires.

### 2. Le modele billing est robuste mais pas encore totalement atomique
- le backend reste autoritaire sur le solde
- la consommation passe par SQL
- le flux est plus robuste qu'avant
- mais `create project + consume credits` n'est pas encore encapsule dans une seule transaction atomique

### 3. Quelques zones produit restent en transition
- l'abonnement existe encore, mais n'est plus le parcours principal
- l'assemblage gere maintenant mieux le rendu des captions (beats plus lisibles + mot cle jaune), mais la selection d'emphase reste encore heuristique et pourra plus tard etre enrichie par une metadata retournee par le LLM
- certaines zones settings / legal / metadata suivent encore avec un peu de retard par rapport au recentrage video

---

## Lecture correcte du projet

Le repo doit etre lu comme ceci:

"Framly est deja un studio de creation de videos courtes par IA avec un vrai pipeline multi-etapes. Le travail prioritaire n'est plus de prouver le concept video, mais de stabiliser, simplifier et durcir l'existant autour du wizard, de l'infra IA, du billing et des details UX."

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
- `apps/api/src/ai/project/prompts/scenePrompts.ts`
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`

Pour reperer le legacy restant:
- `packages/shared/src/constants/pricing.ts`
- `apps/web/app/(authenticated)/settings/page.tsx`
