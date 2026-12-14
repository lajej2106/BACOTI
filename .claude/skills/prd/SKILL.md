---
name: prd
description: Rédiger ou compléter les exigences d'un sujet BACOTI dans son dossier de ticket — besoin, public, contenu pédagogique sourcé (programme officiel), cible, questions par lot, plan des tâches. À utiliser pour analyser une fonctionnalité avant développement, définir une série d'exercices ou une progression, intégrer des réponses de Jeremy.
argument-hint: "[BAC-xxx]"
---

# Écrire les exigences d'un sujet

Sujet : `$ARGUMENTS`. Dossier et états : skill `ticket`.

## Dimensionner
- Petit ticket : le `README.md` unique décrit dans le skill `ticket` suffit. Ne pas créer de chapitres.
- Gros sujet : chapitres numérotés dans `docs/tickets/BAC-xxx-<sujet>/`.

| Fichier | Contenu |
|---|---|
| `README.md` | Sommaire : une ligne par chapitre, ce qu'on y trouve |
| `00-REPRISE.md` | Où on en est, reste à faire dans l'ordre, décisions à faire confirmer. **Point d'entrée des sessions suivantes** |
| `01-besoin.md` | La demande reformulée, le public (niveaux, âge), le parcours de l'élève (et du parent s'il y en a un) |
| `02-contenu.md` | Notions et exercices : niveau, matière, compétence du programme, source, exemples avec réponse attendue |
| `03-cible.md` | Ce qui doit être vrai après, règle par règle (critères d'acceptation numérotés) |
| chapitres suivants | Selon le sujet : écrans, modèle de données, plan des tâches |

Ne créer que les chapitres dont le sujet a besoin. Schémas (Mermaid) avant texte : parcours, états, données.

## Règles d'écriture
- **Chaque règle porte sa source** : code (`fichier:ligne`), programme officiel (titre, cycle, date), réponse de
  Jeremy (date). Sans source : « à confirmer », avec la façon de confirmer.
- **Contenu pédagogique** : chaque exemple d'exercice a sa réponse attendue vérifiée, et les réponses équivalentes
  acceptées (écriture décimale ou fractionnaire, majuscule, accent…) sont listées explicitement.
- Deux sources qui se contredisent : garder la plus récente, écrire l'écart, le reposer en question.
- Une décision change : la corriger dans tous les chapitres qui la portent, puis dans le fichier de reprise.
- Proposer d'abord la version minimale ; les options plus riches sont listées à part, avec leur coût.

## Questions pour Jeremy
Par lot, numérotées de façon stable (A1, A2, B1…) : la question · l'état actuel · les réponses possibles et leur
conséquence · la réponse reçue et sa date. Une question tranchée reste dans la liste, marquée tranchée.

## Écrans
Un écran nouveau ou modifié se décrit dans le Markdown puis se confie au sous-agent `maquettiste` (maquette dans
`maquette/`). Un livrable HTML de présentation, si Jeremy en veut un, va dans le dossier du ticket.

## Fin de session
Mettre à jour le fichier de reprise et l'état dans `docs/tickets/INDEX.md`. Exigences validées par Jeremy :
état « À développer ».
