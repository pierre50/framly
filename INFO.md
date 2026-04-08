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
- polling, reprise du wizard, regeneration scene par scene et annulation des jobs
- billing centre sur des credits avec recharge Stripe one-shot

`INFO.md` ci-dessous decrit l'etat reel du repo au 2026-04-08.

---

## Produit actuel

### Proposition de valeur
Transformer une idee en video courte prete a partager.

Le flow principal:
1. l'utilisateur ouvre `/videos/new`
2. il decrit son sujet
3. il choisit des presets de direction creative
4. Framly genere les scenes
5. l'utilisateur ajuste si besoin
6. il lance les etapes suivantes manuellement
7. Framly produit les assets puis assemble la video finale

### Ce que l'utilisateur peut configurer aujourd'hui
- template: `educatif`, `cinema`, `anime`
- duree cible: `15`, `30`, `45`, `60` secondes
- categorie de contenu dans l'UI setup: `explain`, `transform`, `atmosphere`, `concept`, `feel`
- type de video persiste via `visualStyle`, avec notamment:
  `none`, `historical`, `science`, `documentary`, `construction`, `before_after`, `restoration`, `makeover`, `what_if`, `mashup`, `absurd`, `body`, `mental`, `pov`, `dreamcore`, `liminal`, `weirdcore`, `analog_horror`, `archive_vhs`, `ps2`, `disposable_film`, `editorial`
- personnage central: `none`, `everyman`, `skeleton`, `napoleon`, `samurai`, `scientist`, `astronaut`, `knight`
- ton: encore stocke et utilise cote pipeline (`humor`, `serious`, `dramatic`), mais n'est plus expose comme choix principal dans le setup; il est maintenant derive du type choisi
- l'ancien concept de "vibe" plate a ete remplace dans l'UI par `categorie -> type`
- compat legacy cote types/back: `readable`, `cinematic`, `dream`, `surreal` sont encore normalises et supportes
- la contrainte SQL `videos.visual_style` a ete etendue pour accepter les nouveaux types categories (`historical`, `construction`, `mashup`, `body`, etc.)
- mode audio: `narration` ou `none`
- la langue est maintenant aussi visible dans le setup quand les sous-titres sont actives, meme sans narration (`audioMode = none && subtitleEnabled`)
- piste d'ambiance optionnelle: preset musical choisi avant generation, puis reutilise a l'assemblage final
- UX ambiance musicale: l'UI montre d'abord `Aucune ambiance` + les suggestions, puis ouvre la bibliotheque complete avec recherche
- langue: `fr` et `en` actives dans l'UI
- sous-titres: toggle stocke en base et incrustation finale geree par l'assemblage quand l'option est active, y compris en mode sans narration audio si les scenes contiennent du texte

### Parcours video reel dans l'UI
Le wizard video n'est plus seulement "prompt -> magie noire". Il est semi-guide:

1. `Prompt`
2. `Scenes`
3. `Images`
4. `Videos`
5. `Assemblage`

Important:
- si `audioMode = narration`, la revue des scenes inclut la generation et la validation des voix
- si `audioMode = none`, l'etape `Scenes` reste une etape de validation obligatoire du texte de scene / narration, sans generation de voix, et ne doit pas etre consideree comme validee automatiquement juste apres la decomposition
- les etapes aval sont lancees explicitement par l'utilisateur
- l'app memorise la derniere etape visitee pour reprendre un projet
- en cas d'echec d'assemblage, l'utilisateur peut maintenant relancer l'assemblage directement depuis l'etape `Assemblage`
- quand la video finale est prete, l'etape finale (`FinalVideoStep`) propose le telechargement, le partage natif (Web Share API avec fallback copie du lien) et la creation d'une nouvelle video; le layout est side-by-side sur desktop: video a gauche (304×540px, ratio 9:16), panneau droit avec titre + extrait du prompt + boutons empiles (Download primary, Share secondary, Nouvelle video ghost)
- le setup applique aussi des presets contextuels via le `type` choisi, y compris une ambiance musicale suggeree

### UX setup actuelle
Le setup n'est plus un formulaire plat. Il guide deja assez fortement la creation:

- selection de la categorie en premier
- selection du type juste apres la categorie
- reveal progressif des reglages apres le type
- placeholder du prompt adapte au type choisi
- le ton n'est plus selectionne manuellement dans l'UI; il est derive du type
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

- decomposition texte: `gpt-4o` (ou `gpt-4o-mini` en mode `lowQuality`)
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
- auth guard global + providers utilisateur/videos
- systeme de composants UI interne (`Button`, `ToggleButton`, `SearchInput`, `Badge`, etc.)

Pages majeures:
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/app/(auth)/login/page.tsx`
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/videos/new/page.tsx`
- `apps/web/app/(authenticated)/videos/[id]/page.tsx`
- `apps/web/app/(authenticated)/videos/(list)/page.tsx`
- `apps/web/app/(authenticated)/settings/page.tsx`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`
- `apps/web/app/(authenticated)/support/page.tsx`

### Backend
- `apps/api`
- Fastify
- routes auth, profiles, billing, contact, videos
- orchestration des jobs video via queue

Entrees utiles:
- `apps/api/src/routes/api.ts`
- `apps/api/src/routes/video/video.routes.ts`
- `apps/api/src/services/video/video.service.ts`
- `apps/api/src/services/jobs/videoWorker.ts`

### Shared
- `packages/shared`
- types video, constantes UI, pricing, storage keys

Fichiers centraux:
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`
- `packages/shared/src/constants/pricing.ts`

---

## Pipeline video reel

### 1. Decomposition
La decomposition se fait maintenant en 2 passes:

1. planification IA du nombre de scenes, de leur duree (`5`, `7`, `10`) et de leur role
2. generation des scenes structurees a partir de ce plan

Chaque scene contient notamment:
- `id`
- `order`
- `narration`
- `imagePrompt`
- `videoPrompt`
- `duration`

Points notables:
- la decomposition tient compte du template, du ton derive, du type (`visualStyle`), du personnage, de la langue et du mode audio
- le setup produit maintenant un cadrage editorial plus explicite via `categorie -> type`, sans ajouter de champ libre supplementaire
- la duree totale cible influence le plan des scenes
- le prompt engineering pousse des narrations concretes, visuelles et compatibles short-form
- les scenes suivent une progression explicite `hook -> developpement -> payoff` ou un arc atmospherique selon le type choisi
- chaque scene est maintenant davantage dirigee comme un beat de reel avec une intention, une energie et une ambiance explicites
- les prompts image sont pousses vers des keyframes plus productibles: action lisible, details concrets, sujet dominant, ancrage d'epoque ou de lieu si pertinent
- les prompts video sont volontairement courts et centres sur un seul mouvement filmable avec un beat clair
- le fallback a ete etendu pour mieux couvrir certains cas "produit" forts, notamment les prompts de construction de piscine, afin d'eviter les scenes generiques si la generation structuree echoue
- le fallback narratif / image / video est maintenant davantage specialise par type (`historical`, `science`, `construction`, `body`, `what_if`, `dreamcore`, etc.) au lieu de retomber trop vite sur un canevas generique
- la resolution finale des prompts image / video applique maintenant un nettoyage plus strict des clauses generiques ou polluantes, avec des garde-fous supplementaires pour eviter les contaminations de style sur certains types sensibles comme `construction`
- les garde-fous visuels commencent a etre centralises dans des regles declaratives par type (indices positifs, contraintes negatives, politique de presence humaine) plutot que d'etre disperses uniquement via des heuristiques ad hoc
- la decomposition injecte aussi maintenant un petit "continuity pack" par type dans le prompt systeme (elements obligatoires, elements interdits, template image, template video), et applique un controle qualite post-generation pour faire retomber certaines scenes trop faibles ou hors-type sur un fallback specialise
- regle de non-repetition renforcee: un evenement, une date, une personne ou un fait concret ne peut apparaitre qu'une seule fois dans le script, meme sous des framings differents (hook vs. climax, cause vs. consequence) — cette contrainte est maintenant explicite dans le prompt de planification et dans les regles de scene
- filtrage de contenu gore dans les prompts image: `scenePrompts.ts` applique maintenant un second filtre (`GORE_IMAGE_PROMPT_PATTERNS`) qui bloque les formulations de blessures ouvertes, sang explicite, decapitation, evisceration ou violence directe. La violence implicite (reactions, aftermath, symbolique) reste autorisee. Ce filtre cible la conformite TikTok/Reels
- la regle image ajoute aussi une contrainte explicite dans le prompt systeme: jamais de sang, plaies ouvertes ou gore; les moments violents doivent etre suggeres via reactions, expression ou cadrage symbolique
- la logique de decompose commence aussi a etre redecoupee dans `apps/api/src/ai/video` avec des modules dedies pour les regles de type/decomposition, les fallbacks specialises, et la validation post-generation, afin de sortir progressivement `decomposePrompt.ts` du role de gros fichier monolithique
- le gros bloc legacy de regles/plans/fallbacks a maintenant ete retire du chemin principal de `decomposePrompt.ts`; les erreurs TypeScript restantes cote API sont a ce stade hors de ce fichier (`generateVideo.ts`, `assemble.service.ts`)
- la famille `Transform` commence aussi a etre geree via des sous-profils de transformation reutilisables (`pool`, `interior_room`, `kitchen`, `bathroom`, `generic_build`) pour mieux verrouiller les etapes, le lexique, et surtout les fallback prompts image/video sur des cas comme piscine aujourd'hui ou renovation de chambre demain
- le planner de base de `Transform` est maintenant aussi "scene-count aware" via ces sous-profils: il compresse ou detaille les etapes (`site prep`, `excavation`, `structure`, `finishing`, `reveal`, etc.) selon le nombre de scenes disponibles au lieu de repartir d'un canevas narratif trop generique

Implementation:
- `apps/api/src/ai/video/decomposePrompt.ts`
- `apps/api/src/services/video/scenePrompts.ts`

### 2. Script / narration
L'etape UI correspondante s'appelle desormais `ScriptStep` (ancien nom: `VoicesStep`). Elle sert a la fois en mode narration et en mode sous-titres sans voix.

Quand le mode audio est `narration`, chaque scene peut generer une voix off.

Le systeme stocke aussi:
- `audioUrl`
- `audioDurationSeconds`
- `narrationFitStatus`
- `narrationFitAttempts`

L'utilisateur peut:
- generer une voix scene par scene
- lancer toutes les voix manquantes
- relire et corriger la narration avant de continuer

Implementation:
- `apps/api/src/services/video/audio.service.ts`
- `apps/api/src/services/video/narrationCalibration.service.ts`
- `apps/api/src/services/jobs/videoWorker.ts`

Note audio provider:
- le provider audio reste selectionnable via `AUDIO_PROVIDER` (`openai`, `fal`, `kokoro`, ou `piper`)
- **piper**: provider local recommande pour le dev; serveur FastAPI Python sur `http://localhost:8881/v1`, modele open-source piper-tts; voix `fr_FR-tom-medium` (FR masculin) et `en_US-ryan-medium` (EN masculin); demarre automatiquement avec `pnpm dev` via le package `@framly/piper`
- **kokoro**: provider local alternatif via API OpenAI-compatible sur `http://localhost:8880/v1`, modele `kokoro`, voix `ff_siwis` (FR feminin) ou `am_onyx` (EN); necessite que le conteneur Docker tourne en local
- un mode `LOW_QUALITY=true` est disponible: reduit `gpt-4o` → `gpt-4o-mini` pour la decomposition et `tts-1-hd` → `tts-1` pour la narration
- le profil FAL FR a ete retune pour rester plutot masculin / grave tout en reduisant les deformations trop aggressives de pitch / timbre

### 3. Images
Chaque scene produit une image verticale a partir de son prompt image enrichi.

Le pipeline:
- applique les styles template + visual style
- garde une coherence de personnage quand un personnage central est choisi
- gere aussi des contraintes historiques pour certains prompts

Implementation:
- `apps/api/src/ai/video/generateImage.ts`
- `apps/api/src/services/video/scenePrompts.ts`

### 4. Videos
Chaque image sert de base a un clip video par scene.

L'utilisateur peut:
- regenerer un clip scene par scene
- modifier le `videoPrompt`
- lancer toutes les videos manquantes

Implementation:
- `apps/api/src/ai/video/generateVideo.ts`
- `apps/api/src/services/video/video.service.ts`
- `apps/api/src/services/jobs/videoWorker.ts`

### 5. Assemblage final
Les clips sont telecharges, normalises si besoin, mutes, re-sync avec la narration, puis concatenes.

Le service:
- supprime l'audio source des clips
- remixe uniquement la narration sur chaque scene quand elle existe
- peut ajouter une piste d'ambiance de fond en boucle sur le rendu final
- mixe cette ambience sous la narration quand il y a une voix off, ou l'attache seule sinon
- applique un finishing plus TikTok-ready: re-encodage uniforme, cuts/fades legers selon le preset, mix voix/ambience plus propre
- peut incruster les sous-titres directement dans la video finale quand `subtitleEnabled` est actif, avec wrapping en 2 lignes, marges de securite, preset visuel plus proche des captions CapCut et segmentation courte repartie sur la duree de narration de chaque scene
- tailles de police des sous-titres calibrees pour matcher les captions TikTok: 52px de base (14 chars/ligne), outline 3.0 — chaque style visuel a ses overrides (ex: 44px pour `analog_horror`/`archive_vhs`, 46px pour `editorial`)
- calcul de duree visible des sous-titres: `max(1.2, sceneDuration - 0.5)` — le gap de 0.5s (au lieu de 0.3s) evite le freeze video quand la duree du dernier beat depasse legerement la fin du clip
- ajout d'un `tpad=stop_mode=clone` dans le pipeline de rendu video: evite les glitches de fin de clip quand la scene est plus courte que sa fenetre allouee
- concatene le tout en MP4
- stocke le rendu final dans Supabase Storage

Implementation:
- `apps/api/src/services/video/assemble.service.ts`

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
- `apps/web/components/videos/VideoSetupForm.tsx`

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
- `lastVisitedStep` est maintenant applique au state React lors de l'hydratation initiale du video, pas seulement stocke en ref
- les prompts image et video ne sont plus reinitialises a chaque mise a jour de l'objet video via polling; ils ne se rechargent que quand le nombre de scenes change (ref `promptInitKeyRef`)
- les prompts image et video sont maintenant toujours editables, meme quand l'etape est en mode revue (`isReadOnly` force a `false` dans `ImagesStep` et `VideosStep`)
- fix: en mode `audioMode = none`, le bouton "Continuer" de l'etape `Scenes` envoie maintenant une sauvegarde `PATCH /videos/:id/scenes` avec les scenes pendantes avant de passer a l'etape suivante — sans quoi les modifications de narration n'etaient pas persistees
- l'etape `Scenes` a ete renommee `Script` (`VoicesStep` → `ScriptStep`, fichier et composant) pour refleter qu'elle s'applique aussi en mode sous-titres sans narration
- `ScriptStep` est maintenant editable meme en mode revue (`isEditable` ne depend plus de `!isReviewMode`); avant, revenir sur l'etape depuis une etape avancee la rendait en lecture seule
- `onResumeCurrentStep` dans `ScriptStep` sauvegarde maintenant les scenes (`PATCH /videos/:id/scenes`) avant de naviguer vers l'etape courante, evitant la perte des modifications en mode revue
- `errorMessage` est maintenant remis a `null` explicitement quand une scene passe en etat `generating_image`, `generating_video` ou `done`, evitant que des erreurs obsoletes restent affichees

Implementation:
- `apps/web/hooks/useVideoPolling.ts`
- `apps/web/app/(authenticated)/videos/[id]/page.tsx`
- `supabase/migrations/20260405170000_add_last_visited_step_to_videos.sql`

### 7. Annulation et reprise partielle
Le produit gere maintenant l'annulation des generations en cours.

Le systeme sait:
- marquer une demande d'annulation
- reconstruire un etat coherent selon la phase atteinte
- conserver les scenes deja generees quand c'est possible

Implementation:
- `apps/api/src/services/video/generationCancellation.ts`
- `apps/api/src/services/video/video.service.ts`
- `apps/api/src/routes/video/video.routes.ts`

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

Migrations correspondantes:
- `supabase/migrations/20260405144000_add_target_duration_to_videos.sql`
- `supabase/migrations/20260405170000_add_last_visited_step_to_videos.sql`
- `supabase/migrations/20260404130002_add_video_tone_fields.sql`
- `supabase/migrations/20260405220500_add_visual_style_to_videos.sql`
- `supabase/migrations/20260405221000_add_audio_mode_to_videos.sql`
- `supabase/migrations/20260405213000_add_subtitle_enabled_to_videos.sql`
- `supabase/migrations/20260405223000_add_ambience_track_id_to_videos.sql`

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
- provider audio `piper` (local TTS piper-tts, voix FR masculine `fr_FR-tom-medium` + EN masculine `en_US-ryan-medium`, demarre avec `pnpm dev`)
- langue `en` activee dans l'UI (plus de "Bientot")
- mode `LOW_QUALITY` pour reduire les couts de dev/test
- filtrage gore dans les prompts image (conformite TikTok)
- regle de non-repetition inter-scenes renforcee dans le planner
- sous-titres calibres TikTok: 52px, 14 chars/ligne, gap de fin 0.5s pour eviter le freeze
- fix persistance scenes en mode sans narration avant de passer a l'etape Images
- prompts image/video toujours editables (y compris en revue)
- `errorMessage` remis a null lors des transitions de statut scene
- `packages/kokoro` ajoute au monorepo (package vide, remplace par piper comme provider local principal)
- `packages/piper` ajoute au monorepo: serveur FastAPI piper-tts avec voix FR + EN masculines
- `VoicesStep` renomme `ScriptStep` (fichier + composant)
- `ScriptStep` editable en mode revue + sauvegarde scenes sur "Revenir a l'etape en cours"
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
- `apps/web/app/(authenticated)/videos/new/page.tsx`
- `apps/web/components/videos/VideoSetupForm.tsx`
- `apps/web/app/(authenticated)/videos/[id]/page.tsx`
- `apps/web/hooks/useVideoPolling.ts`
- `apps/api/src/routes/video/video.routes.ts`
- `apps/api/src/services/video/video.service.ts`
- `apps/api/src/services/jobs/videoWorker.ts`
- `apps/api/src/services/video/assemble.service.ts`
- `apps/api/src/ai/video/decomposePrompt.ts`
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`

Pour reperer le legacy restant:
- `packages/shared/src/constants/pricing.ts`
- `apps/web/app/(authenticated)/settings/page.tsx`
