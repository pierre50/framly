# Framly — AI Short Video Studio

## TL;DR
Framly est un studio de generation de videos courtes par IA.

L'utilisateur decrit une idee, choisit un style visuel, un nombre de scenes et un personnage central, puis l'app genere:
- un decoupage en scenes
- une voix off par scene
- une image par scene
- une video animee par scene
- un assemblage final en MP4

Le repo est en transition: une partie du code et du wording provient encore d'un ancien projet "analyse de devis travaux". Le produit vivant dans l'app aujourd'hui est bien le generateur de videos.

---

## Produit actuel

### Parcours utilisateur principal
1. L'utilisateur ouvre `/videos/new`
2. Il saisit un prompt
3. Il choisit:
   - un template visuel: `educatif`, `cinema`, `anime`
   - un nombre de scenes: `3` a `7`
   - une langue de voix off: `fr` aujourd'hui, `en` affiche "Bientot"
   - un personnage central optionnel
4. L'app decompose le sujet en scenes
5. L'utilisateur peut revoir et ajuster les scenes
6. L'app genere l'audio
7. L'app genere les images
8. L'app genere les clips video
9. L'app assemble le rendu final

### Proposition de valeur
- Transformer un prompt en video courte prete a partager
- Accelerer la creation de contenu vertical
- Offrir un pipeline semi-guide plutot qu'un monolithe opaque

### Etat du scope
Le coeur du studio video est deja present:
- dashboard video
- creation d'un projet video
- decomposition en scenes
- generation audio
- generation image
- generation video
- assemblage final
- polling d'avancement

Le marketing public et certaines constantes metier ne sont pas encore reelignes avec ce produit.

---

## Architecture produit

### Frontend
- `apps/web`
- Next.js App Router
- dashboard authentifie pour creer, suivre et relancer les generations

Pages importantes:
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/videos/new/page.tsx`
- `apps/web/app/(authenticated)/videos/[id]/page.tsx`

### Backend
- `apps/api`
- Fastify
- orchestration des generations, billing, contact, auth et jobs

### Shared package
- `packages/shared`
- types, constantes, meta templates et statuts des videos/scenes

Fichiers utiles:
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`

---

## Pipeline reel dans le code

### 1. Decomposition
Le prompt utilisateur est transforme en scenes structurees.

Chaque scene contient notamment:
- `id`
- `order`
- `narration`
- `imagePrompt`
- `duration`

### 2. Generation audio
Chaque scene passe par une phase de narration audio.

Le pipeline stocke aussi:
- la duree audio
- un statut d'ajustement de narration
- le nombre de tentatives d'ajustement

Indices dans le code:
- `apps/api/src/services/jobs/videoWorker.ts`
- `apps/api/src/services/video/narrationCalibration.service.ts`

### 3. Generation image
Les images sont generees scene par scene via Fal.

Implementation reperee:
- `apps/api/src/ai/video/generateImage.ts`
- modele: `fal-ai/flux/schnell`

### 4. Generation video
Les clips sont generes a partir des images.

Implementation reperee:
- `apps/api/src/ai/video/generateVideo.ts`
- modeles Kling via Fal
- mode HQ/LQ selon configuration

### 5. Assemblage final
Les clips sont concatenees puis stockes.

Implementation reperee:
- `apps/api/src/services/video/assemble.service.ts`
- FFmpeg utilise pour le rendu final

### 6. Suivi de progression
Le front suit les phases via polling et expose des etapes visibles:
- Prompt
- Scenes
- Voix
- Images
- Videos
- Assemblage

Source:
- `packages/shared/src/constants/video.ts`

---

## Modeles et options exposees

### Templates visuels
- `educatif`
- `cinema`
- `anime`

### Personnages
- `none`
- `everyman`
- `skeleton`
- `napoleon`
- `samurai`
- `scientist`
- `astronaut`
- `knight`

### Langues
- `fr`: active
- `en`: prefiguree cote UI, pas encore active dans l'experience

---

## Etat de la monetisation

Le repo contient encore un systeme de plans et de wording herites de l'ancien produit:
- `FREE_PLAN`
- `SUBSCRIPTION_PLANS`
- compteurs d'"analyses"

Exemple:
- `packages/shared/src/constants/pricing.ts`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`

Conclusion:
- le produit video est la vraie direction
- la monetisation et le wording pricing ne sont pas encore re-alignes
- il faut migrer la notion "analyses" vers une notion video/credits/plans adaptee

---

## Points de dette / incoherences actuelles

### 1. Branding et metadata encore faux
Le layout principal parle encore d'"expertise et comparaison de devis travaux".

Exemple:
- `apps/web/app/layout.tsx`

### 2. Landing marketing obsolete
Le dossier `apps/web/components/marketing` reste centre sur l'ancien use case travaux/devis.

### 3. Package shared hybride
`packages/shared/src/types.ts` exporte encore a la fois:
- des types d'analyses travaux
- des types videos

### 4. Pricing non migre
La structure de pricing parle encore d'analyses restantes et d'offre Pro liee a l'ancien produit.

---

## Definition pratique du projet

Si quelqu'un reprend ce repo aujourd'hui, il faut le comprendre comme ceci:

"Framly est un outil SaaS de creation de videos courtes par IA. Le coeur fonctionnel du studio video existe deja. Le travail prioritaire n'est pas de reinventer le pipeline, mais de finir la migration produit: wording, marketing, pricing, metadata, et suppression du legacy 'devis travaux'."

---

## Priorites recommandees

### P0
- mettre a jour le branding global
- remplacer la landing marketing par une landing video
- corriger metadata, titres SEO et pages publiques

### P1
- re-aligner le pricing avec le produit video
- renommer les concepts "analyse", "plan", "remaining" quand ils ne correspondent plus
- verifier les flows auth/signup pour qu'ils pointent vers le studio video

### P2
- nettoyer `packages/shared` pour separer ou supprimer le legacy non utilise
- unifier les textes UI autour du vocabulaire video

---

## Fichiers d'entree utiles

Pour comprendre vite le projet:
- `apps/web/app/(authenticated)/dashboard/page.tsx`
- `apps/web/app/(authenticated)/videos/new/page.tsx`
- `apps/web/app/(authenticated)/videos/[id]/page.tsx`
- `apps/api/src/services/jobs/videoWorker.ts`
- `apps/api/src/services/video/video.service.ts`
- `apps/api/src/services/video/assemble.service.ts`
- `packages/shared/src/types/video.ts`
- `packages/shared/src/constants/video.ts`

Pour reperer le legacy a migrer:
- `apps/web/app/layout.tsx`
- `apps/web/app/(marketing)/page.tsx`
- `apps/web/components/marketing/*`
- `packages/shared/src/constants/pricing.ts`
- `apps/web/app/(authenticated)/settings/pricing/page.tsx`
