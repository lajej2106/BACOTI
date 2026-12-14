---
name: ticket
description: Créer, prendre ou reprendre un ticket BACOTI (pas d'outil de suivi, tout est dans docs/tickets) — retrouver ou ouvrir son dossier, lire l'état et la suite, tenir le tableau de suivi. À utiliser dès qu'on cite un numéro BAC-xxx, « nouvelle fonctionnalité », « prends le ticket », « où en est… », « qu'est-ce qui reste à faire ».
argument-hint: "[BAC-xxx ou sujet]"
---

# Créer, prendre ou reprendre un ticket

Ticket demandé : `$ARGUMENTS`. Vide : lire `docs/tickets/INDEX.md` et proposer la suite à Jeremy.

Un ticket, c'est **un dossier et une ligne de tableau** :

| Quoi | Où |
|---|---|
| Tout le travail du ticket : demande, exigences, plan, questions, suivi, passation, documents reçus | `docs/tickets/BAC-xxx-<sujet>/` |
| L'état du ticket | `docs/tickets/INDEX.md`, colonne « État » |

## 1. Retrouver ou créer
1. `Glob` `docs/tickets/BAC-xxx*` (ou chercher le sujet dans `docs/tickets/INDEX.md`).
2. Dossier présent : lire son fichier de reprise (`README.md`, ou `00-REPRISE.md` s'il existe) et **seulement** lui.
   Les autres fichiers se lisent quand la tâche en a besoin.
3. Nouveau sujet : numéro = le plus grand `BAC-xxx` de l'index + 1 (sur trois chiffres), `<sujet>` en minuscules
   avec tirets. Créer le dossier et sa ligne dans l'index.

## 2. Contenu du dossier
- Petit ticket : un seul `README.md` avec ces titres : *Demande* (reformulée, source : Jeremy et la date) · *Public*
  (niveaux concernés) · *Ce que fait le code aujourd'hui* (`fichier:ligne`, ou « rien encore ») · *Ce qui doit
  changer* (critères d'acceptation numérotés) · *Questions* · *Suivi* (fait / reste à faire, daté) · *Passation*.
- Gros sujet (plusieurs écrans, modèle de données, contenu pédagogique important) : chapitres, voir le skill `prd`.
- Documents reçus de Jeremy : dans `recu/` du dossier, jamais renommés ni déplacés.

## 3. Tenir l'état (colonne « État » de `docs/tickets/INDEX.md`, avec la date)
| État | Sens |
|---|---|
| À analyser | demande notée, rien de fait |
| Analyse | exigences en cours, questions ouvertes |
| À développer | exigences validées par Jeremy |
| En cours | développement commencé |
| À relire | fichiers modifiés prêts, passation écrite : Jeremy relit (et commite) |
| Livré | Jeremy l'a dit. Ne jamais le déduire |

## 4. Avant de travailler, dire à Jeremy en quelques lignes
Ce que demande le ticket · où on en est · la prochaine action · les questions qui bloquent. Puis continuer avec le
skill du travail à faire (`prd`, `debogage`, `livrer`).

## Règles
- La demande décrit un besoin, pas une vérité sur le code : vérifier avant d'affirmer.
- En fin de session, mettre à jour *Suivi* : la session suivante repart de là sans relire la conversation.
