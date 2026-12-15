---
paths:
  - "app/**"
---

# Règles de code : `app/`

Pile et raisons : `docs/archi/adr-001-pile.md`. Contrat des cases et des banques : `docs/archi/format-banques.md`.

- TypeScript strict, sans framework : le DOM se construit à la main, dans le style du code voisin.
- Un écran = `ecrans/<nom>.ts` + `ecrans/<nom>.css`, qui exporte `ecran: Ecran`.
- Une case = `cases/<type>.ts` (+ `.css`), au contrat de la section « Types TypeScript et contrat des cases » de `format-banques.md`, branchée dans `cases/index.ts`.
- Le métier (correction, score, progression, économie) est pur, dans `jeu/`, et testé par Vitest dans `tests/`.
- Le stockage local ne se lit et ne s'écrit que par `donnees/` (`creerStockage`, `exporter`, `importer`).
- Le prénom de l'enfant entre dans le DOM par `textContent`, jamais par `innerHTML`.
- `{prenom}` dans le contenu est remplacé par `personnaliser` (`jeu/personnaliser.ts`).
- Pas de style en ligne : les styles vont dans le `.css` de l'écran ou de la case.
- Aucune dépendance ajoutée sans l'accord de Jeremy ; aucune API dépréciée.
- Cible : Safari d'iPadOS 17.7 (iPad 6e génération) ; Vite garde sa cible par défaut.
- Rien ne sort de l'appareil, sauf le son d'une phrase dite, envoyé au service de transcription ; aucun CDN, aucune police ni API distante.
