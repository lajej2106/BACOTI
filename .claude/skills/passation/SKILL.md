---
name: passation
description: Rédiger la note de passation d'un travail terminé sur BACOTI, pour que Jeremy relise (et commite lui-même) — fichiers touchés, vérifications faites et non faites, points à regarder, message de commit proposé. À utiliser à la fin de tout développement, correctif ou changement de maquette, ou quand Jeremy demande « qu'est-ce qui a changé » / « qu'est-ce que je dois commiter ».
argument-hint: "[BAC-xxx]"
---

# Passation à Jeremy

Ticket : `$ARGUMENTS`.

Claude ne commite pas à son initiative et ne pousse jamais. La passation est ce que Jeremy lit pour relire le
travail.

## Où l'écrire
Dans le dossier du ticket, `docs/tickets/BAC-xxx-<sujet>/` :
- petit ticket : section *Passation* du `README.md` ;
- gros sujet : fichier `LIVRAISON.md`, cité dans le fichier de reprise.

Une entrée datée par passation, la plus récente en haut. Une entrée commitée (Jeremy l'a dit) est marquée
« commité le … », jamais effacée.

## Relever les faits avant d'écrire
Sous Git : `git branch --show-current`, `git status --short`, `git diff --stat`. Le relevé peut contenir des
fichiers d'un autre ticket : ne lister que ceux de ce ticket et signaler le reste à part. Hors Git : la liste des
fichiers créés ou modifiés pendant le travail.

## Mettre la doc à jour (avant d'écrire l'entrée)
Le changement rend-il faux ou incomplet quelque chose dans `docs/produit/` ou `docs/archi/` ? Si oui, le corriger
(et l'`INDEX.md` du dossier). Sinon : « sans objet ».

## Contenu d'une entrée
```
### Passation du AAAA-MM-JJ — <profil>
**Objet** : une phrase.

| Fichier | Nature |
|---|---|
| app/src/…/xxx | modifié / créé / supprimé |

**Vérifié** : commande exacte → résultat (ex. 12 tests verts) ; écrans regardés dans le navigateur.
**Non vérifié** : ce qui n'a pas pu tourner, avec la commande à lancer.
**À regarder en relisant** : les deux ou trois endroits où une décision a été prise, `fichier:ligne`.
**Hors périmètre remarqué** : ce qui a été vu à côté et pas touché.
**Doc** : pages mises à jour (chemin) ou « sans objet ».

**Commit proposé** :
BAC-xxx : <titre court en français>
```
Pas de ligne de co-auteur dans le commit proposé : le commit est celui de Jeremy.

## Ensuite
1. Passer l'état du ticket à « À relire » dans `docs/tickets/INDEX.md` (avec la date).
2. Mettre à jour le *Suivi* du ticket.
3. Donner à Jeremy, dans la conversation, le chemin de la passation et les points « Non vérifié ».
