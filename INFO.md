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
- creation d'un projet video depuis un prompt
- flow guide `Brief -> Storyboard -> Script -> Images -> Videos -> Finale`
- generation optionnelle de narration
- generation d'images puis de clips video
- assemblage final en MP4 avec sous-titres et ambience optionnels, avec exports finaux multi-langues FR/EN quand demandes
- le telechargement de la video finale reprend le titre du projet comme nom de fichier quand il est disponible
- edition retroactive des etapes avec invalidation differee des assets impactes
- historique des rendus finaux par projet
- archivage / restauration de projets
- suivi de publications externes (`TikTok`, `YouTube Shorts`, `YouTube`)
- polling, reprise du wizard, regeneration scene par scene et annulation des jobs
- billing centre sur des credits avec recharge Stripe one-shot

---

## Produit actuel

### Proposition de valeur
Transformer une idee en video courte prete a partager.

Flow principal:
1. l'utilisateur ouvre `/projects/new`
2. il choisit une categorie, un type et une duree cible
3. il redige son brief
4. Framly propose un storyboard initial
5. l'utilisateur ajuste les beats
6. Framly decompose en scenes, puis produit narration, images, clips et rendu final

### Ce que l'utilisateur configure aujourd'hui
- template: `educatif`, `cinema`, `anime`
- duree cible: `15`, `30`, `45`, `60` secondes
- categorie UI: `knowledge`, `transformation`, `speculative`, `embodied`, `atmospheric`
- type persiste via `visualStyle`, avec notamment:
  `none`, `historical`, `science`, `documentary`, `construction`, `before_after`, `restoration`, `makeover`, `what_if`, `mashup`, `absurd`, `body`, `mental`, `pov`, `dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `editorial`
- mode audio: `narration` ou `none`
- sous-titres: actifs par defaut, stockes en base, incrustes a l'assemblage si actives
- langue source: derivee de la langue d'interface au moment de creation (`fr` ou `en`)
- langues de sortie: selection FR/EN au setup, stockee dans `outputLanguages`, avec au moins une langue
- ambience musicale optionnelle
- qualite de generation: `lowQuality` active par defaut et stockee sur le projet
- en `lowQuality`, le texte source reste volontairement sur le modele de decomposition principal par defaut; le mode economique doit surtout baisser le cout image/video/audio, pas degrader la narration
- conservation optionnelle du son source des clips quand `audioMode = none`

Points structurants:
- l'ancien concept de "vibe" a ete remplace par `categorie -> type`
- le ton (`humor`, `serious`, `dramatic`) existe encore cote pipeline mais n'est plus un choix principal du setup
- le personnage central legacy est retire des flux actifs; les valeurs legacy sont surtout normalisees pour compat
- les medias regeneres sur un chemin stable renvoient des URLs publiques versionnees pour eviter les problemes de cache

### Wizard reel
Le wizard video est semi-guide:
1. `Brief`
2. `Storyboard`
3. `Script`
4. `Images`
5. `Vidéos`
6. `Finale`

Comportement important:
- le storyboard est une vraie etape persistante avant la decomposition finale
- `Script` reste une etape obligatoire meme sans voix
- en mode sans narration avec sous-titres actifs, l'etape `Script` reste explicitement presente pour valider le texte qui alimentera les sous-titres avant les images
- les etapes aval sont lancees explicitement par l'utilisateur
- revenir sur une etape precedente cree un draft et ne supprime pas agressivement les assets existants
- les images / videos deja generees restent visibles tant qu'elles ne sont pas remplacees, mais peuvent etre marquees obsoletes
- dans `Images` et `Vidéos`, chaque scene peut aussi recevoir un media importe manuellement; le fichier part dans Supabase Storage puis son URL est enregistree dans la scene
- le projet memorise la derniere etape consultee pour la reprise

### Setup actuel
Le setup guide deja fortement la creation:
- categorie puis type en premier
- reveal progressif des reglages
- prompt jusqu'a `5000` caracteres
- garde locale sur certains contenus sensibles frequemment bloques par les providers
- suggestions et bibliotheque d'ambience musicale enrichie, avec une selection plus large de moods meme, pop, classique, horror, cartoon, synth nostalgique et dance
- suggestions d'ambience desormais plus sensibles a la categorie / au type de video, au ton et au template, avec duree visible sur les previews du setup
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
- surface detail projet decoupee en `Studio`, `Historique`, `IA`, `Reglages`

Pages majeures:
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/app/(auth)/login/page.tsx`
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/projects/new/page.tsx`
- `apps/web/app/(authenticated)/projects/[id]/page.tsx`
- `apps/web/app/(authenticated)/projects/(list)/page.tsx`
- `apps/web/app/(authenticated)/settings/page.tsx`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`
- `apps/web/app/(authenticated)/support/page.tsx`

### Backend
- `apps/api`
- Fastify
- routes auth, profiles, billing, contact, projects
- orchestration des jobs video via queue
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
2. `decomposePrompt.ts` peut lancer une passe `creative direction` qui construit un plan borne de scenes (`goal`, `intent`, `energy`, `ambience`, `narrativeRole`, durees `3/5/7/10`)
3. si un storyboard manuel existe, il devient la source de verite
4. `decompose/sceneWriter.ts` ecrit ensuite les scenes finales avec narration, champs compacts de pilotage (`visualSubject`, `discoveryPoint`, `motionBeat`, `locationAnchor`, `transitionType`, `sceneSignals`) et prompts media
5. `decompose/sceneAssembler.ts` normalise les `DecomposedScene`
6. `decompose/quality.ts` et `decompose/validation.ts` appliquent les garde-fous avant retry ou echec propre

Architecture actuelle:
- `decomposePrompt.ts`: orchestrateur fin
- `decompose/creativeDirection.ts`: planification creative et proposition storyboard
- `decompose/narrativeRoles.ts`: roles narratifs par famille de `visualStyle`, pour garder un rythme de short coherent sans enfermer tous les types dans la meme structure
- `decompose/sceneWriter.ts`: ecriture JSON des scenes et retries
- `decompose/sceneAssembler.ts`: assemblage final des scenes
- `decompose/signalFields.ts`: champs `sceneSignals` attendus selon le `visualStyle`
- `decompose/quality.ts`: evaluation de la solidite des scenes
- `decompose/fakeData.ts`: faux data de dev; en `FAKE_DATA=true`, le storyboard, la decomposition, la bible projet, les traductions de narration, les images et les videos evitent les providers IA externes autant que possible pour permettre un test end-to-end local

Observabilite:
- `textGeneration.ts` centralise les providers texte (`openai`, `fal`, `anthropic`)
- `project_ai_calls` journalise maintenant les appels texte de decomposition / bible projet / prompts media, ainsi que les generations audio, image et video avec `trace_group_id`, scene, provider, modele, prompts, latence, tokens quand disponibles, payload reponse et erreur
- l'onglet projet `IA` affiche aussi un cout USD approximatif par generation, en utilisant `cost_usd` si renseigne puis une estimation selon provider, modele, tokens, taille image, duree video ou longueur audio
- `project_ai_calls.scene_id` est stocke en texte, car les scenes finales peuvent utiliser des ids applicatifs du type `scene-<traceGroupId>-<index>` et pas uniquement des UUID

Memoire projet:
- `bible/projectBible.ts` genere une `project bible` en deux temps: `cast + continuity + locations`, puis `sceneDirectives`
- si cette bible echoue, le fallback n'invente plus de continuite: `cast = []`, `continuity = null`
- les prompts media s'appuient ensuite prioritairement sur cette continuite structuree plutot que sur des heuristiques texte legacy

Comportement cle:
- la decompose est maintenant pilotee par un plan verrouille plutot que par un seul gros prompt
- chaque famille de `visualStyle` dispose maintenant d'une progression narrative courte adaptee (`knowledge`, `documentary`, `transformation`, `speculative`, `embodied`, `atmospheric`, etc.) au lieu d'une timeline unique pour tous les shorts
- les types courts conceptuels (`what_if`, `mashup`, `absurd`) gardent une sequence narrative speculative explicite: setup/stakes -> unexpected hook -> explanation/escalation -> twist/punchline -> CTA/aftertaste, avec compat `creatorArcRole` dans `sceneSignals`
- le storyboard porte aussi un `narrativeRole` optionnel, transmis au scene writer puis reinjecte dans `sceneSignals.narrativeRole` et `sceneSignals.creatorArcRole` pour compat, afin d'eviter que la narration aplatisse une scene en simple description visuelle
- la qualite de decomposition verifie aussi que les narrations remplissent leur fonction rhetorique; une simple legende visuelle type "la guide pointe son laser" doit etre retry quand elle ne joue pas son `narrativeRole`
- les prompts image/video ecrits par l'IA sont preferes quand ils sont exploitables; le backend agit surtout comme filet de securite
- en cas d'echec decompose, l'API remonte un `DECOMPOSE_FAILED` propre plutot qu'un message provider brut

### 2. Script / narration
`ScenesStep` sert a la fois en mode narration et en mode sous-titres sans voix.

Regles utiles:
- l'utilisateur peut editer le texte de chaque scene, mais plus la structure elle-meme
- quand `audioMode = narration`, chaque scene peut generer une voix off
- le texte reste soumis a un guidage de longueur par langue et duree
- une regeneration narration peut invalider l'assemblage final sans forcer la regeneration de tout l'amont

Champs et flags importants:
- `audioUrl`
- `audioDurationSeconds`
- `narrationFitStatus`
- `narrationFitAttempts`
- `audioStale`

TTS:
- la generation provider-side est centralisee dans `apps/api/src/ai/project/generateNarrationAudio.ts`
- provider selectionnable via `AUDIO_PROVIDER` (`openai`, `fal`, `kokoro`, `piper`)
- les appels narration sont aussi persistés dans `project_ai_calls` avec le step `generate_audio`
- `piper` est le provider local principal de dev; l'API recupere le `wav` brut puis applique un post-traitement leger avant stockage MP3

### 3. Images
Chaque scene produit une image verticale a partir d'un prompt reconstruit, pas seulement du `imagePrompt` brut stocke en base.

Pipeline actuel:
- `prompts/imagePromptResolver.ts` reconstruit le prompt image a partir de la scene, du `visualStyle`, du template, du cast, de la continuity bible, des directives de scene et du `transitionType`
- `prompts/promptContext.ts` factorise le contexte partage
- `prompts/scenePrompts.ts` finalise les couples `imagePrompt` / `videoPrompt` et leur score qualite
- `prompts/scenePromptCamera.ts` gere la direction de cadrage partagee image/video
- `generateImage.ts` appelle ensuite le provider image

Providers image:
- `fal-ai/flux-general` par defaut
- `gpt-image-1` via OpenAI en alternative

Comportement cle:
- les prompts media s'appuient prioritairement sur la continuite structuree du projet
- les personnages reinjectes sont decrits via leurs indices visuels utiles, pas via leur role narratif
- certains styles peuvent forcer l'absence humaine
- l'image recoit aussi une passe de cadrage pour rester coherente avec le clip attendu
- une image importee manuellement peut remplacer la generation provider; l'URL Supabase est stockee sur `scene.imageUrl` et rend les clips aval obsoletes si besoin

### 4. Videos
Chaque image sert de base a un clip video par scene.

Pipeline actuel:
- `prompts/videoPromptResolver.ts` reconstruit le `videoPrompt` final a partir de la scene, du `visualStyle`, du contexte cast/continuity et des beats cinematographiques
- `prompts/scenePrompts.ts` applique ensuite la finalisation commune des packages de prompts et leurs warnings/score qualite
- `scenePromptCamera.ts` ajoute une direction de cadrage quand le prompt oublie de preciser comment filmer un reveal ou un payoff
- `generateVideo.ts` appelle le provider video

Providers video:
- FAL Kling `v2/master/image-to-video` en HQ
- FAL Kling `v1/standard/image-to-video` en low quality
- OpenAI `sora-2-pro` / `sora-2` en alternative
- Replicate xAI `xai/grok-imagine-video` via `VIDEO_PROVIDER=grok`, avec `REPLICATE_KEY`; le backend recupere l'URL de sortie puis stocke le MP4 dans Supabase pour ne pas dependre d'une URL provider ephemere

Comportement cle:
- le choix low quality / high quality est persiste par projet et pilote surtout audio, image et video; par defaut le texte source conserve le modele principal pour proteger storyboard, narration et prompts
- les prompts video privilegient mouvement, reveal, lisibilite du sujet et point d'atterrissage du plan
- le backend sanitize aussi certains termes moderes avant envoi provider pour limiter les blocages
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
- peut produire plusieurs videos finales a partir des memes clips selon `outputLanguages`
- pour une langue de sortie differente de la langue source du projet, traduit/adapte les narrations a l'assemblage puis genere les voix localisees avec le provider audio courant, Piper inclus
- utilise un wrapping de sous-titres plus permissif pour eviter la coupe artificielle des mots longs et reduire les retours a la ligne trop agressifs
- concatene le tout en MP4
- stocke le rendu final dans Supabase Storage
- l'etape `Finale` permet aussi de relancer manuellement l'assemblage pour regenerer le rendu final sans relancer les medias amont

Implementation:
- `apps/api/src/services/project/assemble.service.ts`

### 6. Polling, drafts et reprise
Le front poll tant qu'une generation active est detectee.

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
- un onglet `IA` pour lire les appels IA rattaches au projet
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
- l'assemblage evite deja certaines coupes de sous-titres trop abruptes autour des virgules et des mots faibles FR/EN, mais la qualite UX des captions reste a affiner en bout en bout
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
