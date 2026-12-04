# Rénov'IA

Application web qui aide les artisans du meuble à imaginer, visualiser, chiffrer et vendre des transformations
à partir d'une photo.

## État actuel (phase 1 — MVP)

- [x] Socle : inscription, connexion, profil de l'entreprise (logo, tarifs), tableau de bord
- [x] Offre gratuite : 3 projets maximum par artisan (bloqué au niveau de la base de données)
- [x] Séparation stricte des données entre entreprises (Row Level Security + stockage privé)
- [x] Création de projet (photos depuis le téléphone, description, dictée vocale, dimensions, budget, consentement)
- [x] Fiche projet et suppression du projet avec ses photos
- [x] Analyse IA (observé / supposé / inconnu, questions) + 3 idées chiffrées avec faisabilité
- [x] Images avant / après, retouche en langage naturel, versions, crédits remboursés en cas d'échec
- [x] Calculateur d'estimation (lignes modifiables, marge, prix final validé, TVA, délai)
- [x] Fiche commerciale PDF (identité, avant / après, travaux, prix, réserves), email d'accompagnement, statut du projet
- [ ] Mise en ligne de test, démo vidéo et email de présentation

## Technique

- Next.js 16 (App Router) + Tailwind CSS 4, hébergé sur Vercel
- Supabase : comptes, base PostgreSQL, stockage des photos (région Europe)
- IA : Google Gemini, appelée uniquement côté serveur (clé jamais envoyée au navigateur)
- Schéma de base : `supabase/migrations/`

## Développement local

```bash
npm install
npx supabase start          # base locale (Docker requis)
cp .env.example .env.local  # puis renseigner les valeurs affichées par la commande précédente
npm run dev
```
