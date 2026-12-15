---
paths:
  - "contenu/**"
---

# Règles de contenu : `contenu/`

Le format fait foi : `docs/archi/format-banques.md` (champs, types, identifiants, statut).

- Un fichier = un plateau, rangé dans `contenu/banques/<niveau>/<matiere>/<plateau>.json`.
- `contenu/` est public : aucun prénom réel d'enfant, `{prenom}` si besoin.
- Chaque exercice cite sa source (programme officiel) ; sans source : `"à confirmer"` et `statut: brouillon`.
- `statut: relu` seulement après relecture croisée ; seul `relu` entre dans le jeu.
- Une réponse attendue fausse est bloquante : `verification` refait le calcul ou cite la règle.
- `npm test` (depuis `app/`) valide les banques : le lancer après chaque modification.
