# MVP — AI Short Video Generator (nom de code : Framly)

## TL;DR
Un prompt en français → une vidéo courte multi-scènes 9:16, prête à poster sur TikTok/Shorts.  
Pas de compétences requises. Pas de workflow manuel. Juste un prompt.

---

## Périmètre MVP (ce qu'on build, rien de plus)

### Ce qui est IN
- [ ] Auth simple (email/password) — pas d'OAuth pour commencer
- [ ] Une page : textarea prompt + sélecteur de style visuel (3 templates max)
- [ ] Pipeline de génération complet (LLM → T2I → I2V → TTS → FFmpeg)
- [ ] Affichage des scènes en temps réel (status par scène)
- [ ] Bouton "Régénérer cette scène" sur chaque scène
- [ ] Téléchargement vidéo finale 9:16 MP4
- [ ] Système de crédits simple (5 crédits offerts à l'inscription)
- [ ] Paiement Stripe (pack de crédits uniquement — pas d'abonnement au MVP)

### Ce qui est OUT (post-MVP)
- Édition manuelle des scènes
- Choix de voix multiples
- Historique des vidéos générées
- Partage direct vers TikTok/Shorts
- Abonnement mensuel
- Dashboard analytics
- Templates communautaires

---

## Pipeline technique détaillé

```
[1] Input utilisateur
    └─ Prompt texte libre (FR)
    └─ Style visuel choisi (template)

[2] Décomposition scénario — LLM (Claude claude-sonnet-4-6)
    └─ Découpe en 4–5 scènes
    └─ Pour chaque scène : prompt visuel FLUX + texte voix off
    └─ Output : JSON structuré

[3] Génération parallèle par scène
    ├─ T2I : FLUX.1-schnell via Fal.ai
    │   └─ Image de référence du template injectée pour cohérence visuelle
    └─ TTS : ElevenLabs API (voix FR, générée depuis le texte voix off)

[4] Animation I2V — Kling 2.0 via Fal.ai
    └─ Chaque image → clip 4–6s
    └─ Webhook Fal.ai → update statut en DB

[5] Assemblage — FFmpeg (job Node.js)
    └─ Concaténation des clips dans l'ordre
    └─ Audio voix off synchronisé
    └─ Sous-titres auto générés (SRT → burn-in)
    └─ Export 9:16 1080×1920 MP4

[6] Stockage & livraison
    └─ Upload S3/Supabase Storage
    └─ URL signée → téléchargement utilisateur
```

---

## Stack technique

| Couche | Choix | Pourquoi |
|---|---|---|
| Frontend | Next.js 14 (App Router) | T'as déjà ça sur Deviscope |
| Backend | Fastify | Idem |
| Queue | BullMQ + Redis | Idem — tu connais déjà |
| DB | Supabase | Idem |
| T2I | FLUX.1-schnell — Fal.ai | Pas de Replicate, API directe |
| I2V | Kling 2.0 — Fal.ai | Meilleur sur objets/personnages rigides |
| TTS | ElevenLabs API | Qualité FR imbattable |
| Assemblage | FFmpeg (ffmpeg-static npm) | Gratuit, puissant, pas de dépendance externe |
| Paiement | Stripe | T'as déjà ça |
| Stockage | Supabase Storage | Déjà en place |

**Avantage majeur** : 80% du stack est identique à Deviscope. Pas de nouvelle infra à apprendre.

---

## Modèle de crédits MVP

| Action | Coût crédits |
|---|---|
| Inscription | +5 crédits offerts |
| Générer une vidéo (4–5 scènes) | 1 crédit |
| Régénérer une scène | 0 crédit (inclus) |

### Packs Stripe (MVP uniquement, pas d'abonnement)
| Pack | Prix | Crédits | Prix/vidéo |
|---|---|---|---|
| Starter | 5€ | 7 crédits | ~0,71€ |
| Standard | 10€ | 17 crédits | ~0,59€ |
| Pro | 20€ | 40 crédits | ~0,50€ |

### Coût de revient estimé par vidéo
| Service | Coût estimé |
|---|---|
| FLUX.1-schnell × 5 scènes | ~0,02€ |
| Kling 2.0 × 5 clips | ~0,15€ |
| ElevenLabs TTS | ~0,03€ |
| LLM décomposition | ~0,01€ |
| **Total** | **~0,21€** |

Marge brute : ~0,29€ sur le pack le moins cher → viable.

---

## Architecture des jobs BullMQ

```
video:generate
  ├─ job:decompose        — LLM → JSON scènes
  ├─ job:generate-image-N — FLUX × N scènes (parallèle)
  ├─ job:generate-tts-N   — ElevenLabs × N scènes (parallèle)
  ├─ job:animate-N        — Kling × N scènes (séquentiel après image)
  └─ job:assemble         — FFmpeg (après tous les clips)
```

Chaque job update le statut en DB → le front poll toutes les 2s et affiche l'avancement scène par scène.

---

## Gestion des webhooks Fal.ai

Kling prend 30–90s par clip. Pas de timeout possible en HTTP.

```
Stratégie retenue : webhook + polling court

1. POST /fal/kling → lance la génération, récupère un job_id Fal
2. Fal.ai appelle POST /webhooks/fal quand le clip est prêt
3. Le webhook update le statut du job BullMQ en DB
4. Le front poll /api/videos/:id/status toutes les 2s
5. Quand tous les clips sont "ready" → job:assemble se lance
```

Pas de websocket au MVP — polling 2s c'est largement suffisant.

---

## Templates visuels MVP (3 max)

Chaque template = une image de référence + un system prompt FLUX spécifique.

| Template | Style | Cas d'usage |
|---|---|---|
| **Éducatif** | Personnage 3D cartoon neutre, décors historiques colorés | "What If", Histoire, Science |
| **Cinéma** | Rendu photoréaliste, couleurs désaturées, style film FR | Storytelling, Drama |
| **Anime** | Illustration japonaise, traits nets, couleurs vives | Pop culture, Gaming |

Ajouter un template = ajouter une ligne en DB + une image de référence. Zéro code.

---

## Séquence de build (4 semaines)

### Semaine 1 — Pipeline core
- [ ] Setup projet Next.js + Fastify + Supabase + BullMQ (copie de Deviscope)
- [ ] Intégration Fal.ai (FLUX + Kling)
- [ ] Intégration ElevenLabs
- [ ] Job de décomposition LLM → JSON scènes
- [ ] FFmpeg assemblage basique (sans sous-titres)

### Semaine 2 — UI & UX
- [ ] Page de génération (prompt + template picker)
- [ ] Affichage statut scènes en temps réel (polling)
- [ ] Page de résultat + téléchargement
- [ ] Auth (copie de Deviscope)

### Semaine 3 — Crédits & Paiement
- [ ] Système de crédits (table profiles, décrémentation)
- [ ] Stripe checkout (3 packs)
- [ ] Webhook Stripe
- [ ] 5 crédits offerts à l'inscription

### Semaine 4 — Polish & Lancement
- [ ] Sous-titres burn-in FFmpeg
- [ ] Bouton "Régénérer scène"
- [ ] Gestion des erreurs (scène ratée → retry auto)
- [ ] Landing page simple
- [ ] Générer 5–10 vidéos de démo manuellement
- [ ] Poster sur TikTok + lien dans bio

---

## Risques & mitigation

| Risque | Probabilité | Mitigation |
|---|---|---|
| Kling trop lent (>90s/clip) | Moyenne | Affichage progression + email quand prêt |
| Cohérence visuelle entre scènes | Haute | Image de référence template injectée dans chaque prompt |
| Vidéo finale décevante | Haute | Bouton régénérer scène + limiter à 4 scènes pour le MVP |
| Fal.ai webhook non reçu | Faible | Polling fallback toutes les 30s si pas de webhook en 2min |
| Coût API explose | Faible | Rate limit par user (3 générations simultanées max) |

---

## Définition du succès MVP

- 50 inscrits en 2 semaines sans pub payante
- 10 vidéos générées et postées par des utilisateurs réels
- Au moins 1 vidéo qui dépasse 10k vues → preuve de distribution organique
- 5 packs achetés → preuve que les gens payent

Si ces 4 métriques sont atteintes en 30 jours → on scale.  
Si pas → on pivote le positionnement avant d'ajouter des features.