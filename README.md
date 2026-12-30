# Cantine YouCode

Application web en JavaScript vanilla pour préparer le menu de la cantine du lundi au vendredi, gérer les recettes et suivre le budget quotidien.

## Lancer l’application

Ouvrez `index.html` dans un navigateur récent. Aucun outil de compilation ni installation de dépendances n’est nécessaire. Les recettes et le planning sont enregistrés localement dans le navigateur.

## Utilisation

- Ajoutez une recette avec son nom, sa catégorie, son prix et son badge.
- Affectez une recette à un repas depuis le planning avec la liste déroulante ou en la faisant glisser depuis le garde-manger.
- Une recette ne peut être réservée qu’une seule fois dans la semaine. Pour retirer une réservation, choisissez l’option vide du créneau.
- Le budget est limité à **50 DH par jour**. Le planning signale les jours qui dépassent cette limite.
- Une recette réservée ne peut être ni modifiée ni supprimée. Retirez d’abord sa réservation pour activer ces actions.
- Cliquer sur un repas dans le planning surligne brièvement la recette correspondante dans le garde-manger, sans déplacer la page.

## Fonctionnalités

- Planning hebdomadaire en vue cartes ou tableau, avec impression du tableau.
- Recherche et filtre des recettes par catégorie.
- Remplissage automatique des créneaux disponibles.
- Indicateurs de budget et d’équilibre alimentaire.
- Mode sombre.
- Validation des recettes : nom de 3 à 30 caractères, catégorie et badge requis, prix supérieur à zéro.

Les données restent dans le navigateur utilisé. Elles ne sont pas synchronisées entre appareils. Effacer les données du site dans le navigateur peut supprimer les recettes et le planning enregistrés.

## Publication avec GitHub Pages

1. Ouvrez **Settings → Pages** dans le dépôt GitHub.
2. Dans **Build and deployment**, choisissez **Deploy from a branch**.
3. Sélectionnez la branche du projet et le dossier **/(root)**, puis enregistrez.
4. Ouvrez l’adresse indiquée par GitHub Pages après le déploiement.