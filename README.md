# Cantine YouCode

Application web en JavaScript Vanilla pour composer le menu du lundi au vendredi, suivre le budget et gérer les recettes du garde-manger.

## Lancer en local

Ouvrez `index.html` dans un navigateur moderne. Aucun outil de compilation n'est nécessaire.

## Fonctionnalités

- Création, modification (uniquement en réserve) et suppression confirmée des recettes.
- Validation en direct du nom (3–30 caractères), de la catégorie, du badge et du prix positif.
- Affectation par catégorie, listes déroulantes et glisser-déposer, avec un plafond de 50 DH par jour.
- Vue cartes et tableau imprimable, recherche, filtre, mode sombre et complétion automatique de la semaine.
- Indicateurs dynamiques et sauvegarde locale dans le navigateur (`localStorage`).

Les données restent dans le navigateur utilisé et ne sont pas partagées entre appareils.

## Publication GitHub Pages

Dans GitHub, ouvrez **Settings → Pages**, choisissez **Deploy from a branch**, puis sélectionnez la branche contenant le projet et le dossier `/ (root)`. Le site sera publié à l'adresse affichée par GitHub Pages.
