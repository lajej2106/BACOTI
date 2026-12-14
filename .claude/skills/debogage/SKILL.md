---
name: debogage
description: Méthode d'investigation d'une anomalie ou d'une régression BACOTI dont la cause n'est pas connue — reproduire, borner, prouver la cause racine avant tout correctif. À utiliser pour « ne fonctionne plus », « régression », une bonne réponse comptée fausse, un score ou une progression incohérents, des données perdues, un test qui échoue sans raison claire.
argument-hint: "[BAC-xxx ou symptôme]"
---

# Trouver la cause avant de corriger

Sujet : `$ARGUMENTS`.

Règle unique : **pas de correctif tant que la cause n'est pas prouvée.** Un correctif posé sur une hypothèse
masque le symptôme et laisse la cause.

## 1. Décrire le symptôme exactement
- Quel écran, quel niveau, quel exercice, quelle saisie, quel profil d'élève. Ce qui est attendu, ce qui se produit.
- Ce que Jeremy n'a pas dit (navigateur, données de l'élève, étapes) se demande plutôt que de se supposer.

## 2. Suivre le chemin dans le code, du symptôme vers la cause
- Écran → composant → logique (correction, score, progression) → stockage local.
- À chaque étape, noter le fait et sa source `fichier:ligne`. S'arrêter là où le comportement diverge.
- Premiers suspects d'une « bonne réponse comptée fausse » : normalisation de la saisie (espaces, casse, accents,
  virgule décimale), comparaison de nombres, réponses équivalentes, données de l'exercice elles-mêmes.

## 3. Régression : chercher ce qui a changé
- Sous Git : `git log --oneline -20 -- <fichier>`, `git log -S"<texte>" --oneline`, `git blame -L <début>,<fin> <fichier>`,
  `git show <sha> -- <fichier>` (lecture seule). Relier le commit à son ticket (`BAC-xxx`) : la régression est souvent
  l'effet de bord d'une règle voulue, que le correctif doit garder.
- Hors Git : la passation et le *Suivi* des tickets récents disent ce qui a été touché.

## 4. Formuler une hypothèse et la prouver
- Une hypothèse à la fois, écrite : « X se produit parce que Y (`fichier:ligne`) ».
- Preuve, par ordre de préférence : un test qui échoue pour cette raison · une exécution locale · à défaut, la lecture
  du code, marquée « prouvé par lecture, pas par exécution ».
- Hypothèse réfutée : la noter comme écartée avec sa preuve. Trois hypothèses réfutées de suite : revenir à l'étape 1.
- Pistes indépendantes : un sous-agent par piste, dans le même message ; ils rendent des faits, pas un avis.

## 5. Corriger
- Le plus petit changement qui supprime la cause, à l'endroit de la cause, pas un contournement en aval.
- Le test de l'étape 4 passe au vert et reste.
- Chercher les autres endroits qui portent la même erreur (`Grep` du même motif) : les lister, les corriger seulement
  s'ils sont dans le ticket.
- Suite : skill `livrer` à partir de l'étape 3.

## Ce qui s'écrit dans le dossier du ticket
Symptôme · chemin suivi · hypothèses écartées et pourquoi · cause prouvée et sa preuve · correctif · ce qui reste
« à confirmer ».
