---
name: livrer
description: Méthode de développement d'un ticket BACOTI — comprendre, explorer l'existant, écrire les tests, coder, vérifier, faire relire, puis commit, push sur main et passation. À utiliser pour implémenter un ticket analysé ou un correctif dont la cause est connue.
argument-hint: "[BAC-xxx]"
---

# Livrer un ticket

Ticket : `$ARGUMENTS`. Si son dossier n'est pas encore lu, commencer par le skill `ticket`.

## 0. Comprendre — pas de code avant
1. Relire *Ce qui doit changer* (critères d'acceptation) et les questions ouvertes. Une question qui change le code
   à écrire : la poser à Jeremy maintenant.
2. Écran nouveau ou modifié : vérifier qu'il existe dans `maquette/` ; sinon le signaler avant de coder.
3. Lire le code existant autour du changement et un cas voisin : on réutilise ses patterns. Recherche large :
   sous-agent Explore.
4. Annoncer le plan en quelques lignes (fichiers à créer ou modifier, tests prévus). Passer l'état à « En cours ».

## 1. Tests
- Écrire le test qui échoue pour la bonne raison avant le code, en priorité sur le métier : jugement d'une réponse,
  réponses équivalentes, score, progression, lecture et écriture des données stockées.
- Aucun test désactivé ou affaibli pour passer.

## 2. Coder
- Les règles de la partie touchée se chargent à l'ouverture de ses fichiers (`.claude/rules/`). Les suivre, ainsi
  que `CLAUDE.md` § « Style de code ».
- Le minimum qui répond au ticket, dans le style du fichier voisin. Rien hors périmètre. Aucune API dépréciée.
- Aucune ressource distante, aucune donnée d'élève qui sort de la machine.

## 3. Vérifier
- Commandes de test, de lint et de lancement : `CLAUDE.md` § « Commandes » et `docs/archi/`.
- Écran touché : l'ouvrir dans le navigateur et regarder (réponse juste, réponse fausse, fin d'exercice).
- Une commande qui ne peut pas tourner : ne pas contourner ; l'écrire dans la passation sous « Non vérifié ».

## 4. Relire
- Relire son propre diff en entier (`git diff` et `git status --short` si le projet est sous Git, sinon la liste des
  fichiers touchés).
- Changement non trivial : sous-agent `relecteur`, avec le ticket et la liste des fichiers. Corriger ce qui est
  confirmé, pas le reste.

## 5. Passation
Commit (message en français, `Co-Authored-By`) et `git push` sur `main`, par la session principale, puis skill
`passation`.
